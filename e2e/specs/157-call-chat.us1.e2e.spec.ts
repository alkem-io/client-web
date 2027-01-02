import { appendFileSync } from 'node:fs';
import { type Browser, expect, type FrameLocator, type Locator, type Page, type TestInfo, test } from '@playwright/test';
import { closeMessageMenu, messageMenuButton, messageMenuItem, pickFromMessageMenu } from '../fixtures/chatMessage';
import { FAKE_MEDIA_ARGS } from '../fixtures/groupCall';

/**
 * @forge-acceptance
 * The conversation's chat beside a call, on a desktop window (1280x800). Two people in a group call, then in a
 * one-to-one call.
 *
 * What "the call is never reloaded" means here: the call's iframe is the same DOM node, fires no further load event,
 * keeps the document it had, and the person's own call membership event in the room is not written again, while the
 * other person keeps seeing them.
 *
 * Headless by default (root playwright.config.ts); never run headed. Needs a live stack configured for calls and two
 * Feature Beta Testers who share a group conversation and a one-to-one conversation no other walk uses:
 *   ALKEMIO_BASE_URL, AUTH_TEST_HARNESS_PASSWORD,
 *   E2E_CALL_CHAT_EMAIL_A + E2E_CALL_CHAT_NAME_A, E2E_CALL_CHAT_EMAIL_B + E2E_CALL_CHAT_NAME_B (names as shown),
 *   E2E_CALL_CHAT_GROUP (the group conversation's name),
 *   optional E2E_CALL_CHAT_EVIDENCE_DIR (screenshots and a JSON-lines log of what was observed).
 */
const BASE = process.env.ALKEMIO_BASE_URL || 'http://localhost:3000';
const PASSWORD = process.env.AUTH_TEST_HARNESS_PASSWORD ?? '';
const A = { email: process.env.E2E_CALL_CHAT_EMAIL_A ?? '', name: process.env.E2E_CALL_CHAT_NAME_A ?? '' };
const B = { email: process.env.E2E_CALL_CHAT_EMAIL_B ?? '', name: process.env.E2E_CALL_CHAT_NAME_B ?? '' };
const GROUP = process.env.E2E_CALL_CHAT_GROUP ?? '';
const EVIDENCE = process.env.E2E_CALL_CHAT_EVIDENCE_DIR;
const RUN = Date.now().toString(36).slice(-5);
const SYNC = 20_000;

test.use({ launchOptions: { args: FAKE_MEDIA_ARGS } });
test.setTimeout(240_000);
test.skip(!GROUP || !A.email || !A.name || !B.email || !B.name, 'the E2E_CALL_CHAT_* accounts and group are not set');

type Marked = HTMLIFrameElement & { __mark?: string; __loads?: number };
type RoomEvent = { type: string; sender: string; event_id: string; state_key?: string; content: Record<string, unknown> };

const note = (info: TestInfo, observed: string) => {
  if (EVIDENCE) appendFileSync(`${EVIDENCE}/US1-observations.jsonl`, `${JSON.stringify({ run: RUN, test: info.title, observed })}\n`);
};

/** One signed-in person, with the surfaces of their call window. */
class Person {
  headers: Record<string, string> = {};
  userId = '';
  /** Matrix requests sent by the platform page itself, not by the call UI in the iframe. */
  sent: { method: string; url: string; body: string }[] = [];
  errors: string[] = [];

  constructor(
    readonly page: Page,
    readonly name: string
  ) {
    page.on('request', request => {
      const client = request.headers()['x-alkemio-client'];
      if (!request.url().includes('/_matrix/')) return;
      if (client) this.headers = { 'X-Alkemio-Client': client };
      if (request.frame() === page.mainFrame()) {
        this.sent.push({ method: request.method(), url: request.url(), body: request.postData() ?? '' });
      }
    });
    page.on('pageerror', error => this.errors.push(error.message));
  }

  overlay = () => this.page.getByTestId('call-overlay');
  frame = () => this.overlay().locator('iframe');
  ui = (): FrameLocator => this.page.frameLocator('[data-testid=call-overlay] iframe');
  region = () => this.page.getByTestId('call-region');
  toggle = () => this.page.getByTestId('call-chat-toggle');
  dot = () => this.page.getByTestId('call-chat-unread-dot');
  chat = () => this.page.getByTestId('call-chat-panel');
  composer = () => this.chat().getByRole('textbox', { name: 'Write a message…' });
  leaveDialog = () => this.page.getByRole('alertdialog', { name: 'Leave call?' });
  /** The platform's own chat panel (the call window is a dialog too, but not an expandable one). */
  panel = () => this.page.locator('[role=dialog][data-expanded]');

  row = (text: string): Locator => this.chat().locator('[data-message-id]').filter({ hasText: text }).last();

  async matrix<T>(method: string, path: string): Promise<T> {
    const { status, json } = await this.page.evaluate(
      async ({ url, method, headers }) => {
        const response = await fetch(url, { method, credentials: 'include', headers });
        return { status: response.status, json: await response.json().catch(() => null) };
      },
      { url: `${BASE}/_matrix/client/v3${path}`, method, headers: this.headers }
    );
    if (status !== 200) throw new Error(`${method} ${path}: ${status}`);
    return json as T;
  }

