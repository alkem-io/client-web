import { writeFileSync } from 'node:fs';
import { type Browser, expect, type Locator, type Page, test } from '@playwright/test';
import { FAKE_MEDIA_ARGS, GroupCallPage, SYNC_TIMEOUT } from '../fixtures/groupCall';

/**
 * @forge-acceptance
 * The chat beside a call: unread and read state (AC8, AC9, AC15 and the one-to-one case of AC2).
 *
 * Two people in a real one-to-one call. A starts it from the open conversation, so that conversation stays
 * selected in the chat panel under the call window with the tab focused. The tests run in order and share the
 * two sessions and the call. "Not marked read" is checked three ways: no read marker leaves A's browser, the
 * server's m.fully_read for A does not reach the message, and B sees no "Seen" under it.
 *
 * Headless by default (root playwright.config.ts); never run headed. Needs a live stack with calls and two
 * beta testers who have a one-to-one conversation that nothing else uses at the same time:
 *   ALKEMIO_BASE_URL, AUTH_TEST_HARNESS_PASSWORD,
 *   E2E_CALL_CHAT_EMAIL_A + E2E_CALL_CHAT_NAME_A, E2E_CALL_CHAT_EMAIL_B + E2E_CALL_CHAT_NAME_B (names as shown),
 *   optional E2E_CALL_CHAT_EVIDENCE_DIR (screenshots and a JSON observation log).
 */
const BASE = process.env.ALKEMIO_BASE_URL || 'http://localhost:3000';
const PASSWORD = process.env.AUTH_TEST_HARNESS_PASSWORD ?? '';
const A = { email: process.env.E2E_CALL_CHAT_EMAIL_A ?? '', name: process.env.E2E_CALL_CHAT_NAME_A ?? '' };
const B = { email: process.env.E2E_CALL_CHAT_EMAIL_B ?? '', name: process.env.E2E_CALL_CHAT_NAME_B ?? '' };
const EVIDENCE = process.env.E2E_CALL_CHAT_EVIDENCE_DIR;
const RUN = Date.now().toString(36).slice(-5);
/** The chat cue plays at most once in this time (soundPlayer.ts). */
const SOUND_DEBOUNCE_MS = 5_000;
/** How long an unwanted read marker gets to show up; a wanted one takes well under a second. */
const SETTLE_MS = 4_000;

test.use({ launchOptions: { args: FAKE_MEDIA_ARGS } });
test.describe.configure({ mode: 'serial', timeout: 180_000 });

type Session = {
  page: Page;
  call: GroupCallPage;
  headers: Record<string, string>;
  userId: string;
  /** Event ids this browser wrote a read marker for. */
  markers: string[];
};

let a: Session;
let b: Session;
let matrixRoomId = '';
let lastSoundWindow = 0;

const observations: { id: string; seen: unknown }[] = [];
const observe = (id: string, seen: unknown) => {
  observations.push({ id, seen });
  if (EVIDENCE) writeFileSync(`${EVIDENCE}/US2-walk-log.json`, JSON.stringify({ run: RUN, observations }, null, 1));
};
const shot = async (session: Session, name: string) => {
  if (EVIDENCE) await session.page.screenshot({ path: `${EVIDENCE}/US2-${name}.png` });
};
const say = (text: string) => `${text} ${RUN}`;

async function signIn(browser: Browser, email: string): Promise<Session> {
  const context = await browser.newContext({
    locale: 'en-US',
    viewport: { width: 1400, height: 900 },
    permissions: ['camera', 'microphone'],
  });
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
  const session: Session = { page, call: new GroupCallPage(page), headers: {}, userId: '', markers: [] };
  page.on('request', request => {
    if (!request.url().includes('/_matrix/')) return;
    const client = request.headers()['x-alkemio-client'];
    if (client) session.headers = { 'X-Alkemio-Client': client };
    if (request.method() === 'POST' && request.url().includes('/read_markers')) {
      session.markers.push(request.postDataJSON()['m.fully_read']);
    }
  });
  await page.goto(`${BASE}/login`);
  await page.getByRole('textbox', { name: /E-Mail/i }).fill(email);
  await page.getByLabel(/^Password/).fill(PASSWORD);
  const dismissCookies = () =>
    page
      .getByRole('button', { name: /only necessary/i })
      .click({ timeout: 4_000 })
      .catch(() => {});
  await dismissCookies();
  await page.getByRole('button', { name: 'Sign in', exact: true }).click();
  await page.waitForURL(url => !/login|ory|oidc/.test(url.pathname), { timeout: 45_000 });
  await dismissCookies();
  await expect.poll(() => Object.keys(session.headers).length, { timeout: 60_000 }).toBe(1);
  session.userId = (await matrix(session, '/account/whoami')).user_id;
  return session;
}

