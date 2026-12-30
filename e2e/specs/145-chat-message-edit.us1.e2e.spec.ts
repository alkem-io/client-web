import { writeFileSync } from 'node:fs';
import { type Browser, type BrowserContextOptions, type Locator, type Page, expect, test } from '@playwright/test';
import { closeMessageMenu, messageMenuButton, messageMenuItem, pickFromMessageMenu } from '../fixtures/chatMessage';
import { LoginPage } from '../fixtures/loginPage';

/**
 * @forge-acceptance
 * Editing a chat message, US1: edit my own message.
 *
 * Walks US1-AS1..AS10 in a 1:1 (sender <-> reader) and a group (sender, reader, third) of the chat popup:
 *  probe The edit chunk is served: a raw valid edit answers 200 with an event_id, a blank one 400
 *       M_INVALID_PARAM 'empty replacement' (a 200 there means a develop Core is serving).
 *  AS1  Edit is offered in the menu of my own sent text message only (hover, and tap on touch); someone else's
 *       message has no menu, an attachment-only message's menu has no Edit, and there is no menu while a send
 *       is in flight.
 *  AS2  Edit mode: the composer holds the text (a mention included), banner "Editing message" + "Cancel
 *       editing", no attach control, the send control is "Save" (title "Save", check icon).
 *  AS3  Enter saves: the message reads the new text in the same place with an "Edited" label.
 *  AS4  Focus lands in the composer; Esc / "Cancel editing" leave edit mode, the panel stays on the thread,
 *       the message is unchanged, the unsent draft is back.
 *  AS5  Blank or whitespace text: Save disabled, Enter sends nothing.
 *  AS6  Unchanged text: nothing is sent, no "Edited" label.
 *  AS7  Reactions stay; the reply quotes the new text.
 *  AS8  The others see the edit live with the label; keyboard focus and hover show one tooltip
 *       "<send time> Edited <edit time>"; a tap on touch reveals the same; the old text is nowhere.
 *  AS9  A reply whose quoted (edited) message is not loaded quotes the edited text, read through
 *       GET /context/{original}?limit=0 with the bundled m.replace.
 *  AS10 After reload the edit and label stay; a second edit wins everywhere.
 * AS11 (no time limit) is not walked: a days-old message cannot be produced on a live stack (the message
 * table's identity trigger refuses a header update); the replace admission has no time term.
 *
 * Every message text carries a per-run token, so the spec can run again against the same accounts.
 * Raw Matrix requests (probe, AS9) run from the signed-in page with the session header the client sent.
 *
 * Headless by default (root playwright.config.ts, UI_HEADLESS unset or true); never run headed. Needs a live
 * stack and three accounts that can chat with each other (verified Kratos identities, English, used by no
 * other walk at the same time):
 *   ALKEMIO_BASE_URL (default http://localhost:3600), AUTH_TEST_HARNESS_PASSWORD,
 *   E2E_CHAT_SENDER_EMAIL + E2E_CHAT_SENDER_NAME, E2E_CHAT_READER_EMAIL + E2E_CHAT_READER_NAME,
 *   E2E_CHAT_THIRD_EMAIL + E2E_CHAT_THIRD_NAME (display names as the chat shows them),
 *   optional E2E_ATTACHMENT_PATH (default e2e/fixtures/assets/attachment-smoke.png),
 *   optional E2E_CHROMIUM_EXECUTABLE, optional EDIT_EVIDENCE_DIR (screenshots and a JSON observation log).
 */

const BASE = process.env.ALKEMIO_BASE_URL || 'http://localhost:3600';
const PASSWORD = process.env.AUTH_TEST_HARNESS_PASSWORD;
const SENDER = { email: process.env.E2E_CHAT_SENDER_EMAIL ?? '', name: process.env.E2E_CHAT_SENDER_NAME ?? '' };
const READER = { email: process.env.E2E_CHAT_READER_EMAIL ?? '', name: process.env.E2E_CHAT_READER_NAME ?? '' };
const THIRD = { email: process.env.E2E_CHAT_THIRD_EMAIL ?? '', name: process.env.E2E_CHAT_THIRD_NAME ?? '' };
const ATTACHMENT = process.env.E2E_ATTACHMENT_PATH ?? 'e2e/fixtures/assets/attachment-smoke.png';
const EVIDENCE = process.env.EDIT_EVIDENCE_DIR;
const RUN = Date.now().toString(36).slice(-5);
const TOUCH: BrowserContextOptions = { hasTouch: true, isMobile: true, viewport: { width: 390, height: 844 } };

test.use({
  ...(process.env.E2E_CHROMIUM_EXECUTABLE
    ? { launchOptions: { executablePath: process.env.E2E_CHROMIUM_EXECUTABLE } }
    : {}),
});
test.describe.configure({ mode: 'serial' });
test.setTimeout(240_000);

type Session = {
  page: Page;
  email: string;
  requests: { method: string; url: string; body: string }[];
  headers?: Record<string, string>;
  close: () => Promise<void>;
};