  async send(text: string) {
    await this.composer().fill(text);
    await this.chat().getByRole('button', { name: 'Send', exact: true }).click();
    await expect(this.row(text)).toBeVisible();
  }

  async openChat() {
    if ((await this.toggle().getAttribute('aria-expanded')) === 'false') await this.toggle().click();
    await expect(this.toggle()).toHaveAttribute('aria-expanded', 'true');
    await expect(this.composer()).toBeVisible();
  }

  async closeChat() {
    if ((await this.toggle().getAttribute('aria-expanded')) === 'true') await this.toggle().click();
    await expect(this.toggle()).toHaveAttribute('aria-expanded', 'false');
  }
}

async function signIn(browser: Browser, { email, name }: typeof A): Promise<Person> {
  const context = await browser.newContext({
    baseURL: BASE,
    locale: 'en-US',
    viewport: { width: 1280, height: 800 },
    permissions: ['camera', 'microphone'],
  });
  const page = await context.newPage();
  const person = new Person(page, name);
  await page.goto('/login');
  await page.getByRole('textbox', { name: /E-Mail/i }).fill(email);
  await page.getByLabel(/^Password/).fill(PASSWORD);
  const cookies = page.getByRole('button', { name: /only necessary/i });
  await cookies.click({ timeout: 4_000 }).catch(() => undefined);
  await page.getByRole('button', { name: 'Sign in', exact: true }).click();
  await page.waitForURL(url => !/login|ory|oidc/.test(url.pathname), { timeout: 45_000 });
  await cookies.click({ timeout: 3_000 }).catch(() => undefined);
  await expect.poll(() => Object.keys(person.headers).length, { timeout: 60_000 }).toBeGreaterThan(0);
  person.userId = (await person.matrix<{ user_id: string }>('GET', '/account/whoami')).user_id;
  return person;
}

async function openConversation(person: Person, name: string) {
  const { page } = person;
  if (!(await person.panel().count())) await page.getByRole('button', { name: /Open chat/ }).click();
  const back = person.panel().getByRole('button', { name: 'Back to conversations' });
  if (await back.count()) await back.click();
  await person.panel().getByRole('listitem').filter({ hasText: name }).getByRole('button').first().click();
  await expect(person.panel().getByRole('textbox', { name: 'Write a message…' })).toBeVisible({ timeout: SYNC });
}

/** A group call opens on its device check; a one-to-one call joins at once. */
async function joinFromLobby(person: Person, direct = false) {
  if (!direct) await person.ui().getByTestId('lobby_joinCall').click({ timeout: 45_000 });
  await expect(person.ui().getByTestId('incall_leave')).toBeVisible({ timeout: 45_000 });
}

/** A starts a call in the open conversation and B joins or answers it. */
async function startCall(a: Person, b: Person, direct = false) {
  await a.page.getByTestId('call-start').click();
  await joinFromLobby(a, direct);
  const banner = b.page.getByTestId('call-banner').or(b.page.getByTestId('call-banner-ringing'));
  await banner
    .getByRole('button', { name: /join|answer/i })
    .first()
    .click({ timeout: SYNC });
  await joinFromLobby(b, direct);
  for (const person of [a, b]) await expect(person.ui().getByTestId('videoTile')).toHaveCount(2, { timeout: SYNC });
}

async function leaveCall(person: Person) {
  if (!(await person.overlay().count())) return;
  await person.ui().getByTestId('incall_leave').click({ timeout: 10_000 });
  await expect(person.overlay()).toHaveCount(0, { timeout: SYNC });
}

const roomIdOf = async (person: Person) => {
  const src = (await person.frame().getAttribute('src')) ?? '';
  return new URLSearchParams(src.slice(src.indexOf('?'))).get('roomId') ?? '';
};

const markFrame = (person: Person) =>
  person.frame().evaluate((element, mark) => {
    const frame = element as Marked;
    frame.__mark = mark;
    frame.__loads = 0;
    frame.addEventListener('load', () => {
      frame.__loads = (frame.__loads ?? 0) + 1;
    });
    (frame.contentWindow as unknown as { __mark: string }).__mark = mark;
  }, RUN);

const frameState = (person: Person) =>
  person.frame().evaluate(element => {
    const frame = element as Marked;
    return {
      sameNode: frame.__mark,
      loads: frame.__loads,
      sameDocument: (frame.contentWindow as unknown as { __mark?: string }).__mark,
    };
  });

/** The event ids of a person's call memberships: a call that is joined again writes a new one. */
const membershipOf = async (reader: Person, roomId: string, userId: string) => {
  const state = await reader.matrix<RoomEvent[]>('GET', `/rooms/${encodeURIComponent(roomId)}/state`);
  return state
    .filter(event => event.type.includes('call.member') && event.sender === userId && Object.keys(event.content).length)
    .map(event => event.event_id)
    .sort();
};

const timeline = async (reader: Person, roomId: string) =>
  (await reader.matrix<{ chunk: RoomEvent[] }>('GET', `/rooms/${encodeURIComponent(roomId)}/messages?dir=b&limit=60`)).chunk;

