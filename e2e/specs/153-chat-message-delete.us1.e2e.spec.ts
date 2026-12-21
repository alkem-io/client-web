import { writeFileSync } from 'node:fs';
import { type Browser, type BrowserContextOptions, type Locator, type Page, expect, test } from '@playwright/test';
import { LoginPage } from '../fixtures/loginPage';

/**
 * @forge-acceptance
 * Deleting a chat message: delete my own message.
 *
 * Walks the checks below in a 1:1 (sender <-> reader) and a group (sender, reader, third) of the chat popup:
 *  - Delete is offered on my own sent message in a 1:1 and in a group.
 *  - Delete asks first: Cancel leaves the message as it was and sends nothing; Confirm sends one redaction.
 *  - Everyone sees "Message deleted" in the message's place, live, and again after a reload.
 *  - A reply to it stays, and its quote reads "Message deleted", never the deleted text; also when the deleted
 *    parent is not loaded and the quote is read through GET /context/{parent}?limit=0.
 *  - An image message and a file message can be deleted; the attachment is no longer shown.
 *  - The chat list no longer shows the deleted text as the last message (it shows the message before it).
 *  - Deleting tells no one: no unread badge, no sound (HTMLMediaElement.play calls counted, with a control send
 *    that does play), no mail (optional E2E_MAIL_URL), and the sender sends nothing besides the redaction.
 *  - Someone else's message offers no Delete, in the sender's and the other members' views. A raw redaction of it
 *    by another member is sent and its answer recorded (not asserted: the room's power levels decide it).
 *
 * Every message text carries a per-run token, so the walk can run again against the same accounts.
 * Raw Matrix requests (/context fillers, the other-member redaction probe) run from the signed-in page with the session header the
 * client sent.
 *
 * Headless by default (root playwright.config.ts, UI_HEADLESS unset or true); never run headed. Needs a live
 * stack and three accounts that can chat with each other (verified Kratos identities, English, used by no
 * other walk at the same time):
 *   ALKEMIO_BASE_URL (default http://localhost:3600), AUTH_TEST_HARNESS_PASSWORD,
 *   E2E_CHAT_SENDER_EMAIL + E2E_CHAT_SENDER_NAME, E2E_CHAT_READER_EMAIL + E2E_CHAT_READER_NAME,
 *   E2E_CHAT_THIRD_EMAIL + E2E_CHAT_THIRD_NAME (display names as the chat shows them),
 *   optional E2E_ATTACHMENT_PATH (default e2e/fixtures/assets/attachment-smoke.png), optional E2E_MAIL_URL (mailpit),
 *   optional E2E_CHROMIUM_EXECUTABLE, optional DELETE_EVIDENCE_DIR (screenshots and a JSON observation log).
 */

const BASE = process.env.ALKEMIO_BASE_URL || 'http://localhost:3600';
const PASSWORD = process.env.AUTH_TEST_HARNESS_PASSWORD;
const SENDER = { email: process.env.E2E_CHAT_SENDER_EMAIL ?? '', name: process.env.E2E_CHAT_SENDER_NAME ?? '' };
const READER = { email: process.env.E2E_CHAT_READER_EMAIL ?? '', name: process.env.E2E_CHAT_READER_NAME ?? '' };
const THIRD = { email: process.env.E2E_CHAT_THIRD_EMAIL ?? '', name: process.env.E2E_CHAT_THIRD_NAME ?? '' };
const ATTACHMENT = process.env.E2E_ATTACHMENT_PATH ?? 'e2e/fixtures/assets/attachment-smoke.png';
const MAIL = process.env.E2E_MAIL_URL;
const EVIDENCE = process.env.DELETE_EVIDENCE_DIR;
const RUN = Date.now().toString(36).slice(-5);
const DELETED = 'Message deleted';

test.use({
  ...(process.env.E2E_CHROMIUM_EXECUTABLE
    ? { launchOptions: { executablePath: process.env.E2E_CHROMIUM_EXECUTABLE } }
    : {}),
});
test.describe.configure({ mode: 'serial' });
test.setTimeout(300_000);