const escapeRe = (s: string) => s.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
const text = (base: string) => `${base} ${RUN}`;

const record: { id: string; observation: string }[] = [];
const log = (id: string, observation: string) => {
  record.push({ id, observation });
  if (EVIDENCE) writeFileSync(`${EVIDENCE}/US1-${RUN}-walk-log.json`, JSON.stringify({ run: RUN, record }, null, 1));
};
const evidence = async (page: Page, name: string) => {
  if (EVIDENCE) await page.screenshot({ path: `${EVIDENCE}/US1-${RUN}-${name}.png` });
};

async function signIn(browser: Browser, email: string, options: BrowserContextOptions = {}): Promise<Session> {
  const context = await browser.newContext({ locale: 'en-US', viewport: { width: 1400, height: 900 }, ...options });
  const page = await context.newPage();
  const session: Session = { page, email, requests: [], close: () => context.close() };
  page.on('request', request => {
    if (!request.url().includes('/_matrix/')) return;
    session.requests.push({ method: request.method(), url: request.url(), body: request.postData() ?? '' });
    const h = request.headers();
    if (h['x-alkemio-client']) {
      session.headers = { 'X-Alkemio-Client': h['x-alkemio-client'] };
    }
  });
  await new LoginPage(page, BASE).login(email, PASSWORD);
  for (const name of [/^Only necessary$/, /^Accept all$/]) {
    const cookies = page.getByRole('button', { name });
    if (await cookies.waitFor({ timeout: 4_000 }).then(() => true, () => false)) {
      await cookies.click();
      break;
    }
  }
  await page.mouse.move(0, 0);
  return session;
}

const panel = (page: Page): Locator =>
  page.locator('[role=dialog]').filter({ has: page.getByRole('button', { name: 'Close chat' }) }).last();
const composer = (page: Page): Locator => page.getByRole('textbox', { name: 'Write a message…' });
const banner = (page: Page): Locator => panel(page).getByTestId('chat-edit-banner');
const edited = (row: Locator): Locator => row.getByText('Edited', { exact: true });

/** The message row whose own bubble text is `body` (a reply quoting it is a different row). */
const messageRow = (page: Page, body: string): Locator =>
  panel(page)
    .locator('[data-message-id]')
    .filter({ has: page.locator('.text-body', { hasText: new RegExp(`^\\s*${escapeRe(body)}\\s*$`) }) })
    .last();
const replyRow = (page: Page, body: string): Locator =>
  panel(page).locator('[data-message-id]').filter({ hasText: 'In reply to' }).filter({ hasText: body }).last();

async function openPanel(page: Page) {
  if (await panel(page).count()) return;
  const launcher = page.getByRole('button', { name: 'Open chat' });
  const messages = page.getByRole('banner').getByRole('button', { name: 'Messages' });
  await launcher.or(messages).first().waitFor({ timeout: 30_000 });
  await ((await launcher.count()) ? launcher : messages).click();
  await expect(panel(page)).toBeVisible();
}

async function toList(page: Page) {
  await openPanel(page);
  const back = page.getByRole('button', { name: 'Back to conversations' });
  if (await back.count()) await back.click();
  await expect(page.getByRole('searchbox', { name: 'Search conversations…' })).toBeVisible();
}

/** Opens a 1:1 (one name) or a group (two names, either order) from the conversation list. */
async function openConversation(page: Page, names: string[]) {
  await toList(page);
  const [x, y] = names.map(escapeRe);
  const name = names.length === 1 ? new RegExp(`^${x}(?! and)`) : new RegExp(`^(${x} and ${y}|${y} and ${x})`);
  await panel(page).getByRole('listitem').getByRole('button', { name }).first().click();
  await expect(composer(page)).toBeVisible();
}

async function startConversation(page: Page, people: string[]) {
  await toList(page);
  await panel(page).getByRole('button', { name: 'New message' }).click();
  const dialog = page.getByRole('dialog', { name: 'New message' });
  for (const person of people) {
    await dialog.getByRole('textbox', { name: 'Search people…' }).fill(person);
    await dialog.getByRole('button', { name: new RegExp(escapeRe(person)) }).first().click();
  }
  await dialog.getByRole('button', { name: people.length > 1 ? 'Start group chat' : 'Start chat' }).click();
  await expect(composer(page)).toBeVisible();
}

async function send(page: Page, body: string) {
  await composer(page).fill(body);
  await composer(page).press('Enter');
  await expect(messageRow(page, body)).toBeVisible();
}

/**
 * Parks the pointer away from the thread. The second move ends Radix Tooltip's "pointer in transit" grace state that
 * a one-step synthetic jump away from an open tooltip leaves behind (until then the next trigger entry is ignored).
 */
async function settlePointer(page: Page) {
  await page.mouse.move(0, 0);
  await page.mouse.move(4, 4);
  await page.waitForTimeout(400);
}