/** The room's unread count for this person, as the server tells a client that syncs afresh. */
const serverUnread = async (person: Person, roomId: string) => {
  const filter = encodeURIComponent(
    JSON.stringify({ room: { rooms: [roomId], timeline: { limit: 1 } }, presence: { limit: 0, types: [] } })
  );
  const sync = await person.matrix<{
    rooms: { join: Record<string, { unread_notifications: { notification_count: number } }> };
  }>('GET', `/sync?timeout=0&set_presence=offline&filter=${filter}`);
  return sync.rooms.join[roomId].unread_notifications.notification_count;
};

const box = async (locator: Locator) => {
  const found = await locator.boundingBox();
  if (!found) throw new Error('no bounding box');
  return found;
};

/** Past its opening animation, and with that known to the page's layers: a key pressed as it mounts can miss it. */
const settled = (surface: Locator) =>
  surface.evaluate(element => Promise.all(element.getAnimations({ subtree: true }).map(a => a.finished.catch(() => null))));

/** Whether what is at the centre and just inside the corners of the surface belongs to it, so nothing covers it. */
async function expectOnTop(surface: Locator, label: string, info: TestInfo) {
  await expect(surface).toBeVisible();
  await settled(surface);
  const hits = await surface.evaluate(element => {
    const { left, top, right, bottom, width, height } = element.getBoundingClientRect();
    const points = [
      [left + width / 2, top + height / 2],
      [left + 6, top + 6],
      [right - 6, bottom - 6],
    ];
    return {
      hits: points.map(([x, y]) => element.contains(document.elementFromPoint(x, y))),
      inWindow: left >= 0 && top >= 0 && right <= window.innerWidth && bottom <= window.innerHeight,
      zIndex: getComputedStyle(element).zIndex,
    };
  });
  expect(hits.hits, `${label} is covered by something else`).toEqual([true, true, true]);
  expect(hits.inWindow, `${label} sticks out of the window`).toBe(true);
  note(info, `${label}: on top at centre and corners, inside the window, z-index ${hits.zIndex}`);
}

const shot = async (person: Person, name: string) => {
  if (EVIDENCE) await person.page.screenshot({ path: `${EVIDENCE}/US1-${name}.png` });
};

const focusIn = (locator: Locator) => locator.evaluate(element => element.contains(document.activeElement));