const matrix = (session: Session, path: string) =>
  session.page.evaluate(
    async ({ url, headers }) => (await fetch(url, { credentials: 'include', headers })).json(),
    { url: `${BASE}/_matrix/client/v3${path}`, headers: session.headers }
  );

/** The newest message A has read, as the server holds it. */
const fullyRead = async (session: Session): Promise<string> =>
  (
    await matrix(
      session,
      `/user/${encodeURIComponent(session.userId)}/rooms/${encodeURIComponent(matrixRoomId)}/account_data/m.fully_read`
    )
  ).event_id;

/** The room's unread count for this person, as the server tells a client that syncs afresh. */
const serverUnread = async (session: Session): Promise<number> => {
  const filter = encodeURIComponent(
    JSON.stringify({ room: { rooms: [matrixRoomId], timeline: { limit: 1 } }, presence: { limit: 0, types: [] } })
  );
  const sync = await matrix(session, `/sync?timeout=0&set_presence=offline&filter=${filter}`);
  return sync.rooms?.join?.[matrixRoomId]?.unread_notifications?.notification_count ?? 0;
};

const chatSounds = (session: Session) =>
  session.page.evaluate(
    () => (window as unknown as { __plays: string[] }).__plays.filter(src => /\/chat\.(mp3|wav)$/.test(src)).length
  );
/** Lets the cue's own debounce run out, so silence means "no sound was asked for". */
const soundReady = async () => {
  await a.page.waitForTimeout(Math.max(0, lastSoundWindow + SOUND_DEBOUNCE_MS + 500 - Date.now()));
  return chatSounds(a);
};

const inCallChat = (s: Session) => s.page.getByTestId('call-chat-panel');
const toggle = (s: Session) => s.page.getByTestId('call-chat-toggle');
const dot = (s: Session) => s.page.getByTestId('call-chat-unread-dot');
/** The chat panel of the platform; a call window has `Close chat` too, so it is left out. */
const panel = (s: Session) =>
  s.page
    .locator('[role=dialog]:not([data-testid=call-overlay])')
    .filter({ has: s.page.locator('button[aria-label="Close chat"]') })
    .last();
const message = (root: Locator, text: string) =>
  root
    .locator('[data-message-id]')
    .filter({ hasText: text })
    .last();
const seenUnder = (root: Locator, text: string) => message(root, text).getByText('Seen', { exact: true });

async function send(root: Locator, text: string) {
  await root.getByRole('textbox', { name: 'Write a message…' }).fill(text);
  await root.getByRole('button', { name: 'Send', exact: true }).click();
  await expect(message(root, text)).toBeVisible();
  lastSoundWindow = Date.now();
}

/** The event id a message has once the server has accepted it. */
async function eventId(root: Locator, text: string): Promise<string> {
  await expect.poll(() => message(root, text).getAttribute('data-message-id')).toMatch(/^\$/);
  return (await message(root, text).getAttribute('data-message-id')) ?? '';
}

async function openConversation(session: Session, name: string) {
  if (!(await panel(session).count())) await session.page.getByRole('button', { name: 'Open chat' }).click();
  const back = panel(session).getByRole('button', { name: 'Back to conversations' });
  if (await back.count()) await back.click();
  await row(session, name).getByRole('button').first().click();
  await expect(panel(session).getByRole('textbox', { name: 'Write a message…' })).toBeVisible();
}
const row = (session: Session, name: string) =>
  panel(session)
    .getByRole('listitem')
    .filter({ has: session.page.getByText(name, { exact: true }) })
    .first();

/** Marks the call's iframe, so a moved, re-mounted or reloaded one is told apart from the one the call began in. */
const markFrame = (s: Session) =>
  s.call.frameElement.evaluate((frame: HTMLIFrameElement & { __mark?: string; __loads?: number }) => {
    frame.__mark = 'first';
    frame.__loads = 0;
    frame.addEventListener('load', () => {
      frame.__loads = (frame.__loads ?? 0) + 1;
    });
    (frame.contentWindow as unknown as { __mark: string }).__mark = 'first';
  });