async function hover(page: Page, row: Locator) {
  await settlePointer(page);
  await row.locator('.text-body').first().hover();
}

async function chooseEditOn(page: Page, row: Locator) {
  await hover(page, row);
  await pickFromMessageMenu(row, 'Edit');
  await expect(banner(page)).toBeVisible();
}
const chooseEdit = (page: Page, body: string) => chooseEditOn(page, messageRow(page, body));

const editPuts = (s: Session) =>
  s.requests.filter(r => r.method === 'PUT' && r.url.includes('/send/m.room.message/') && r.body.includes('m.replace'));

/** The room's client-server path (/_matrix/client/v3/rooms/<id>) from a send the client made. */
const roomPathOf = (s: Session, marker: string) => {
  const put = s.requests.find(r => r.method === 'PUT' && r.url.includes('/send/m.room.message/') && r.body.includes(marker));
  if (!put) throw new Error(`no send of '${marker}' seen for ${s.email}`);
  return new URL(put.url).pathname.split('/send/')[0];
};

async function rawMatrix(s: Session, method: string, path: string, body?: unknown) {
  if (!s.headers) throw new Error(`no Matrix request seen for ${s.email}: session headers unknown`);
  return s.page.evaluate(
    async ({ url, method, headers, body }) => {
      const res = await fetch(url, {
        method,
        credentials: 'include',
        headers: { 'Content-Type': 'application/json', ...headers },
        body: body === undefined ? undefined : JSON.stringify(body),
      });
      return { status: res.status, json: (await res.json().catch(() => ({}))) as Record<string, unknown> };
    },
    { url: `${BASE}${path}`, method, headers: s.headers, body }
  );
}

const DIRECT = 'direct';
const GROUP = 'group';
type Kind = typeof DIRECT | typeof GROUP;
const KINDS: Kind[] = [DIRECT, GROUP];

let sender: Session;
let reader: Session;
let third: Session;
const HELO = text('helo team');
const HELLO = text('hello team');
const HELLO_ALL = text('hello all');
const WHICH = text('which team?');

const open = {
  sender: (kind: Kind) => openConversation(sender.page, kind === DIRECT ? [READER.name] : [READER.name, THIRD.name]),
  reader: (kind: Kind) => openConversation(reader.page, kind === DIRECT ? [SENDER.name] : [SENDER.name, THIRD.name]),
  third: () => openConversation(third.page, [SENDER.name, READER.name]),
};
const emoji: Partial<Record<Kind, string>> = {};

test.beforeAll(async ({ browser }, testInfo) => {
  testInfo.setTimeout(300_000);
  for (const account of [SENDER, READER, THIRD]) {
    if (!account.email || !account.name) throw new Error('E2E_CHAT_{SENDER,READER,THIRD}_{EMAIL,NAME} are required');
  }
  sender = await signIn(browser, SENDER.email);
  reader = await signIn(browser, READER.email);
  third = await signIn(browser, THIRD.email);
  await startConversation(sender.page, [READER.name]);
  await send(sender.page, HELO);
  await startConversation(sender.page, [READER.name, THIRD.name]);
  await send(sender.page, HELO);
  for (const kind of KINDS) {
    await open.reader(kind);
    const row = messageRow(reader.page, HELO);
    await hover(reader.page, row);
    await row.getByRole('button', { name: 'Add reaction' }).click();
    const quick = reader.page.locator('[data-radix-popper-content-wrapper] button').first();
    emoji[kind] = (await quick.textContent())?.trim();
    await quick.click();
    await expect(row).toContainText(emoji[kind] ?? '');
    await hover(reader.page, row);
    await row.getByRole('button', { name: 'Reply', exact: true }).click();
    await composer(reader.page).fill(WHICH);
    await composer(reader.page).press('Enter');
    await expect(replyRow(reader.page, WHICH)).toBeVisible();
    await evidence(reader.page, `setup-${kind}-reader-react-reply`);
  }
  log('setup', `sender sent '${HELO}' in the 1:1 and the group; reader reacted ${emoji[DIRECT]} / ${emoji[GROUP]} and replied '${WHICH}' in both`);
});

test.afterAll(async () => {
  await Promise.all([sender, reader, third].filter(Boolean).map(s => s.close()));
});