type Session = {
  page: Page;
  email: string;
  requests: { method: string; url: string; body: string; at: number }[];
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

async function signIn(browser: Browser, email: string): Promise<Session> {
  const context = await browser.newContext({ locale: 'en-US', viewport: { width: 1400, height: 900 } });
  // Counts every media play the page attempts (the chat and notification cues), autoplay-blocked or not.
  await context.addInitScript(() => {
    const w = window as unknown as { __plays: string[] };
    w.__plays = [];
    const play = HTMLMediaElement.prototype.play;
    HTMLMediaElement.prototype.play = function (this: HTMLMediaElement) {
      w.__plays.push(this.currentSrc || this.src);
      return play.call(this);
    };
  });
  const page = await context.newPage();
  const session: Session = { page, email, requests: [], close: () => context.close() };
  page.on('request', request => {
    if (!request.url().includes('/_matrix/')) return;
    session.requests.push({ method: request.method(), url: request.url(), body: request.postData() ?? '', at: Date.now() });
    const h = request.headers();
    if (h['x-alkemio-client']) session.headers = { 'X-Alkemio-Client': h['x-alkemio-client'] };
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

const plays = (s: Session) => s.page.evaluate(() => (window as unknown as { __plays: string[] }).__plays.slice());

const panel = (page: Page): Locator =>
  page.locator('[role=dialog]').filter({ has: page.getByRole('button', { name: 'Close chat' }) }).last();
const composer = (page: Page): Locator => page.getByRole('textbox', { name: 'Write a message…' });
const rows = (page: Page): Locator => panel(page).locator('[data-message-id]');
const rowById = (page: Page, id: string): Locator => panel(page).locator(`[data-message-id="${id}"]`);
const deleteButton = (row: Locator): Locator => row.getByRole('button', { name: 'Delete', exact: true });
const confirmDialog = (page: Page): Locator => page.getByRole('alertdialog', { name: 'Delete this message?' });

/** The message row whose own bubble text is `body` (a reply quoting it is a different row). */
const messageRow = (page: Page, body: string): Locator =>
  rows(page)
    .filter({ has: page.locator('.text-body', { hasText: new RegExp(`^\\s*${escapeRe(body)}\\s*$`) }) })
    .last();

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

const conversationName = (names: string[]) => {
  const [x, y] = names.map(escapeRe);
  return names.length === 1 ? new RegExp(`^${x}(?! and)`) : new RegExp(`^(${x} and ${y}|${y} and ${x})`);
};
/** The conversation's row in the chat list. */
const listRow = (page: Page, names: string[]): Locator =>
  panel(page)
    .getByRole('listitem')
    .filter({ has: page.getByRole('button', { name: conversationName(names) }) })
    .first();
const listPreview = (row: Locator): Locator => row.locator('span.truncate.text-caption').first();
const listBadge = (row: Locator): Locator => row.locator('[data-slot=badge]');

/** Opens a 1:1 (one name) or a group (two names, either order) from the conversation list. */
async function openConversation(page: Page, names: string[]) {
  await toList(page);
  await panel(page).getByRole('listitem').getByRole('button', { name: conversationName(names) }).first().click();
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

async function send(page: Page, body: string): Promise<string> {
  await composer(page).fill(body);
  await composer(page).press('Enter');
  const row = messageRow(page, body);
  await expect(row).toBeVisible();
  // The id is the server's event id once the send is accepted (a pending row carries a local one).
  await expect(row).toHaveAttribute('data-message-id', /^\$/, { timeout: 30_000 });
  return (await row.getAttribute('data-message-id')) ?? '';
}

/** Sends one attachment (a file path or an in-memory file) with no text; returns the new row's id. */
async function sendAttachment(page: Page, file: string | { name: string; mimeType: string; buffer: Buffer }) {
  const before = await rows(page).count();
  await panel(page).locator('input[type=file]').first().setInputFiles(file);
  const sendButton = panel(page).getByRole('button', { name: 'Send', exact: true });
  await expect(sendButton).toBeEnabled({ timeout: 30_000 });
  await sendButton.click();
  await expect(rows(page)).toHaveCount(before + 1, { timeout: 30_000 });
  const row = rows(page).last();
  await expect(row).toHaveAttribute('data-message-id', /^\$/, { timeout: 30_000 });
  return (await row.getAttribute('data-message-id')) ?? '';
}

/** Parks the pointer away from the thread (ends Radix Tooltip's grace state too). */
async function settlePointer(page: Page) {
  await page.mouse.move(0, 0);
  await page.mouse.move(4, 4);
  await page.waitForTimeout(400);
}

async function hover(page: Page, row: Locator) {
  await settlePointer(page);
  const body = row.locator('.text-body').first();
  await ((await body.count()) ? body : row).hover();
}

const redactPuts = (s: Session) => s.requests.filter(r => r.method === 'PUT' && r.url.includes('/redact/'));
const redactsOf = (s: Session, id: string) => redactPuts(s).filter(r => r.url.includes(`/redact/${encodeURIComponent(id)}/`));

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

/** Hovers the row, clicks Delete and confirms; returns the redaction PUTs it caused. */
async function deleteMessage(s: Session, id: string) {
  const row = rowById(s.page, id);
  const before = redactPuts(s).length;
  await hover(s.page, row);
  await deleteButton(row).click();
  await expect(confirmDialog(s.page)).toBeVisible();
  await confirmDialog(s.page).getByRole('button', { name: 'Delete', exact: true }).click();
  await expect(confirmDialog(s.page)).toHaveCount(0);
  await expect(row).toContainText(DELETED);
  await s.page.waitForTimeout(1_500);
  return redactPuts(s).slice(before);
}

const DIRECT = 'direct';
const GROUP = 'group';
type Kind = typeof DIRECT | typeof GROUP;
const KINDS: Kind[] = [DIRECT, GROUP];

let sender: Session;
let reader: Session;
let third: Session;
const TARGET = text('delete me please');
const KEEP = text('keep me');
const REPLY = text('a reply to it');
const NOT_YOURS = text('not yours to delete');
const ids: Record<Kind, { target: string; keep: string; reply: string }> = {
  direct: { target: '', keep: '', reply: '' },
  group: { target: '', keep: '', reply: '' },
};

const open = {
  sender: (kind: Kind) => openConversation(sender.page, kind === DIRECT ? [READER.name] : [READER.name, THIRD.name]),
  reader: (kind: Kind) => openConversation(reader.page, kind === DIRECT ? [SENDER.name] : [SENDER.name, THIRD.name]),
  third: () => openConversation(third.page, [SENDER.name, READER.name]),
};
const names = {
  sender: (kind: Kind) => (kind === DIRECT ? [READER.name] : [READER.name, THIRD.name]),
  reader: (kind: Kind) => (kind === DIRECT ? [SENDER.name] : [SENDER.name, THIRD.name]),
};
const viewersOf = (kind: Kind): [Session, string, () => Promise<void>][] =>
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

test.beforeAll(async ({ browser }, testInfo) => {
  testInfo.setTimeout(300_000);
  for (const account of [SENDER, READER, THIRD]) {
    if (!account.email || !account.name) throw new Error('E2E_CHAT_{SENDER,READER,THIRD}_{EMAIL,NAME} are required');
  }
  sender = await signIn(browser, SENDER.email);
  reader = await signIn(browser, READER.email);
  third = await signIn(browser, THIRD.email);
  await startConversation(sender.page, [READER.name]);
  ids.direct.target = await send(sender.page, TARGET);
  ids.direct.keep = await send(sender.page, KEEP);
  await startConversation(sender.page, [READER.name, THIRD.name]);
  ids.group.target = await send(sender.page, TARGET);
  ids.group.keep = await send(sender.page, KEEP);
  for (const kind of KINDS) {
    await open.reader(kind);
    const row = rowById(reader.page, ids[kind].target);
    await hover(reader.page, row);
    await row.getByRole('button', { name: 'Reply', exact: true }).click();
    ids[kind].reply = await send(reader.page, REPLY);
    await expect(rowById(reader.page, ids[kind].reply)).toContainText(TARGET);
    await evidence(reader.page, `setup-${kind}-reader-replied`);
  }
  log(
    'setup',
    `sender sent '${TARGET}' and '${KEEP}' in the 1:1 and the group; reader replied '${REPLY}' to '${TARGET}' in both; ids ${JSON.stringify(ids)}`
  );
});

test.afterAll(async () => {
  await Promise.all([sender, reader, third].filter(Boolean).map(s => s.close()));
});

test('Delete is offered on my own messages only', async () => {
  const seen: string[] = [];
  for (const kind of KINDS) {
    await open.sender(kind);
    const own = rowById(sender.page, ids[kind].target);
    await sender.page.mouse.move(0, 0);
    await expect(deleteButton(own)).toHaveCount(1);
    await expect(deleteButton(own)).toHaveCSS('opacity', '0');
    await hover(sender.page, own);
    await expect(deleteButton(own)).toHaveCSS('opacity', '1');
    await evidence(sender.page, `AC1-${kind}-own-hover-delete`);
    const other = rowById(sender.page, ids[kind].reply);
    await hover(sender.page, other);
    await expect(other.getByRole('button', { name: 'Reply', exact: true })).toHaveCount(1);
    await expect(deleteButton(other)).toHaveCount(0);
    await evidence(sender.page, `AC8-${kind}-sender-sees-reader-reply-no-delete`);
    const viewers = kind === GROUP ? ([[reader, 'reader'], [third, 'third']] as const) : ([[reader, 'reader']] as const);
    for (const [viewer, who] of viewers) {
      if (viewer === reader) await open.reader(kind);
      else await open.third();
      const peer = rowById(viewer.page, ids[kind].target);
      await hover(viewer.page, peer);
      await expect(peer.getByRole('button', { name: 'Reply', exact: true })).toHaveCount(1);
      await expect(deleteButton(peer)).toHaveCount(0);
      await evidence(viewer.page, `AC8-${kind}-${who}-sees-sender-message-no-delete`);
    }
    seen.push(
      `${kind}: sender's own '${TARGET}' has 1 Delete (opacity 0 -> 1 on hover); reader's reply in sender view has Reply, 0 Delete; sender's message in ${viewers.map(v => v[1]).join('+')} view has Reply, 0 Delete`
    );
  }
  log('AC1', seen.filter(s => s.includes("own")).join('; '));

  // The check is about the client: it offers no Delete on someone else's message (asserted above). What the server does
  // with a raw redaction of it by another member is recorded, not asserted: the room's Matrix power levels decide
  // it, and a server-go change is out of scope here.
  const probes: string[] = [];
  for (const kind of KINDS) {
    const [peer, who] = kind === DIRECT ? [reader, 'reader'] : [third, 'third'];
    await open.sender(kind);
    const probeId = await send(sender.page, NOT_YOURS);
    if (peer === reader) await open.reader(kind);
    else await open.third();
    await expect(rowById(peer.page, probeId)).toBeVisible();
    await hover(peer.page, rowById(peer.page, probeId));
    await expect(deleteButton(rowById(peer.page, probeId))).toHaveCount(0);
    const room = roomPathOf(sender, NOT_YOURS);
    const levels = await rawMatrix(peer, 'GET', `${room}/state/m.room.power_levels/`);
    const raw = await rawMatrix(peer, 'PUT', `${room}/redact/${encodeURIComponent(probeId)}/us1-probe-${kind}-${RUN}`, {});
    await peer.page.waitForTimeout(3_000);
    const shown = ((await rowById(sender.page, probeId).textContent()) ?? '').trim();
    await evidence(sender.page, `AC8-${kind}-after-raw-peer-redaction`);
    probes.push(
      `${kind}: ${who}'s raw PUT redact of the sender's '${NOT_YOURS}' -> ${raw.status} ${JSON.stringify(raw.json)}; power levels ${JSON.stringify(levels.json)}; sender's row then reads '${shown}'`
    );
    // The next kind's probe finds its own send.
    sender.requests = sender.requests.filter(r => !r.body.includes(NOT_YOURS));
  }
  log('AC8', `${seen.join('; ')}; server probe (recorded): ${probes.join('; ')}`);
});

test('confirm first; then everyone sees the placeholder, live and after reload; replies stay', async () => {
  const as2: string[] = [];
  const as3: string[] = [];
  const as4: string[] = [];
  for (const kind of KINDS) {
    for (const [, , go] of viewersOf(kind).slice(1)) await go();
    await open.sender(kind);
    const order = () => rows(sender.page).evaluateAll(els => els.map(el => el.getAttribute('data-message-id')));
    const orderBefore = await order();

    // Cancel leaves it.
    const keep = rowById(sender.page, ids[kind].keep);
    const before = redactPuts(sender).length;
    await hover(sender.page, keep);
    await deleteButton(keep).click();
    const dialog = confirmDialog(sender.page);
    await expect(dialog).toBeVisible();
    await expect(dialog).toContainText('It will be removed for everyone in this chat. This cannot be undone.');
    await expect(dialog.getByRole('button', { name: 'Cancel', exact: true })).toBeVisible();
    await expect(dialog.getByRole('button', { name: 'Delete', exact: true })).toBeVisible();
    await evidence(sender.page, `AC2-${kind}-confirmation-dialog`);
    await dialog.getByRole('button', { name: 'Cancel', exact: true }).click();
    await expect(dialog).toHaveCount(0);
    await sender.page.waitForTimeout(1_500);
    expect(redactPuts(sender)).toHaveLength(before);
    await expect(messageRow(sender.page, KEEP)).toBeVisible();
    await expect(keep).not.toContainText(DELETED);
    await evidence(sender.page, `AC2-${kind}-after-cancel`);

    // Confirm sends one redaction.
    const puts = await deleteMessage(sender, ids[kind].target);
    expect(puts).toHaveLength(1);
    expect(redactsOf(sender, ids[kind].target)).toHaveLength(1);
    await evidence(sender.page, `AC2-${kind}-after-confirm`);
    as2.push(
      `${kind}: Delete -> alertdialog 'Delete this message?' + body + Cancel/Delete; Cancel -> dialog closed, 0 redact PUTs, '${KEEP}' unchanged; Confirm -> exactly 1 PUT ${new URL(puts[0].url).pathname}`
    );

    // in place, live, for everyone.
    expect(await order()).toEqual(orderBefore);
    for (const [s, who] of viewersOf(kind)) {
      const row = rowById(s.page, ids[kind].target);
      await expect(row).toContainText(DELETED);
      await expect(messageRow(s.page, TARGET)).toHaveCount(0);
      await expect(row.getByRole('button')).toHaveCount(0);
      await evidence(s.page, `AC3-${kind}-${who}-live`);
      as3.push(`${kind}/${who}: row ${ids[kind].target} reads '${DELETED}' live, no '${TARGET}' bubble, 0 buttons on the row`);
    }
    as3.push(`${kind}: sender's row order unchanged (${orderBefore.length} rows)`);

    // the reply stays, its quote says deleted.
    for (const [s, who] of viewersOf(kind)) {
      const reply = rowById(s.page, ids[kind].reply);
      await expect(messageRow(s.page, REPLY)).toBeVisible();
      await expect(reply).toContainText(DELETED);
      await expect(reply).not.toContainText(TARGET);
      await evidence(s.page, `AC4-${kind}-${who}-reply-quote`);
      as4.push(`${kind}/${who}: reply '${REPLY}' stays, its quote reads '${DELETED}', no '${TARGET}'`);
    }
  }

  // after a reload.
  for (const s of [sender, reader, third]) await s.page.reload();
  for (const kind of KINDS) {
    for (const [s, who, go] of viewersOf(kind)) {
      await go();
      await expect(rowById(s.page, ids[kind].target)).toContainText(DELETED);
      await expect(messageRow(s.page, TARGET)).toHaveCount(0);
      await expect(messageRow(s.page, REPLY)).toBeVisible();
      await expect(rowById(s.page, ids[kind].reply)).toContainText(DELETED);
      await expect(rowById(s.page, ids[kind].reply)).not.toContainText(TARGET);
      await expect(panel(s.page).getByText(TARGET)).toHaveCount(0);
      await evidence(s.page, `AC3-${kind}-${who}-after-reload`);
      as3.push(`${kind}/${who} after reload: '${DELETED}' at ${ids[kind].target}; '${TARGET}' nowhere in the panel`);
      as4.push(`${kind}/${who} after reload: reply stays, quote '${DELETED}'`);
    }
  }
  log('AC2', as2.join('; '));
  log('AC3', as3.join('; '));
  log('AC4', as4.join('; '));
});

test('a reply whose deleted parent is not loaded quotes it as deleted', async ({ browser }) => {
  const parent = text('quoted then deleted');
  const late = text('late reply');
  await open.sender(GROUP);
  const parentId = await send(sender.page, parent);
  const roomPath = roomPathOf(sender, parent);
  // More than the popup loads on open (initial sync 20 + one 100-event page back).
  let fillers = 0;
  for (let i = 0; i < 150; i += 10) {
    const batch = await Promise.all(
      Array.from({ length: 10 }, (_, k) =>
        rawMatrix(sender, 'PUT', `${roomPath}/send/m.room.message/us1-filler-${RUN}-${i + k}`, {
          msgtype: 'm.text',
          body: `filler ${RUN} ${i + k}`,
        })
      )
    );
    for (const r of batch) {
      expect(r.status, JSON.stringify(r.json)).toBe(200);
      fillers++;
    }
  }
  const reply = await rawMatrix(reader, 'PUT', `${roomPath}/send/m.room.message/us1-late-${RUN}`, {
    msgtype: 'm.text',
    body: late,
    'm.relates_to': { 'm.in_reply_to': { event_id: parentId } },
  });
  expect(reply.status, JSON.stringify(reply.json)).toBe(200);
  // The sender deletes the parent the way the client does (the same redact route).
  const redact = await rawMatrix(sender, 'PUT', `${roomPath}/redact/${encodeURIComponent(parentId)}/us1-ctx-${RUN}`, {});
  expect(redact.status, JSON.stringify(redact.json)).toBe(200);

  const fresh = await signIn(browser, READER.email);
  try {
    const contextRead = fresh.page.waitForResponse(
      res => res.url().includes(`/context/${encodeURIComponent(parentId)}`) && res.url().includes('limit=0'),
      { timeout: 60_000 }
    );
    await openConversation(fresh.page, [SENDER.name, THIRD.name]);
    const row = messageRow(fresh.page, late);
    await expect(row).toBeVisible();
    const response = await contextRead;
    expect(response.status()).toBe(200);
    const body = (await response.json()) as { event?: { content?: Record<string, unknown>; unsigned?: Record<string, unknown> } };
    expect(body.event?.unsigned?.redacted_because).toBeTruthy();
    await expect(rowById(fresh.page, parentId)).toHaveCount(0);
    await expect(row).toContainText(DELETED);
    await expect(row).not.toContainText(parent);
    await expect(row).not.toContainText('Original message not available');
    await evidence(fresh.page, 'AC4-unloaded-parent-quote');
    log(
      'AC4-context',
      `parent ${parentId} '${parent}'; ${fillers} fillers; reply ${reply.json.event_id}; raw redact -> ${redact.status}; fresh reader: parent row not loaded; ${response.url().replace(BASE, '')} -> ${response.status()} content ${JSON.stringify(body.event?.content)} redacted_because present; reply quote '${((await row.textContent()) ?? '').trim()}'`
    );
  } finally {
    await fresh.close();
  }
});

test('an image message and a file message can be deleted; the attachment is gone', async () => {
  const seen: string[] = [];
  await open.reader(DIRECT);
  await open.sender(DIRECT);
  const imageId = await sendAttachment(sender.page, ATTACHMENT);
  const fileName = `us1-notes-${RUN}.pdf`;
  const fileId = await sendAttachment(sender.page, { name: fileName, mimeType: 'application/pdf', buffer: minimalPdf() });
  const imgSrcs = (page: Page, id: string) =>
    rowById(page, id).locator('img').evaluateAll(els => els.map(el => (el as HTMLImageElement).getAttribute('src') ?? ''));
  const before: Record<string, Record<string, string[]>> = {};
  for (const [s, who] of viewersOf(DIRECT)) {
    await expect(rowById(s.page, imageId).locator('img').first()).toBeVisible({ timeout: 30_000 });
    await expect(rowById(s.page, fileId)).toContainText(fileName);
    before[who] = { image: await imgSrcs(s.page, imageId), file: await imgSrcs(s.page, fileId) };
    await evidence(s.page, `AC5-${who}-before-delete`);
  }
  for (const [id, label] of [
    [imageId, 'image'],
    [fileId, 'file'],
  ] as const) {
    const row = rowById(sender.page, id);
    await hover(sender.page, row);
    await expect(deleteButton(row)).toHaveCount(1);
    const puts = await deleteMessage(sender, id);
    expect(puts).toHaveLength(1);
    for (const [s, who] of viewersOf(DIRECT)) {
      const viewed = rowById(s.page, id);
      await expect(viewed).toContainText(DELETED);
      const after = await imgSrcs(s.page, id);
      // Only what is not the attachment (an avatar) may remain.
      expect(after.length).toBeLessThan(Math.max(before[who][label].length, 1));
      if (label === 'file') await expect(viewed).not.toContainText(fileName);
      await expect(viewed.getByRole('link')).toHaveCount(0);
      await evidence(s.page, `AC5-${label}-${who}-after-delete`);
      seen.push(`${label}/${who}: ${before[who][label].length} img before -> ${after.length} after, '${DELETED}'${label === 'file' ? `, '${fileName}' gone` : ''}, 0 links`);
    }
    seen.push(`${label}: Delete offered on the attachment row, confirm -> 1 PUT redact`);
  }
  await reader.page.reload();
  await open.reader(DIRECT);
  for (const id of [imageId, fileId]) await expect(rowById(reader.page, id)).toContainText(DELETED);
  await expect(rowById(reader.page, fileId)).not.toContainText(fileName);
  await evidence(reader.page, 'AC5-reader-after-reload');
  seen.push(`reader after reload: both rows '${DELETED}', '${fileName}' gone`);
  log('AC5', seen.join('; '));
});

test('the chat list drops the deleted text, and deleting tells no one', async () => {
  const as6: string[] = [];
  const as7: string[] = [];
  for (const kind of KINDS) {
    const prev = text(`previous words ${kind}`);
    const last = text(`last words ${kind}`);
    await toList(reader.page);
    const row = listRow(reader.page, names.reader(kind));
    await open.sender(kind);
    const playsBeforeControl = (await plays(reader)).length;
    await send(sender.page, prev);
    const lastId = await send(sender.page, last);
    // Control: a new message does show in the list, raise the badge and play the cue.
    await expect(listPreview(row)).toContainText(last);
    await expect(listBadge(row)).toBeVisible();
    const controlBadge = ((await listBadge(row).textContent()) ?? '').trim();
    await expect.poll(async () => (await plays(reader)).length, { timeout: 10_000 }).toBeGreaterThan(playsBeforeControl);
    await evidence(reader.page, `AC7-${kind}-control-new-message-badge`);
    // The reader reads it; the badge clears.
    await open.reader(kind);
    await expect(messageRow(reader.page, last)).toBeVisible();
    await toList(reader.page);
    await expect(listBadge(row)).toHaveCount(0);
    await reader.page.waitForTimeout(6_000); // past the cue's 5 s debounce
    const playsBefore = (await plays(reader)).length;
    const mailBefore = MAIL ? await mailCount(reader.email) : undefined;
    const t0 = Date.now();

    await open.sender(kind);
    const puts = await deleteMessage(sender, lastId);
    expect(puts).toHaveLength(1);

    // the reader's and the sender's list.
    await expect(listPreview(row)).not.toContainText(last);
    await expect(listPreview(row)).toContainText(prev);
    await toList(sender.page);
    const senderRow = listRow(sender.page, names.sender(kind));
    await expect(listPreview(senderRow)).not.toContainText(last);
    await expect(listPreview(senderRow)).toContainText(prev);
    await evidence(reader.page, `AC6-${kind}-reader-list`);
    await evidence(sender.page, `AC6-${kind}-sender-list`);
    as6.push(
      `${kind}: list preview before '${last}'; after delete reader '${((await listPreview(row).textContent()) ?? '').trim()}', sender '${((await listPreview(senderRow).textContent()) ?? '').trim()}'`
    );

    // nothing new for the reader.
    await reader.page.waitForTimeout(6_000);
    await expect(listBadge(row)).toHaveCount(0);
    const playsAfter = (await plays(reader)).length;
    expect(playsAfter).toBe(playsBefore);
    const t1 = Date.now();
    const sent = sender.requests.filter(r => r.at >= t0 && r.at <= t1 && r.method !== 'GET' && r.method !== 'OPTIONS');
    expect(sent.filter(r => r.url.includes('/send/'))).toHaveLength(0);
    expect(sent.filter(r => r.url.includes('/redact/'))).toHaveLength(1);
    const mailAfter = MAIL ? await mailCount(reader.email) : undefined;
    if (MAIL) expect(mailAfter).toBe(mailBefore);
    await evidence(reader.page, `AC7-${kind}-no-badge-after-delete`);
    as7.push(
      `${kind}: control send -> badge '${controlBadge}', reader plays ${playsBeforeControl} -> >${playsBeforeControl}; read -> badge gone; delete window ${new Date(t0).toISOString()}..${new Date(t1).toISOString()}: no badge, reader plays ${playsBefore} -> ${playsAfter}, sender non-GET Matrix requests ${JSON.stringify(sent.map(r => `${r.method} ${new URL(r.url).pathname}`))}${MAIL ? `, reader mail ${mailBefore} -> ${mailAfter}` : ''}`
    );
  }

  // after a reload.
  await reader.page.reload();
  await toList(reader.page);
  for (const kind of KINDS) {
    const row = listRow(reader.page, names.reader(kind));
    await expect(listPreview(row)).not.toContainText(text(`last words ${kind}`));
    await expect(listPreview(row)).toContainText(text(`previous words ${kind}`));
    as6.push(`${kind} after reader reload: preview '${((await listPreview(row).textContent()) ?? '').trim()}'`);
  }
  await evidence(reader.page, 'AC6-reader-list-after-reload');
  log('AC6', as6.join('; '));
  log('AC7', as7.join('; '));
});

async function mailCount(to: string): Promise<number> {
  const res = await fetch(`${MAIL}/api/v1/search?query=${encodeURIComponent(`to:${to}`)}&limit=1`);
  const body = (await res.json()) as { messages_count?: number; total?: number };
  return body.messages_count ?? body.total ?? 0;
}

/** A one-page PDF, built so its xref offsets are right (the server sniffs the type; plain text is refused). */
function minimalPdf(): Buffer {
  const objects = [
    '<< /Type /Catalog /Pages 2 0 R >>',
    '<< /Type /Pages /Kids [3 0 R] /Count 1 >>',
    '<< /Type /Page /Parent 2 0 R /MediaBox [0 0 200 200] >>',
  ];
  let body = '%PDF-1.4\n';
  const offsets: number[] = [];
  objects.forEach((object, i) => {
    offsets.push(body.length);
    body += `${i + 1} 0 obj\n${object}\nendobj\n`;
  });
  const xref = body.length;
  body += `xref\n0 ${objects.length + 1}\n0000000000 65535 f \n`;
  for (const offset of offsets) body += `${String(offset).padStart(10, '0')} 00000 n \n`;
  body += `trailer\n<< /Size ${objects.length + 1} /Root 1 0 R >>\nstartxref\n${xref}\n%%EOF\n`;
  return Buffer.from(body, 'latin1');
}