async function expectCallUntouched() {
  for (const s of [a, b]) {
    expect(
      await s.call.frameElement.evaluate((frame: HTMLIFrameElement & { __mark?: string; __loads?: number }) => ({
        node: frame.__mark,
        loads: frame.__loads,
        document: (frame.contentWindow as unknown as { __mark?: string }).__mark,
      }))
    ).toEqual({ node: 'first', loads: 0, document: 'first' });
    await expect(s.call.callUi.getByTestId('incall_leave')).toHaveCount(1);
  }
  // Each is still in the call for the other. At phone width the call UI draws only the other person, so B's view tells.
  await expect(b.call.callUi.getByTestId('videoTile')).toHaveCount(2);
}

const focusState = (s: Session) =>
  s.page.evaluate(() => ({
    hasFocus: document.hasFocus(),
    visible: document.visibilityState,
    active: `${document.activeElement?.tagName}[${document.activeElement?.getAttribute('data-testid') ?? document.activeElement?.getAttribute('aria-label') ?? ''}]`,
  }));

async function expectUnread(text: string, id: string) {
  await expect(dot(a)).toBeVisible({ timeout: SYNC_TIMEOUT });
  await a.page.waitForTimeout(SETTLE_MS);
  const state = {
    dot: await dot(a).isVisible(),
    buttonName: await toggle(a).getAttribute('aria-label'),
    expanded: await toggle(a).getAttribute('aria-expanded'),
    markerWritten: a.markers.includes(id),
    fullyReadIsMessage: (await fullyRead(a)) === id,
    serverUnread: await serverUnread(a),
    seenForB: await seenUnder(inCallChat(b), text).count(),
    focus: await focusState(a),
  };
  observe(`unread: ${text}`, state);
  expect(state).toMatchObject({
    dot: true,
    buttonName: 'Open chat, New messages',
    expanded: 'false',
    markerWritten: false,
    fullyReadIsMessage: false,
    seenForB: 0,
    focus: { hasFocus: true, visible: 'visible' },
  });
  expect(state.serverUnread).toBeGreaterThan(0);
}

async function expectRead(text: string, id: string) {
  await expect(seenUnder(inCallChat(b), text)).toBeVisible({ timeout: SYNC_TIMEOUT });
  await expect(dot(a)).toHaveCount(0);
  await expect.poll(() => fullyRead(a)).toBe(id);
  await expect.poll(() => serverUnread(a)).toBe(0);
  observe(`read: ${text}`, {
    buttonName: await toggle(a).getAttribute('aria-label'),
    expanded: await toggle(a).getAttribute('aria-expanded'),
    markerWritten: a.markers.includes(id),
    focus: await focusState(a),
  });
}

const sendFromB = async (text: string) => {
  await send(inCallChat(b), text);
  return eventId(inCallChat(b), text);
};
const hideChat = async (s: Session) => {
  await toggle(s).click();
  await expect(toggle(s)).toHaveAttribute('aria-expanded', 'false');
  await expect(inCallChat(s)).toBeHidden();
};
const showChat = async (s: Session) => {
  await toggle(s).click();
  await expect(toggle(s)).toHaveAttribute('aria-expanded', 'true');
  await expect(inCallChat(s)).toBeVisible();
};