test('probe: the edit chunk is served', async () => {
  await open.sender(DIRECT);
  const probe = text('probe');
  const probeOk = text('probe ok');
  await send(sender.page, probe);
  // The row first shows with a local id, until the server has answered.
  await expect(messageRow(sender.page, probe)).toHaveAttribute('data-message-id', /^\$/);
  const id = (await messageRow(sender.page, probe).getAttribute('data-message-id')) ?? '';
  const room = roomPathOf(sender, probe);
  const ok = await rawMatrix(sender, 'PUT', `${room}/send/m.room.message/probe-ok-${RUN}`, {
    msgtype: 'm.text',
    body: `* ${probeOk}`,
    'm.new_content': { msgtype: 'm.text', body: probeOk },
    'm.relates_to': { rel_type: 'm.replace', event_id: id },
  });
  expect(ok.status, JSON.stringify(ok.json)).toBe(200);
  expect(ok.json.event_id).toBeTruthy();
  const blank = await rawMatrix(sender, 'PUT', `${room}/send/m.room.message/probe-blank-${RUN}`, {
    msgtype: 'm.text',
    body: '*    ',
    'm.new_content': { msgtype: 'm.text', body: '   ' },
    'm.relates_to': { rel_type: 'm.replace', event_id: id },
  });
  expect(blank.status, JSON.stringify(blank.json)).toBe(400);
  expect(blank.json.errcode).toBe('M_INVALID_PARAM');
  expect(blank.json.error).toBe('empty replacement');
  await expect(edited(messageRow(sender.page, probeOk))).toBeVisible();
  log('probe', `valid edit -> ${ok.status} event_id ${ok.json.event_id}; blank edit -> ${blank.status} ${blank.json.errcode} '${blank.json.error}'`);
});

test('AS1: Edit is offered on my own sent text message only', async ({ browser }) => {
  const seen: string[] = [];
  for (const kind of KINDS) {
    await open.sender(kind);
    const own = messageRow(sender.page, HELO);
    const menu = messageMenuButton(own);
    await sender.page.mouse.move(0, 0);
    await expect(menu).toHaveCSS('opacity', '0');
    await hover(sender.page, own);
    await expect(menu).toHaveCSS('opacity', '1');
    await menu.click();
    await expect(messageMenuItem(own, 'Edit')).toBeVisible();
    await evidence(sender.page, `AS1-${kind}-own-menu-edit`);
    await closeMessageMenu(sender.page);
    const other = messageRow(sender.page, WHICH);
    await hover(sender.page, other);
    await expect(other.getByRole('button', { name: 'Reply', exact: true })).toHaveCount(1);
    await expect(messageMenuButton(other)).toHaveCount(0);
    await evidence(sender.page, `AS1-${kind}-other-hover-no-edit`);
    await open.reader(kind);
    const peer = messageRow(reader.page, HELO);
    await hover(reader.page, peer);
    await expect(peer.getByRole('button', { name: 'Reply', exact: true })).toHaveCount(1);
    await expect(messageMenuButton(peer)).toHaveCount(0);
    await evidence(reader.page, `AS1-${kind}-peer-view-no-edit`);
    seen.push(`${kind}: own row's menu button opacity 0->1 on hover, its menu has Edit; peer's row in sender view has Reply, no menu; sender's row in reader view has Reply, no menu`);
  }

  // A send in flight: nothing offers Edit until the server accepted it.
  await open.sender(DIRECT);
  const probe = text('in flight');
  let release!: () => void;
  const held = new Promise<void>(resolve => (release = resolve));
  await sender.page.route('**/send/m.room.message/**', async route => {
    if ((route.request().postData() ?? '').includes(probe)) await held;
    await route.continue().catch(() => undefined);
  });
  let pendingSeen = 0;
  try {
    await composer(sender.page).fill(probe);
    await composer(sender.page).press('Enter');
    await sender.page.waitForTimeout(2_000);
    const pending = panel(sender.page).locator('[data-message-id]').filter({ hasText: probe });
    pendingSeen = await pending.count();
    if (pendingSeen) {
      await pending.last().hover();
      await expect(messageMenuButton(pending.last())).toHaveCount(0);
    }
    await evidence(sender.page, 'AS1-pending-in-flight');
  } finally {
    release();
  }
  const sent = messageRow(sender.page, probe);
  await expect(sent).toBeVisible();
  await sender.page.unroute('**/send/m.room.message/**');
  await hover(sender.page, sent);
  await messageMenuButton(sent).click();
  await expect(messageMenuItem(sent, 'Edit')).toBeVisible();
  await closeMessageMenu(sender.page);
  seen.push(`send held in flight: ${pendingSeen} pending row(s) rendered, no menu; after release the row's menu has Edit (control)`);

  // An attachment-only message.
  const rows = panel(sender.page).locator('[data-message-id]');
  const before = await rows.count();
  await panel(sender.page).locator('input[type=file]').first().setInputFiles(ATTACHMENT);
  await expect(panel(sender.page).getByRole('button', { name: 'Send', exact: true })).toBeEnabled({ timeout: 30_000 });
  await panel(sender.page).getByRole('button', { name: 'Send', exact: true }).click();
  await expect(rows).toHaveCount(before + 1, { timeout: 30_000 });
  const attachmentRow = rows.last();
  await attachmentRow.hover();
  await messageMenuButton(attachmentRow).click();
  await expect(messageMenuItem(attachmentRow, 'Reply')).toBeVisible();
  await expect(messageMenuItem(attachmentRow, 'Edit')).toHaveCount(0);
  await evidence(sender.page, 'AS1-attachment-no-edit');
  await closeMessageMenu(sender.page);
  seen.push('attachment-only message: its menu has Reply, 0 Edit');

  // Touch: a tap reveals the menu that holds Edit.
  const touch = await signIn(browser, SENDER.email, TOUCH);
  try {
    await openConversation(touch.page, [READER.name]);
    const row = messageRow(touch.page, HELO);
    await row.locator('.text-body').first().tap();
    await messageMenuButton(row).tap();
    await expect(messageMenuItem(row, 'Edit')).toBeVisible();
    await evidence(touch.page, 'AS1-touch-tap-edit-visible');
    seen.push('touch (hasTouch, isMobile, 390x844): tap on own message shows its menu button, a tap on that a visible Edit');
  } finally {
    await touch.close();
  }
  log('US1-AS1', seen.join('; '));
});