test.describe('US1 chat beside a call, desktop', () => {
  let a: Person;
  let b: Person;
  let roomId: string;
  const before = `before the call ${RUN}`;

  test.beforeAll(async ({ browser }) => {
    test.setTimeout(240_000);
    [a, b] = await Promise.all([signIn(browser, A), signIn(browser, B)]);
    for (const person of [a, b]) await openConversation(person, GROUP);
    const field = a.panel().getByRole('textbox', { name: 'Write a message…' });
    await field.fill(before);
    await a.panel().getByRole('button', { name: 'Send', exact: true }).click();
    await expect(b.panel().locator('[data-message-id]').filter({ hasText: before })).toBeVisible({ timeout: SYNC });
    await startCall(a, b);
    roomId = await roomIdOf(a);
  });

  test.afterAll(async () => {
    for (const person of [a, b]) {
      if (!person) continue;
      await leaveCall(person).catch(() => undefined);
      await person.page.context().close();
    }
  });

  test('AC1 the call window has a chat button next to close, and the chat is hidden when the call starts', async ({
    browserName: _,
  }, info) => {
    await expect(a.toggle()).toBeVisible();
    await expect(a.toggle()).toHaveAccessibleName('Open chat');
    await expect(a.toggle()).toHaveAttribute('aria-expanded', 'false');
    await expect(a.dot()).toHaveCount(0);
    await expect(a.chat()).toHaveCount(0);
    // The icon of the floating chat button, which the call covers but which is still in the page.
    await expect(a.toggle().locator('svg.lucide-message-circle')).toBeVisible();
    const [toggle, close] = [await box(a.toggle()), await box(a.page.getByTestId('call-overlay-close'))];
    expect(Math.abs(toggle.y - close.y)).toBeLessThan(2);
    const gap = close.x - (toggle.x + toggle.width);
    expect(gap).toBeGreaterThanOrEqual(0);
    expect(gap).toBeLessThan(16);
    note(info, `name "Open chat", aria-expanded=false, no dot, no chat; ${gap}px left of close`);
    await shot(a, '01-call-started-chat-hidden');
  });

  test('AC2 AC3 the chat shows the conversation from before the call in a 360px column; the call narrows in place', async ({
    browserName: _,
  }, info) => {
    await a.closeChat();
    await markFrame(a);
    const wide = await box(a.region());
    await a.openChat();
    await expect(a.toggle()).toHaveAccessibleName('Close chat');
    await expect(a.row(before)).toBeVisible();
    await expect(a.chat().getByRole('button', { name: 'Back to call' })).toBeHidden();

    const [narrow, chat, overlay] = [await box(a.region()), await box(a.chat()), await box(a.overlay())];
    expect(chat.width).toBe(360);
    expect(Math.abs(chat.x + chat.width - (overlay.x + overlay.width))).toBeLessThanOrEqual(1.5);
    expect(narrow.x).toBe(wide.x);
    expect(narrow.y).toBe(wide.y);
    expect(narrow.height).toBe(wide.height);
    expect(Math.abs(wide.width - narrow.width - 360)).toBeLessThanOrEqual(1);
    expect(Math.abs(narrow.x + narrow.width - chat.x)).toBeLessThanOrEqual(1);
    const frame = await box(a.frame());
    expect(Math.abs(frame.width - narrow.width)).toBeLessThanOrEqual(1);
    await expect(a.ui().getByTestId('incall_leave')).toBeVisible();
    expect(await frameState(a)).toEqual({ sameNode: RUN, loads: 0, sameDocument: RUN });
    note(info, `region ${wide.width}px -> ${narrow.width}px, chat ${chat.width}px at x=${chat.x}, window right edge ${overlay.x + overlay.width}`);
    await shot(a, '02-chat-open-beside-call');
  });

  test('AC5 toggling the chat five times never reloads the call, and the other person keeps seeing it', async ({
    browserName: _,
  }, info) => {
    await a.closeChat();
    await markFrame(a);
    await b.page.evaluate(() => {
      const frame = document.querySelector<HTMLIFrameElement>('[data-testid=call-overlay] iframe');
      const inner = frame?.contentDocument;
      const store = window as unknown as { __fewestTiles: number };
      const count = () => inner?.querySelectorAll('[data-testid=videoTile]').length ?? 0;
      store.__fewestTiles = count();
      if (inner) {
        new MutationObserver(() => {
          store.__fewestTiles = Math.min(store.__fewestTiles, count());
        }).observe(inner.body, { childList: true, subtree: true });
      }
    });
    const joined = await membershipOf(b, roomId, a.userId);
    expect(joined.length).toBeGreaterThan(0);
    for (let round = 1; round <= 5; round++) {
      await a.toggle().click();
      await expect(a.toggle()).toHaveAttribute('aria-expanded', 'true');
      await expect(a.composer()).toBeVisible();
      await a.toggle().click();
      await expect(a.toggle()).toHaveAttribute('aria-expanded', 'false');
      await expect(a.chat()).toBeHidden();
    }
    await a.page.waitForTimeout(3_000);
    const state = await frameState(a);
    expect(state).toEqual({ sameNode: RUN, loads: 0, sameDocument: RUN });
    await expect(a.ui().getByTestId('incall_leave')).toBeVisible();
    await expect(b.ui().getByTestId('videoTile')).toHaveCount(2);
    const fewest = await b.page.evaluate(() => (window as unknown as { __fewestTiles: number }).__fewestTiles);
    expect(fewest).toBe(2);
    expect(await membershipOf(b, roomId, a.userId)).toEqual(joined);
    note(info, `after 5 rounds: ${JSON.stringify(state)}; other person never saw fewer than ${fewest} tiles; membership event unchanged`);
    await shot(a, '03-after-five-toggles');
    await shot(b, '04-other-person-after-toggles');
  });

  test('AC8 AC9 a message sent while the chat is hidden shows the dot and stays unread until the chat opens', async ({
    browserName: _,
  }, info) => {
    await a.openChat();
    await a.closeChat();
    await expect(a.dot()).toHaveCount(0);
    await b.openChat();
    a.sent = [];
    const text = `while hidden ${RUN}`;
    await b.send(text);
    await expect(a.dot()).toBeVisible({ timeout: SYNC });
    await expect(a.toggle()).toHaveAccessibleName('Open chat, New messages');
    await expect(a.overlay().locator('output', { hasText: 'New messages' })).toHaveCount(1);
    await a.page.bringToFront();
    await a.page.waitForTimeout(3_000);
    const markers = () => a.sent.filter(request => /read_markers|\/receipt\//.test(request.url));
    expect(markers()).toEqual([]);
    await expect(a.dot()).toBeVisible();
    await shot(a, '05-red-dot-chat-hidden');

    await a.openChat();
    await expect(a.row(text)).toBeVisible();
    await expect(a.dot()).toHaveCount(0);
    await expect.poll(() => markers().length, { timeout: SYNC }).toBeGreaterThan(0);
    await expect(a.overlay().locator('output', { hasText: 'New messages' })).toHaveCount(0, { timeout: SYNC });
    await a.closeChat();
    await expect(a.dot()).toHaveCount(0);
    await expect(a.toggle()).toHaveAccessibleName('Open chat');
    note(info, 'dot and "Open chat, New messages" while hidden, no read marker for 3s; opening sent the marker and cleared the dot');
  });

  test('AC6 send, reply, react, mention and attach in the in-call chat reach the other person', async ({
    browserName: _,
  }, info) => {
    await a.openChat();
    await b.openChat();
    a.sent = [];

    const first = `sent in the call ${RUN}`;
    await a.send(first);
    await expect(b.row(first)).toBeVisible({ timeout: SYNC });

    const question = `question ${RUN}`;
    await b.send(question);
    await expect(a.row(question)).toBeVisible({ timeout: SYNC });
    await a.row(question).hover();
    await a.row(question).getByRole('button', { name: 'Reply', exact: true }).click();
    await expect(a.chat().getByTestId('chat-reply-banner')).toContainText(question);
    const answer = `answer ${RUN}`;
    await a.send(answer);
    await expect(a.chat().getByTestId('chat-reply-banner')).toHaveCount(0);
    await expect(b.row(answer)).toContainText(question, { timeout: SYNC });

    await a.row(question).hover();
    // The quote in the reply holds the question too: `row` is the last match, so react to the message itself.
    const target = a.chat().locator('[data-message-id]').filter({ hasText: question }).first();
    await target.hover();
    await target.getByRole('button', { name: 'Add reaction' }).click();
    const quickBar = a.page.locator('[data-slot=popover-content]');
    const emoji = (await quickBar.getByRole('button').first().innerText()).trim();
    await quickBar.getByRole('button').first().click();
    await expect(target.getByRole('button', { name: new RegExp(emoji) })).toBeVisible({ timeout: SYNC });
    const seenByB = b.chat().locator('[data-message-id]').filter({ hasText: question }).first();
    await expect(seenByB.getByRole('button', { name: new RegExp(emoji) })).toBeVisible({ timeout: SYNC });

    await a.composer().fill('');
    await a.composer().pressSequentially(`@${b.name.split(' ')[0]}`, { delay: 40 });
    const option = a.chat().getByRole('option').filter({ hasText: b.name }).first();
    await expect(option).toBeVisible({ timeout: SYNC });
    await option.click();
    await a.composer().pressSequentially(`look ${RUN}`);
    await a.chat().getByRole('button', { name: 'Send', exact: true }).click();
    await expect(b.row(`look ${RUN}`)).toContainText(b.name, { timeout: SYNC });

    const [chooser] = await Promise.all([
      a.page.waitForEvent('filechooser'),
      a.chat().getByRole('button', { name: 'Attach files' }).click(),
    ]);
    const file = `call-${RUN}.png`;
    await chooser.setFiles({ name: file, mimeType: 'image/png', buffer: PNG });
    const caption = `picture ${RUN}`;
    await a.composer().fill(caption);
    await expect(a.chat().getByRole('button', { name: 'Send', exact: true })).toBeEnabled({ timeout: SYNC });
    await a.chat().getByRole('button', { name: 'Send', exact: true }).click();
    await expect(b.row(caption)).toBeVisible({ timeout: SYNC });
    // The picture is a message of its own, under the text sent with it.
    const picture = b.chat().getByRole('img', { name: new RegExp(file) });
    await expect(picture).toBeVisible({ timeout: SYNC });
    expect(await picture.evaluate(element => (element as HTMLImageElement).naturalWidth)).toBe(64);

    // Every one of them left from the platform's own page.
    const events = await timeline(b, roomId);
    const mine = events.filter(event => event.sender === a.userId);
    const bodyOf = (event: RoomEvent) => String(event.content.body ?? '');
    const sentIds = (kind: string) => a.sent.filter(r => r.method === 'PUT' && r.url.includes(`/send/${kind}/`)).length;
    const reply = mine.find(event => bodyOf(event).includes(answer));
    const parent = events.find(event => event.sender === b.userId && bodyOf(event) === question);
    const relation = reply?.content['m.relates_to'] as { 'm.in_reply_to'?: { event_id: string } } | undefined;
    expect(relation?.['m.in_reply_to']?.event_id).toBe(parent?.event_id);
    const mention = mine.find(event => bodyOf(event).includes(`look ${RUN}`));
    expect((mention?.content['m.mentions'] as { user_ids?: string[] })?.user_ids).toEqual([b.userId]);
    expect(mine.some(event => event.type === 'm.reaction')).toBe(true);
    expect(sentIds('m.room.message')).toBeGreaterThanOrEqual(4);
    expect(sentIds('m.reaction')).toBeGreaterThanOrEqual(1);
    note(info, `send, reply (in_reply_to the question), ${emoji} reaction, m.mentions=[other person], image: all reached the other person; ${sentIds('m.room.message')} messages and ${sentIds('m.reaction')} reaction sent by the platform page`);
    await shot(a, '06-in-call-chat-used');
    await shot(b, '07-other-person-in-call-chat');
  });

  test('AC10 menus, pickers, lists, tooltips and dialogs of the in-call chat are above the call window and usable', async ({
    browserName: _,
  }, info) => {
    await a.openChat();
    await a.composer().fill('');
    await b.openChat();
    const own = `to be deleted ${RUN}`;
    await a.send(own);
    const ownRow = a.row(own);
    await expect(messageMenuButton(ownRow)).toHaveCount(1, { timeout: SYNC });

    // Tooltip: the exact time over the bubble. The line saying who has seen it moves the bubble, so it comes first.
    await expect(ownRow).toContainText(`Seen by ${b.name}`, { timeout: SYNC });
    await a.page.mouse.move(5, 5);
    await ownRow.locator('[data-slot=tooltip-trigger]').first().hover();
    const tooltip = a.page.locator('[data-slot=tooltip-content]');
    await expectOnTop(tooltip, 'time tooltip', info);
    await shot(a, '08-tooltip');

    // The two controls beside the message, then its menu.
    for (const name of ['Message options', 'Add reaction']) {
      const action = ownRow.getByRole('button', { name, exact: true });
      await expect(action).toBeVisible();
      await expect
        .poll(() => action.evaluate(element => Number(getComputedStyle(element).opacity)))
        .toBeGreaterThan(0.9);
      await expectOnTop(action, `message action "${name}"`, info);
    }
    await messageMenuButton(ownRow).click();
    await expectOnTop(a.page.getByRole('menu'), 'message menu', info);
    for (const name of ['Reply', 'Edit', 'Delete'] as const) await expect(messageMenuItem(ownRow, name)).toBeVisible();
    await shot(a, '08b-message-menu');
    await closeMessageMenu(a.page);

    // Reaction bar, then the full grid.
    await ownRow.getByRole('button', { name: 'Add reaction' }).click();
    const popover = a.page.locator('[data-slot=popover-content]');
    await expectOnTop(popover, 'reaction bar', info);
    await shot(a, '09-reaction-bar');
    await popover.getByRole('button', { name: 'More emojis' }).or(popover.locator('button:has(svg.lucide-plus)')).first().click();
    await expect(popover.locator('.epr-emoji-category button').first()).toBeVisible({ timeout: SYNC });
    await expectOnTop(popover, 'reaction emoji grid', info);
    await a.page.keyboard.press('Escape');
    await expect(popover).toHaveCount(0);

    // The composer's picker puts the picked emoji in the draft.
    await a.chat().getByRole('button', { name: 'Add reaction' }).last().click();
    await expect(popover.locator('.epr-emoji-category button').first()).toBeVisible({ timeout: SYNC });
    await expectOnTop(popover, 'composer emoji picker', info);
    await shot(a, '10-composer-emoji-picker');
    await popover.locator('.epr-emoji-category button').first().click();
    await expect(popover).toHaveCount(0);
    await expect(a.composer()).not.toHaveValue('');
    await a.composer().fill('');

    // Mention list.
    await a.composer().pressSequentially('@', { delay: 40 });
    await a.composer().pressSequentially(b.name.split(' ')[0], { delay: 40 });
    const list = a.chat().getByRole('listbox');
    await expect(a.chat().getByRole('option').first()).toBeVisible({ timeout: SYNC });
    await expectOnTop(list, 'mention list', info);
    await shot(a, '11-mention-list');
    await a.chat().getByRole('option').filter({ hasText: b.name }).first().click();
    await expect(a.composer()).toHaveValue(new RegExp(`@${b.name}`));
    await a.composer().fill('');

    // Delete confirmation: Cancel, then Delete.
    await ownRow.hover();
    await pickFromMessageMenu(ownRow, 'Delete');
    const confirm = a.page.getByRole('alertdialog', { name: 'Delete this message?' });
    await expectOnTop(confirm, 'delete confirmation', info);
    await shot(a, '12-delete-confirmation');
    await confirm.getByRole('button', { name: 'Cancel' }).click();
    await expect(confirm).toHaveCount(0);
    await expect(ownRow).toBeVisible();
    await ownRow.hover();
    await pickFromMessageMenu(ownRow, 'Delete');
    await confirm.getByRole('button', { name: 'Delete' }).click();
    await expect(a.chat().getByText('Message deleted').last()).toBeVisible();
    await expect(a.chat().getByText(own)).toHaveCount(0);
    await expect(a.ui().getByTestId('incall_leave')).toBeVisible();
  });

  test('AC11 AC12 Escape closes what is open first, then the chat, then asks to leave; focus follows the chat', async ({
    browserName: _,
  }, info) => {
    await a.closeChat();
    await a.toggle().click();
    await expect(a.toggle()).toHaveAttribute('aria-expanded', 'true');
    await expect.poll(() => focusIn(a.chat())).toBe(true);
    const focused = await a.page.evaluate(() => document.activeElement?.getAttribute('data-testid'));
    await expect(a.composer()).toBeVisible();

    const still = async (what: string) => {
      await expect(a.toggle(), `${what}: the chat stays open`).toHaveAttribute('aria-expanded', 'true');
      await expect(a.leaveDialog(), `${what}: no question to leave`).toHaveCount(0);
      await expect(a.overlay()).toBeVisible();
    };

    const popover = a.page.locator('[data-slot=popover-content]');
    await a.chat().getByRole('button', { name: 'Add reaction' }).last().click();
    await expect(popover).toBeVisible();
    await a.page.keyboard.press('Escape');
    await expect(popover).toHaveCount(0);
    await still('emoji picker');

    await a.composer().click();
    await a.composer().pressSequentially('@');
    await a.composer().pressSequentially(b.name.split(' ')[0], { delay: 40 });
    await expect(a.chat().getByRole('option').first()).toBeVisible({ timeout: SYNC });
    await a.page.keyboard.press('Escape');
    await expect(a.chat().getByRole('option')).toHaveCount(0);
    await still('mention list');
    await a.composer().fill('');

    const parent = a.row(before);
    await parent.scrollIntoViewIfNeeded();
    await parent.hover();
    await pickFromMessageMenu(parent, 'Reply');
    await expect(a.chat().getByTestId('chat-reply-banner')).toBeVisible();
    await a.page.keyboard.press('Escape');
    await expect(a.chat().getByTestId('chat-reply-banner')).toHaveCount(0);
    await still('reply');

    await parent.hover();
    await pickFromMessageMenu(parent, 'Delete');
    const confirm = a.page.getByRole('alertdialog', { name: 'Delete this message?' });
    await expect(confirm.getByRole('button', { name: 'Cancel' })).toBeFocused();
    await settled(confirm);
    await a.page.keyboard.press('Escape');
    await expect(confirm).toHaveCount(0);
    await still('delete confirmation');

    await a.composer().click();
    await a.page.keyboard.press('Escape');
    await expect(a.toggle()).toHaveAttribute('aria-expanded', 'false');
    await expect(a.chat()).toBeHidden();
    await expect(a.leaveDialog()).toHaveCount(0);
    await expect(a.toggle()).toBeFocused();
    await expect(a.ui().getByTestId('incall_leave')).toBeVisible();

    await a.page.keyboard.press('Escape');
    await expect(a.leaveDialog()).toBeVisible();
    await shot(a, '13-escape-asks-to-leave');
    await a.leaveDialog().getByRole('button', { name: 'Stay in call' }).click();
    await expect(a.leaveDialog()).toHaveCount(0);
    await expect(a.ui().getByTestId('incall_leave')).toBeVisible();

    // The button closes the chat too, and keeps the focus.
    await a.openChat();
    await a.toggle().click();
    await expect(a.toggle()).toBeFocused();
    note(info, `opening moved focus to "${focused}"; Escape closed the picker, mention list, reply and delete dialog one at a time, then the chat (focus back on the button), then asked to leave`);
  });

  for (const width of [1000, 896]) {
    test(`AC3 at ${width}px wide the chat is still a column beside the call`, async ({ browserName: _ }, info) => {
      await a.closeChat();
      await markFrame(a);
      await a.page.setViewportSize({ width, height: 800 });
      try {
        await a.openChat();
        const [region, chat] = [await box(a.region()), await box(a.chat())];
        expect(chat.width).toBe(360);
        expect(Math.abs(region.x + region.width - chat.x)).toBeLessThanOrEqual(1);
        expect(await a.region().getAttribute('inert')).toBeNull();
        expect(await frameState(a)).toEqual({ sameNode: RUN, loads: 0, sameDocument: RUN });
        const controls = await a
          .ui()
          .locator('[data-testid^=incall_]')
          .evaluateAll(found =>
            found.map(element => {
              const { left, right, width } = element.getBoundingClientRect();
              const visible = Math.min(right, window.innerWidth) - Math.max(left, 0);
              return `${element.getAttribute('data-testid')} ${Math.round(visible)} of ${Math.round(width)}px visible`;
            })
          );
        note(info, `call region ${region.width}px beside a ${chat.width}px chat; call controls ${JSON.stringify(controls)}`);
        await a.page.waitForTimeout(1_000);
        await shot(a, `14-width-${width}`);
        await expect(a.ui().getByTestId('incall_leave')).toBeInViewport();
      } finally {
        await a.page.setViewportSize({ width: 1280, height: 800 });
      }
    });
  }

  test('AC7 what was sent during the call is in the conversation afterwards, and read', async ({ browserName: _ }, info) => {
    await a.openChat();
    await b.openChat();
    const fromA = `last from A ${RUN}`;
    const fromB = `last from B ${RUN}`;
    await a.send(fromA);
    await b.send(fromB);
    await expect(a.row(fromB)).toBeVisible({ timeout: SYNC });
    await a.page.waitForTimeout(1_500);
    await leaveCall(b);
    await leaveCall(a);
    for (const person of [a, b]) {
      for (const text of [before, fromA, fromB]) {
        await expect(person.panel().locator('[data-message-id]').filter({ hasText: text }).last()).toBeVisible({ timeout: SYNC });
      }
    }
    await shot(a, '15-after-the-call');
    await a.panel().getByRole('button', { name: 'Back to conversations' }).click();
    const listRow = a.panel().getByRole('listitem').filter({ hasText: GROUP });
    await expect(listRow).toBeVisible();
    await expect(listRow.locator('[data-slot=badge]')).toHaveCount(0);
    await expect(listRow.getByText('Call in progress')).toHaveCount(0, { timeout: SYNC });
    note(info, `messages from before and during the call are in both people's panel; no unread badge; list row reads "${(await listRow.innerText()).replace(/\s+/g, ' ')}"`);
    await shot(a, '16-conversation-list-after');
    expect(a.errors, 'uncaught page errors').toEqual([]);
  });

  test('a group call someone else started is no unread message for who joins it', async ({ browserName: _ }, info) => {
    for (const person of [b, a]) await leaveCall(person);
    for (const person of [a, b]) await openConversation(person, GROUP);
    await expect.poll(() => serverUnread(b, roomId), { timeout: SYNC }).toBe(0);
    // In the list, where nothing marks the start of the call read.
    await b.panel().getByRole('button', { name: 'Back to conversations' }).click();
    const listRow = b.panel().getByRole('listitem').filter({ hasText: GROUP });
    const newestStart = async () =>
      (await timeline(b, roomId)).find(event => /rtc\.notification|call\.notify/.test(event.type));
    const earlier = (await newestStart())?.event_id;
    b.sent = [];
    await a.page.getByTestId('call-start').click();
    await joinFromLobby(a);
    await expect(listRow.getByText('Call in progress')).toBeVisible({ timeout: SYNC });
    await expect.poll(async () => (await newestStart())?.event_id, { timeout: SYNC }).not.toBe(earlier);
    const start = await newestStart();
    expect(start?.sender).toBe(a.userId);
    expect(b.sent.filter(request => /read_markers|\/receipt\//.test(request.url))).toEqual([]);
    expect(await serverUnread(b, roomId)).toBe(0);
    await expect(listRow.locator('[data-slot=badge]')).toHaveCount(0);

    await openConversation(b, GROUP);
    await b.page.getByTestId('call-banner').getByRole('button', { name: /join/i }).first().click({ timeout: SYNC });
    await joinFromLobby(b);
    await expect(b.toggle()).toHaveAttribute('aria-expanded', 'false');
    await b.page.waitForTimeout(3_000);
    await expect(b.dot()).toHaveCount(0);
    await a.openChat();
    await a.send(`first message ${RUN}`);
    await expect(b.dot()).toBeVisible({ timeout: SYNC });
    note(info, `the call's start (${start?.type}, ${start?.content.notification_type}) unread by the other person: server count 0, no badge; joined: no dot until the first message`);
  });
});

test.describe('US1 chat beside a one-to-one call, desktop', () => {
  test('AC2 a one-to-one call shows its own conversation, not another one', async ({ browser }, info) => {
    const [a, b] = await Promise.all([signIn(browser, A), signIn(browser, B)]);
    try {
      // The other person's name leads their conversation's row; the groups list other names or their own.
      const direct = (person: Person, other: Person) =>
        person.panel().getByRole('listitem').filter({ has: person.page.getByText(other.name, { exact: true }) }).first();
      for (const [person, other] of [
        [a, b],
        [b, a],
      ] as const) {
        await person.page.getByRole('button', { name: /Open chat/ }).click();
        await direct(person, other).getByRole('button').first().click();
        await expect(person.panel().getByTestId('call-start')).toBeVisible({ timeout: SYNC });
      }
      const before = `direct before ${RUN}`;
      await a.panel().getByRole('textbox', { name: 'Write a message…' }).fill(before);
      await a.panel().getByRole('button', { name: 'Send', exact: true }).click();
      await expect(b.panel().locator('[data-message-id]').filter({ hasText: before })).toBeVisible({ timeout: SYNC });
      await startCall(a, b, true);
      await markFrame(a);
      await expect(a.toggle()).toHaveAttribute('aria-expanded', 'false');
      await expect(a.chat()).toHaveCount(0);
      await a.openChat();
      await b.openChat();
      await expect(a.row(before)).toBeVisible();
      await expect(a.chat().getByText('sent in the call')).toHaveCount(0);
      expect((await box(a.chat())).width).toBe(360);
      const during = `direct during ${RUN}`;
      await a.send(during);
      await expect(b.row(during)).toBeVisible({ timeout: SYNC });
      expect(await frameState(a)).toEqual({ sameNode: RUN, loads: 0, sameDocument: RUN });
      await shot(a, '17-one-to-one-call');
      await a.closeChat();
      await a.page.keyboard.press('Escape');
      await expect(a.leaveDialog()).toContainText('it ends for the other person too');
      await a.leaveDialog().getByRole('button', { name: 'Leave call' }).click();
      await expect(a.overlay()).toHaveCount(0, { timeout: SYNC });
      await expect(a.panel().locator('[data-message-id]').filter({ hasText: during })).toBeVisible({ timeout: SYNC });
      // As the question said: it ended for the other person too.
      await expect(b.overlay()).toHaveCount(0, { timeout: SYNC });
      await expect(b.panel().locator('[data-message-id]').filter({ hasText: during })).toBeVisible({ timeout: SYNC });
      note(info, 'the one-to-one conversation with its earlier message, 360px, sent message reached the other person and is there after the call');
      await shot(a, '18-one-to-one-after');
    } finally {
      await leaveCall(b).catch(() => undefined);
      for (const person of [a, b]) await person.page.context().close();
    }
  });
});

/** A 64x64 blue square. */
const PNG = Buffer.from(
  'iVBORw0KGgoAAAANSUhEUgAAAEAAAABACAIAAAAlC+aJAAAAeklEQVR4nO3PUQkAIBTAwBfFaEY2kiH8OITBAtxm7fN1wwUNaEEDWtCAFjSgBQ1oQQNa0IAWNKAFDWhBA1rQgBY0oAUNaEEDWtCAFjSgBQ1oQQNa0IAWNKAFDWhBA1rQgBY0oAUNaEEDWtCAFjSgBQ1oQQNa0IAWPHYB4K4BPMo0qUIAAAAASUVORK5CYII=',
  'base64'
);