test.describe('chat beside a one-to-one call: unread and read state', () => {
  test.skip(!A.email || !B.email || !PASSWORD, 'the E2E_CALL_CHAT_* accounts and the password are not set');

  test.beforeAll(async ({ browser }) => {
    [a, b] = [await signIn(browser, A.email), await signIn(browser, B.email)];
  });
  test.afterAll(async () => {
    for (const s of [a, b]) await s?.page.context().close();
  });

  test('the call starts from the open conversation with its chat hidden', async () => {
    await openConversation(b, A.name);
    await openConversation(a, B.name);
    const before = say('before the call');
    await send(panel(b), before);
    await expect(seenUnder(panel(b), before)).toBeVisible({ timeout: SYNC_TIMEOUT });

    await a.page.getByTestId('call-start').click();
    await expect(a.call.overlay).toBeVisible();
    matrixRoomId =
      new URLSearchParams((await a.call.frameElement.getAttribute('src'))?.split('#?')[1]).get('roomId') ?? '';
    await expect(a.call.callUi.getByTestId('incall_leave')).toBeVisible({ timeout: 30_000 });
    await b.page.getByTestId('call-banner-ringing').getByRole('button', { name: 'Answer' }).click();
    for (const s of [a, b]) await expect(s.call.callUi.getByTestId('videoTile')).toHaveCount(2, { timeout: 45_000 });
    for (const s of [a, b]) await markFrame(s);

    for (const s of [a, b]) {
      await expect(toggle(s)).toHaveAttribute('aria-expanded', 'false');
      await expect(inCallChat(s)).toHaveCount(0);
    }
    await expect(toggle(a)).toHaveAttribute('aria-label', 'Open chat');
    await expect(dot(a)).toHaveCount(0);
    observe('call started', { intent: (await a.call.frameElement.getAttribute('src'))?.match(/intent=(\w+)/)?.[1] });
    await shot(a, '01-call-started-chat-hidden-A');
  });

  // The ring that starts the call counts as unread on the server for the person it rings; it is no message.
  test('answering the call does not by itself show new messages', async () => {
    await b.page.waitForTimeout(SETTLE_MS);
    const state = {
      buttonName: await toggle(b).getAttribute('aria-label'),
      dot: await dot(b).count(),
      serverUnread: await serverUnread(b),
    };
    observe('person who answered, no message sent since the call began', state);
    await shot(b, '01b-answered-false-dot-B');
    expect(state).toMatchObject({ buttonName: 'Open chat', dot: 0 });
  });

  test('a message that arrives while the chat is hidden shows the dot and is not marked read', async () => {
    await showChat(b);
    // From before the call, in a one-to-one call.
    await expect(message(inCallChat(b), say('before the call'))).toBeVisible();
    const sounds = await soundReady();

    const text = say('hidden one');
    const id = await sendFromB(text);
    // The covered panel still has this very conversation selected and shows the message: the case that used to read it.
    await expect(message(panel(a), text)).toHaveCount(1, { timeout: SYNC_TIMEOUT });
    await expectUnread(text, id);
    await expect(a.call.overlay.locator('output', { hasText: 'New messages' })).toHaveCount(1);
    expect(await chatSounds(a)).toBe(sounds + 1);
    await shot(a, '02-hidden-dot-A');
    await shot(b, '02-hidden-not-seen-B');
    await expectCallUntouched();
  });

  test('opening the in-call chat marks the conversation read and clears the dot', async () => {
    const text = say('hidden one');
    await showChat(a);
    await expect(toggle(a)).toHaveAttribute('aria-label', 'Close chat');
    await expect(message(inCallChat(a), say('before the call'))).toBeVisible();
    await expect(message(inCallChat(a), text)).toBeVisible();
    await expectRead(text, await eventId(inCallChat(a), text));
    await expect(a.call.overlay.locator('output', { hasText: 'New messages' })).toHaveCount(0);
    expect((await inCallChat(a).boundingBox())?.width).toBe(360);
    await shot(a, '03-open-read-A');
    await shot(b, '03-open-seen-B');

    // One that arrives while it shows is read at once: no dot and no sound.
    const sounds = await soundReady();
    const live = say('while showing');
    const id = await sendFromB(live);
    await expect(message(inCallChat(a), live)).toBeVisible({ timeout: SYNC_TIMEOUT });
    await expectRead(live, id);
    expect(await chatSounds(a)).toBe(sounds);
    await expectCallUntouched();
  });

  test('hiding the chat again brings the dot back for the next message', async () => {
    await hideChat(a);
    await expect(dot(a)).toHaveCount(0);
    const text = say('hidden two');
    const id = await sendFromB(text);
    // The in-call chat stays mounted while hidden and has the message, unread.
    await expect(message(inCallChat(a), text)).toHaveCount(1, { timeout: SYNC_TIMEOUT });
    await expectUnread(text, id);
    await shot(a, '04-hidden-again-dot-A');
    await shot(b, '04-hidden-again-not-seen-B');
    await showChat(a);
    await expectRead(text, id);
    await hideChat(a);
    await expectCallUntouched();
  });

  test('focus inside the call does not keep messages in the showing chat unread', async () => {
    const intoCall = async () => {
      await a.call.callUi.getByTestId('videoTile').first().click();
      await expect.poll(async () => (await focusState(a)).active).toMatch(/^IFRAME/);
    };
    // In the call when the message arrives, then the chat is opened.
    await intoCall();
    const first = say('focus in call, hidden');
    const firstId = await sendFromB(first);
    await expectUnread(first, firstId);
    await showChat(a);
    observe('focus right after opening', await focusState(a));
    await expectRead(first, firstId);

    // Back in the call with the chat still showing: what arrives is on screen, so it is read.
    await intoCall();
    const second = say('focus in call, showing');
    const secondId = await sendFromB(second);
    await expect(message(inCallChat(a), second)).toBeVisible({ timeout: SYNC_TIMEOUT });
    await expectRead(second, secondId);
    expect((await focusState(a)).active).toMatch(/^IFRAME/);
    await shot(a, '05-focus-in-call-A');
    await shot(b, '05-focus-in-call-seen-B');
    await hideChat(a);
    await expectCallUntouched();
  });

  test('a staged file, a chosen reply and a draft survive hiding the chat', async () => {
    await showChat(a);
    const chat = inCallChat(a);
    const replied = message(chat, say('hidden two'));
    await replied.hover();
    await replied.getByRole('button', { name: 'Reply', exact: true }).click();
    const banner = chat.getByTestId('chat-reply-banner');
    await expect(banner).toContainText(say('hidden two'));
    const draft = say('unsent draft');
    await chat.getByRole('textbox', { name: 'Write a message…' }).fill(draft);

    await hideChat(a);
    await showChat(a);
    await expect(banner).toContainText(say('hidden two'));
    await expect(chat.getByRole('textbox', { name: 'Write a message…' })).toHaveValue(draft);
    await shot(a, '06a-reply-kept-A');

    // A file send carries no reply, so the banner waits, in the panel as in the call, until the file is taken out.
    await chat.locator('input[type=file]').setInputFiles('e2e/fixtures/assets/attachment-smoke.png');
    const staged = chat.getByRole('list', { name: 'Files to send' });
    await expect(staged).toContainText('attachment-smoke.png');
    observe('reply banner while a file is staged', await banner.count());
    await hideChat(a);
    await showChat(a);
    await expect(staged).toContainText('attachment-smoke.png');
    await expect(chat.getByRole('textbox', { name: 'Write a message…' })).toHaveValue(draft);
    await shot(a, '06b-file-kept-A');
    await staged.getByRole('button', { name: 'Remove attachment-smoke.png' }).click();
    await expect(staged).toHaveCount(0);
    await expect(banner).toContainText(say('hidden two'));
    await shot(a, '06c-reply-back-A');

    await chat.getByRole('button', { name: 'Cancel reply' }).click();
    await chat.getByRole('textbox', { name: 'Write a message…' }).fill('');
    await hideChat(a);
    await expectCallUntouched();
  });

  // The messages wrap differently at the new width, which moves the thread without the reader scrolling.
  test('narrowing the window keeps the showing chat at the latest message', async () => {
    await showChat(a);
    const wrapping = 'a message long enough to take several lines in the narrow column and fewer lines in a wider one';
    for (let index = 0; index < 10; index++) await send(inCallChat(b), say(`${wrapping} ${index}`));
    await expect(seenUnder(inCallChat(b), say(`${wrapping} 9`))).toBeVisible({ timeout: SYNC_TIMEOUT });
    const jump = inCallChat(a).getByRole('button', { name: 'Jump to latest messages' });
    await expect(jump).toHaveCount(0);
    try {
      await a.page.setViewportSize({ width: 390, height: 844 });
      await a.page.waitForTimeout(1_000);
      const text = say('after narrowing');
      const id = await sendFromB(text);
      await a.page.waitForTimeout(SETTLE_MS);
      const state = {
        jumpToLatestShown: await jump.count(),
        seenForB: await seenUnder(inCallChat(b), text).count(),
        markerWritten: a.markers.includes(id),
        serverUnread: await serverUnread(a),
        dot: await dot(a).count(),
        focus: await focusState(a),
      };
      observe('chat showing, window narrowed until the chat covers the call', state);
      await shot(a, '09-narrowed-window-A');
      await shot(b, '09-narrowed-window-seen-B');
      expect(state).toMatchObject({ jumpToLatestShown: 0, seenForB: 1, markerWritten: true });
    } finally {
      await a.page.setViewportSize({ width: 1400, height: 900 });
      if (await jump.count()) await jump.click();
      await hideChat(a);
      await expect(dot(a)).toHaveCount(0);
    }
  });

  test('after the call the chat panel reads and sounds as before', async () => {
    // Left unread in the call, chat hidden: with the call gone the open conversation is in view and is read.
    const left = say('left unread');
    const leftId = await sendFromB(left);
    await expectUnread(left, leftId);
    await a.call.hangUpInCallUi();
    for (const s of [a, b]) await expect(s.call.overlay).toBeHidden({ timeout: SYNC_TIMEOUT });
    await expect(seenUnder(panel(b), left)).toBeVisible({ timeout: SYNC_TIMEOUT });
    expect(await fullyRead(a)).toBe(leftId);
    // Everything said during the call is in the conversation.
    for (const text of ['hidden one', 'while showing', 'hidden two', 'focus in call, showing']) {
      await expect(message(panel(a), say(text))).toHaveCount(1);
    }

    // Hanging up inside the call removes the frame that had focus, and Chromium then reports the page as unfocused
    // until the user is back in it (with or without the in-call chat). The sound rule reads that, so go back in first.
    observe('focus after hanging up in the call', await focusState(a));
    await panel(a).getByRole('textbox', { name: 'Write a message…' }).click();
    // Open and focused: read at once, no sound.
    let sounds = await soundReady();
    const open = say('after, open');
    await send(panel(b), open);
    await expect(seenUnder(panel(b), open)).toBeVisible({ timeout: SYNC_TIMEOUT });
    expect(await chatSounds(a)).toBe(sounds);
    await shot(a, '08a-after-open-A');
    await shot(b, '08a-after-seen-B');

    // On the conversation list: counted, not read, and it sounds.
    await panel(a).getByRole('button', { name: 'Back to conversations' }).click();
    const badge = row(a, B.name).locator('[data-slot=badge]');
    await expect(row(a, B.name)).toBeVisible();
    await expect(badge).toHaveCount(0);
    sounds = await soundReady();
    const listed = say('after, on the list');
    await send(panel(b), listed);
    await expect(badge).toHaveText('1', { timeout: SYNC_TIMEOUT });
    await a.page.waitForTimeout(SETTLE_MS);
    await expect(seenUnder(panel(b), listed)).toHaveCount(0);
    expect(await chatSounds(a)).toBe(sounds + 1);
    observe('after the call, on the list', { badge: await badge.innerText(), sounds: (await chatSounds(a)) - sounds });
    await shot(a, '08b-after-list-badge-A');

    await row(a, B.name).getByRole('button').first().click();
    await expect(seenUnder(panel(b), listed)).toBeVisible({ timeout: SYNC_TIMEOUT });
    await panel(a).getByRole('button', { name: 'Back to conversations' }).click();
    await expect(badge).toHaveCount(0);
  });

  test('on a phone-sized window the next call hides its chat again, reads while it covers the call, and not after', async () => {
    await openConversation(a, B.name);
    await a.page.setViewportSize({ width: 390, height: 844 });
    await a.page.getByTestId('call-start').click();
    await expect(a.call.callUi.getByTestId('incall_leave')).toBeVisible({ timeout: 30_000 });
    await b.page.getByTestId('call-banner-ringing').getByRole('button', { name: 'Answer' }).click();
    await expect(b.call.callUi.getByTestId('videoTile')).toHaveCount(2, { timeout: 45_000 });
    for (const s of [a, b]) await markFrame(s);
    // Shown and used in the call before; hidden in this one.
    await expect(toggle(a)).toHaveAttribute('aria-expanded', 'false');
    await expect(inCallChat(a)).toHaveCount(0);

    await showChat(b);
    await showChat(a);
    const back = inCallChat(a).getByRole('button', { name: /Back to call/ });
    await expect(back).toHaveText(/Back to call\s*\d+:\d{2}/);
    observe('phone bar', await back.innerText());
    const shown = say('phone showing');
    await expectRead(shown, await sendFromB(shown));
    await shot(a, '07a-phone-chat-A');
    await back.click();
    await expect(inCallChat(a)).toBeHidden();
    const hidden = say('phone hidden');
    const id = await sendFromB(hidden);
    await expectUnread(hidden, id);
    await shot(a, '07b-phone-dot-A');
    await expectCallUntouched();
    // The other person ends the call this time, which ends it here too.
    await b.call.hangUpInCallUi();
    await expect(a.call.overlay).toBeHidden({ timeout: SYNC_TIMEOUT });
    await expect(seenUnder(panel(b), hidden)).toBeVisible({ timeout: SYNC_TIMEOUT });
  });
});