test('AS2 + AS4: edit mode, and Esc or Cancel editing restore the draft', async () => {
  const seen: string[] = [];
  const putsBefore = editPuts(sender).length;
  for (const kind of KINDS) {
    await open.sender(kind);
    const draft = text('draft text');
    await composer(sender.page).fill(draft);
    const sendButton = panel(sender.page).getByRole('button', { name: 'Send', exact: true });
    await expect(sendButton.locator('svg.lucide-send')).toHaveCount(1);
    await evidence(sender.page, `AS2-${kind}-send-mode`);
    await chooseEdit(sender.page, HELO);
    await expect(composer(sender.page)).toHaveValue(HELO);
    await expect(composer(sender.page)).toBeFocused();
    await expect(banner(sender.page)).toHaveText('Editing message');
    await expect(banner(sender.page).getByRole('button', { name: 'Cancel editing' })).toBeVisible();
    await expect(panel(sender.page).getByRole('button', { name: 'Attach files' })).toHaveCount(0);
    const save = panel(sender.page).getByRole('button', { name: 'Save', exact: true });
    await expect(save).toHaveAttribute('title', 'Save');
    await expect(save.locator('svg.lucide-check')).toHaveCount(1);
    await expect(save.locator('svg.lucide-send')).toHaveCount(0);
    await expect(sendButton).toHaveCount(0);
    await evidence(sender.page, `AS2-${kind}-edit-mode`);

    // Esc right where focus landed, no click in between.
    await sender.page.keyboard.press('Escape');
    await expect(banner(sender.page)).toHaveCount(0);
    await expect(panel(sender.page)).toBeVisible();
    await expect(composer(sender.page)).toBeVisible();
    await expect(composer(sender.page)).toHaveValue(draft);
    await expect(messageRow(sender.page, HELO)).toBeVisible();
    await expect(sendButton.locator('svg.lucide-send')).toHaveCount(1);
    await expect(panel(sender.page).getByRole('button', { name: 'Attach files' })).toHaveCount(1);
    await evidence(sender.page, `AS4-${kind}-after-esc`);

    await chooseEdit(sender.page, HELO);
    await composer(sender.page).fill(text('discarded edit'));
    await banner(sender.page).getByRole('button', { name: 'Cancel editing' }).click();
    await expect(banner(sender.page)).toHaveCount(0);
    await expect(composer(sender.page)).toHaveValue(draft);
    await expect(messageRow(sender.page, HELO)).toBeVisible();
    await expect(panel(sender.page).getByText(text('discarded edit'))).toHaveCount(0);
    await evidence(sender.page, `AS4-${kind}-after-cancel-button`);
    await composer(sender.page).fill('');
    seen.push(
      `${kind}: before Edit 'Send'+lucide-send; Edit -> composer '${HELO}', focused, banner 'Editing message' + 'Cancel editing', no 'Attach files', 'Save' title=Save lucide-check no lucide-send; Esc -> banner gone, panel on thread, composer back to the draft, Send+Attach back, message unchanged; Cancel editing -> same, typed edit discarded`
    );
  }
  expect(editPuts(sender)).toHaveLength(putsBefore);
  seen.push('0 m.replace PUTs');
  log('US1-AS2/AS4', seen.join('; '));
});

test('AS2: a mention is edited as a mention and stays one', async () => {
  await open.sender(GROUP);
  const token = text('mention');
  await composer(sender.page).click();
  await composer(sender.page).pressSequentially(`${token} @${READER.name.slice(0, 9)}`, { delay: 30 });
  await sender.page.getByRole('option', { name: new RegExp(escapeRe(READER.name)) }).first().click();
  await composer(sender.page).press('Enter');
  const row = panel(sender.page).locator('[data-message-id]').filter({ hasText: token }).last();
  await expect(row).toContainText(READER.name);
  await chooseEditOn(sender.page, row);
  const value = await composer(sender.page).inputValue();
  expect(value).toContain(token);
  expect(value).toContain(`@${READER.name}`);
  await evidence(sender.page, 'AS2-mention-edit-mode');
  const before = editPuts(sender).length;
  await composer(sender.page).press('End');
  await composer(sender.page).pressSequentially(' fixed', { delay: 30 });
  await composer(sender.page).press('Enter');
  await expect(banner(sender.page)).toHaveCount(0);
  await expect(edited(row)).toBeVisible();
  await expect(row).toContainText(READER.name);
  await expect(row).toContainText('fixed');
  const puts = editPuts(sender).slice(before);
  expect(puts).toHaveLength(1);
  // The edit names the person it mentions in the new content, as a new message does, and tells nobody at the top level.
  const sent = JSON.parse(puts[0].body);
  expect(sent['m.mentions']).toBeUndefined();
  expect(sent['m.new_content']['m.mentions'].user_ids).toHaveLength(1);
  expect(sent['m.new_content'].formatted_body).toContain('https://matrix.to/#/');
  await evidence(sender.page, 'AS2-mention-after-save');
  log('US1-AS2-mention', `edit mode composer value '${value}'; after save row shows the mention + 'fixed' + Edited; PUT ${puts[0].body}`);
});

test('AS5: blank text cannot be saved', async () => {
  const seen: string[] = [];
  for (const kind of KINDS) {
    await open.sender(kind);
    await chooseEdit(sender.page, HELO);
    const save = panel(sender.page).getByRole('button', { name: 'Save', exact: true });
    await expect(save).toBeEnabled();
    for (const blank of ['', '   ']) {
      const before = editPuts(sender).length;
      await composer(sender.page).fill(blank);
      await expect(save).toBeDisabled();
      await composer(sender.page).press('Enter');
      await sender.page.waitForTimeout(1_500);
      expect(editPuts(sender)).toHaveLength(before);
      await expect(banner(sender.page)).toBeVisible();
      await evidence(sender.page, `AS5-${kind}-blank-${blank ? 'spaces' : 'empty'}`);
    }
    await sender.page.keyboard.press('Escape');
    await expect(messageRow(sender.page, HELO)).toBeVisible();
    await expect(edited(messageRow(sender.page, HELO))).toHaveCount(0);
    seen.push(`${kind}: Save enabled with the text (control); '' and '   ' -> Save disabled, Enter sends no PUT, edit mode stays, message unchanged`);
  }
  log('US1-AS5', seen.join('; '));
});

test('AS6: saving unchanged text sends nothing', async () => {
  const seen: string[] = [];
  for (const kind of KINDS) {
    await open.sender(kind);
    const before = editPuts(sender).length;
    await chooseEdit(sender.page, HELO);
    await composer(sender.page).press('Enter');
    await expect(banner(sender.page)).toHaveCount(0);
    await sender.page.waitForTimeout(1_500);
    expect(editPuts(sender)).toHaveLength(before);
    await expect(edited(messageRow(sender.page, HELO))).toHaveCount(0);
    await evidence(sender.page, `AS6-${kind}-unchanged-save`);
    seen.push(`${kind}: Enter with unchanged text -> edit mode left, 0 PUTs, no 'Edited' label`);
  }
  log('US1-AS6', seen.join('; '));
});

test('AS3 + AS8 + AS7: a save shows in place, live for the others, with the edit time; reactions and quotes follow', async ({
  browser,
}) => {
  const as3: string[] = [];
  const as7: string[] = [];
  const as8: string[] = [];
  const savedAt: Partial<Record<Kind, number>> = {};
  for (const kind of KINDS) {
    await open.reader(kind);
    if (kind === GROUP) await open.third();
    await open.sender(kind);
    const row = messageRow(sender.page, HELO);
    const id = await row.getAttribute('data-message-id');
    const order = () =>
      panel(sender.page)
        .locator('[data-message-id]')
        .evaluateAll(els => els.map(el => el.getAttribute('data-message-id')));
    const orderBefore = await order();
    await chooseEdit(sender.page, HELO);
    await composer(sender.page).fill(HELLO);
    const before = editPuts(sender).length;
    savedAt[kind] = Date.now();
    await composer(sender.page).press('Enter');
    await expect(banner(sender.page)).toHaveCount(0);
    const after = messageRow(sender.page, HELLO);
    await expect(edited(after)).toBeVisible();
    expect(await after.getAttribute('data-message-id')).toBe(id);
    expect(await order()).toEqual(orderBefore);
    await expect(messageRow(sender.page, HELO)).toHaveCount(0);
    const puts = editPuts(sender).slice(before);
    expect(puts).toHaveLength(1);
    expect(JSON.parse(puts[0].body)).toEqual({
      msgtype: 'm.text',
      body: `* ${HELLO}`,
      'm.new_content': { msgtype: 'm.text', body: HELLO },
      'm.relates_to': { rel_type: 'm.replace', event_id: id },
    });
    await evidence(sender.page, `AS3-${kind}-sender-after-save`);
    as3.push(`${kind}: Enter -> edit mode left; row ${id} reads '${HELLO}' + Edited; row order identical (${orderBefore.length} rows); one PUT ${puts[0].body}`);

    // AS8: the others, live, no reload.
    for (const viewer of kind === GROUP ? [reader, third] : [reader]) {
      const who = viewer === reader ? 'reader' : 'third';
      const live = messageRow(viewer.page, HELLO);
      await expect(edited(live)).toBeVisible();
      expect(await live.getAttribute('data-message-id')).toBe(id);
      await expect(panel(viewer.page).getByText(HELO)).toHaveCount(0);
      await evidence(viewer.page, `AS8-${kind}-${who}-live`);
      as8.push(`${kind}/${who}: '${HELLO}' + Edited appeared live on the same row id; '${HELO}' nowhere`);
    }

    // AS7: reaction and quote.
    await expect(after).toContainText(emoji[kind] ?? '');
    await expect(replyRow(sender.page, WHICH)).toContainText(HELLO);
    await expect(replyRow(sender.page, WHICH)).not.toContainText(HELO);
    await evidence(sender.page, `AS7-${kind}-reaction-and-quote`);
    as7.push(`${kind}: row keeps '${emoji[kind]}'; reply '${WHICH}' quotes '${HELLO}', not '${HELO}'`);
  }

  // AS8: one tooltip "<sent> Edited <edited>", by keyboard focus and by hovering the label.
  const clock = (ms: number) => new Date(ms).toLocaleTimeString('en-US', { hour: 'numeric', minute: '2-digit' });
  const saved = savedAt[DIRECT] ?? 0;
  const timeShape = new RegExp(`^.+, .+ Edited .+, (${escapeRe(clock(saved))}|${escapeRe(clock(saved + 60_000))})$`);
  await open.reader(DIRECT);
  for (const viewer of [reader, sender]) {
    const who = viewer === reader ? 'reader' : 'sender';
    if (viewer === sender) await open.sender(DIRECT);
    const row = messageRow(viewer.page, HELLO);
    const trigger = row.locator('[data-slot=tooltip-trigger]').first();
    await viewer.page.mouse.move(0, 0);
    await composer(viewer.page).focus();
    for (let i = 0; i < 40 && !(await trigger.evaluate(el => document.activeElement === el)); i++) {
      await viewer.page.keyboard.press('Shift+Tab');
    }
    await expect(trigger).toBeFocused();
    const tooltip = viewer.page.getByRole('tooltip');
    await expect(tooltip).toHaveCount(1);
    await expect(tooltip).toHaveText(timeShape);
    const tip = ((await tooltip.textContent()) ?? '').trim();
    await evidence(viewer.page, `AS8-${who}-keyboard-tooltip`);
    await expect(row.locator('.sr-only').first()).toHaveText(tip);
    expect(await edited(row).evaluate(el => (el as HTMLElement).tabIndex)).toBeLessThan(0);
    await composer(viewer.page).focus();
    await expect(tooltip).toHaveCount(0);
    await settlePointer(viewer.page);
    await edited(row).hover();
    await expect(tooltip).toHaveCount(1);
    await expect(tooltip).toHaveText(tip);
    await evidence(viewer.page, `AS8-${who}-hover-tooltip`);
    await viewer.page.mouse.move(0, 0);
    as8.push(`direct/${who}: keyboard focus -> 1 tooltip '${tip}' (saved at ${clock(saved)}); hover on 'Edited' -> the same 1 tooltip; label tabIndex < 0`);
  }
  const touch = await signIn(browser, READER.email, TOUCH);
  try {
    await openConversation(touch.page, [SENDER.name]);
    const row = messageRow(touch.page, HELLO);
    await row.locator('.text-body').first().tap();
    const revealed = row.getByTestId('chat-revealed-time');
    await expect(revealed).toHaveText(timeShape);
    await evidence(touch.page, 'AS8-touch-revealed-time');
    as8.push(`touch tap -> revealed '${((await revealed.textContent()) ?? '').trim()}'`);
  } finally {
    await touch.close();
  }
  log('US1-AS3', as3.join('; '));
  log('US1-AS7', as7.join('; '));
  log('US1-AS8', as8.join('; '));
});

test('AS10: the edit survives a reload, and a second edit wins', async () => {
  const seen: string[] = [];
  for (const s of [sender, reader, third]) await s.page.reload();
  for (const kind of KINDS) {
    const views: [Session, string, () => Promise<void>][] =
      kind === DIRECT
        ? [
            [sender, 'sender', () => open.sender(kind)],
            [reader, 'reader', () => open.reader(kind)],
          ]
        : [
            [sender, 'sender', () => open.sender(kind)],
            [reader, 'reader', () => open.reader(kind)],
            [third, 'third', () => open.third()],
          ];
    for (const [s, who, go] of views) {
      await go();
      await expect(edited(messageRow(s.page, HELLO))).toBeVisible();
      await expect(messageRow(s.page, HELO)).toHaveCount(0);
      await evidence(s.page, `AS10-${kind}-${who}-after-reload`);
    }
    seen.push(`${kind}: after reload ${views.map(v => v[1]).join(',')} show '${HELLO}' + Edited`);
  }
  for (const kind of KINDS) {
    await open.reader(kind);
    if (kind === GROUP) await open.third();
    await open.sender(kind);
    await chooseEdit(sender.page, HELLO);
    await expect(composer(sender.page)).toHaveValue(HELLO);
    await composer(sender.page).fill(HELLO_ALL);
    await composer(sender.page).press('Enter');
    const viewers: [Session, string][] =
      kind === GROUP
        ? [
            [sender, 'sender'],
            [reader, 'reader'],
            [third, 'third'],
          ]
        : [
            [sender, 'sender'],
            [reader, 'reader'],
          ];
    for (const [s, who] of viewers) {
      await expect(edited(messageRow(s.page, HELLO_ALL))).toBeVisible();
      await expect(messageRow(s.page, HELLO)).toHaveCount(0);
      await evidence(s.page, `AS10-${kind}-${who}-second-edit`);
    }
    seen.push(`${kind}: second edit (composer prefilled '${HELLO}') -> ${viewers.map(v => v[1]).join(',')} show '${HELLO_ALL}' + Edited, '${HELLO}' gone`);
  }
  await reader.page.reload();
  await open.reader(GROUP);
  await expect(edited(messageRow(reader.page, HELLO_ALL))).toBeVisible();
  await evidence(reader.page, 'AS10-group-reader-reload-after-second-edit');
  seen.push(`group/reader reload after second edit: '${HELLO_ALL}' + Edited`);
  log('US1-AS10', seen.join('; '));
});

test('AS9: a reply whose edited original is not loaded quotes the edited text', async ({ browser }) => {
  const quoteMe = text('quote me');
  const quoted = text('quoted edited');
  const late = text('late reply');
  await open.sender(GROUP);
  await send(sender.page, quoteMe);
  await expect(messageRow(sender.page, quoteMe)).toHaveAttribute('data-message-id', /^\$/);
  const originalId = (await messageRow(sender.page, quoteMe).getAttribute('data-message-id')) ?? '';
  await chooseEdit(sender.page, quoteMe);
  await composer(sender.page).fill(quoted);
  await composer(sender.page).press('Enter');
  await expect(edited(messageRow(sender.page, quoted))).toBeVisible();
  const roomPath = roomPathOf(sender, quoted);

  // More than the popup loads on open (initial sync 20 + one 100-event page back).
  let fillers = 0;
  for (let i = 0; i < 150; i += 10) {
    const batch = await Promise.all(
      Array.from({ length: 10 }, (_, k) =>
        rawMatrix(sender, 'PUT', `${roomPath}/send/m.room.message/filler-${RUN}-${i + k}`, {
          msgtype: 'm.text',
          body: `filler ${RUN} ${i + k}`,
        })
      )
    );
    for (const r of batch) {
      expect(r.status, JSON.stringify(r.json)).toBe(200);
      expect(r.json.event_id).toBeTruthy();
      fillers++;
    }
  }
  await open.reader(GROUP);
  const reply = await rawMatrix(reader, 'PUT', `${roomPath}/send/m.room.message/reply-${RUN}`, {
    msgtype: 'm.text',
    body: late,
    'm.relates_to': { 'm.in_reply_to': { event_id: originalId } },
  });
  expect(reply.status, JSON.stringify(reply.json)).toBe(200);
  expect(reply.json.event_id).toBeTruthy();

  const fresh = await signIn(browser, READER.email);
  try {
    const contextRead = fresh.page.waitForResponse(
      res => res.url().includes(`/context/${encodeURIComponent(originalId)}`) && res.url().includes('limit=0'),
      { timeout: 60_000 }
    );
    await openConversation(fresh.page, [SENDER.name, THIRD.name]);
    const quote = replyRow(fresh.page, late);
    await expect(quote).toBeVisible();
    const response = await contextRead;
    expect(response.status()).toBe(200);
    const body = (await response.json()) as {
      event?: { unsigned?: { 'm.relations'?: { 'm.replace'?: { content?: { 'm.new_content'?: { body?: string } } } } } };
    };
    const bundled = body.event?.unsigned?.['m.relations']?.['m.replace']?.content?.['m.new_content']?.body;
    expect(bundled).toBe(quoted);
    await expect(messageRow(fresh.page, quoted)).toHaveCount(0);
    await expect(messageRow(fresh.page, quoteMe)).toHaveCount(0);
    await expect(quote).toContainText(quoted);
    await expect(quote).not.toContainText(quoteMe);
    await expect(quote).not.toContainText('Original message not available');
    await evidence(fresh.page, 'AS9-fresh-reader-unloaded-quote');
    log(
      'US1-AS9',
      `original ${originalId} '${quoteMe}' edited to '${quoted}' in the UI; ${fillers} fillers 200 with event_id; reply ${reply.json.event_id} 200; fresh reader context: original row not loaded; ${response.url().replace(BASE, '')} -> ${response.status()} bundled m.replace new_content.body '${bundled}'; quote text '${((await quote.textContent()) ?? '').trim()}'`
    );
  } finally {
    await fresh.close();
  }
});
