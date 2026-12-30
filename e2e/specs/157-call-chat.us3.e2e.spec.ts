import { readFileSync, writeFileSync } from 'node:fs';
import { dirname, resolve } from 'node:path';
import { fileURLToPath } from 'node:url';
import { type Browser, devices, expect, type FrameLocator, type Page, type TestInfo, test } from '@playwright/test';
import { FAKE_MEDIA_ARGS } from '../fixtures/groupCall';

/**
 * @forge-acceptance
 * The conversation's chat over a call on a phone (390x844), in every platform language, and at the width where the
 * layout changes. A is on the phone, B on a desktop window in the same call.
 *
 * Not covered, because a headless browser has neither: a real on-screen keyboard (a smaller visual viewport stands in
 * for it) and whether the call's audio goes on on iOS while the chat covers it.
 *
 * Headless by default (root playwright.config.ts); never run headed. Needs a live stack configured for calls and two
 * Feature Beta Testers who share a group conversation and a one-to-one conversation no other walk uses. The language
 * walk changes A's account language and puts it back to English:
 *   ALKEMIO_BASE_URL, AUTH_TEST_HARNESS_PASSWORD,
 *   E2E_CALL_CHAT_EMAIL_A + E2E_CALL_CHAT_NAME_A, E2E_CALL_CHAT_EMAIL_B + E2E_CALL_CHAT_NAME_B (names as shown),
 *   E2E_CALL_CHAT_GROUP (the group conversation's name),
 *   optional E2E_CALL_CHAT_EVIDENCE_DIR (screenshots and a JSON log of what was observed).
 */
const BASE = process.env.ALKEMIO_BASE_URL || 'http://localhost:3000';
const PASSWORD = process.env.AUTH_TEST_HARNESS_PASSWORD ?? '';
const A = { email: process.env.E2E_CALL_CHAT_EMAIL_A ?? '', name: process.env.E2E_CALL_CHAT_NAME_A ?? '' };
const B = { email: process.env.E2E_CALL_CHAT_EMAIL_B ?? '', name: process.env.E2E_CALL_CHAT_NAME_B ?? '' };
const GROUP = process.env.E2E_CALL_CHAT_GROUP ?? '';
const EVIDENCE = process.env.E2E_CALL_CHAT_EVIDENCE_DIR;
const RUN = Date.now().toString(36).slice(-5);
const SYNC = 20_000;
const PHONE = { width: 390, height: 844 };

const here = dirname(fileURLToPath(import.meta.url));
const translations = (namespace: string, lng: string) =>
  JSON.parse(readFileSync(resolve(here, `../../src/crd/i18n/${namespace}/${namespace}.${lng}.json`), 'utf8'));
const chatStrings = (lng: string) => translations('chat', lng);
const en = chatStrings('en');

test.use({ launchOptions: { args: FAKE_MEDIA_ARGS } });
test.describe.configure({ mode: 'serial' });
test.setTimeout(240_000);
test.skip(!GROUP || !A.email || !A.name || !B.email || !B.name, 'the E2E_CALL_CHAT_* accounts and group are not set');

type Marked = HTMLIFrameElement & { __mark?: string; __loads?: number };

const observed: string[] = [];
/** One log per walk, so that a walk that is run again does not wipe what the others saw. */
const note = (info: TestInfo, line: string) => {
  observed.push(line);
  const name = info.title.split(/[:,]/)[0].replace(/\W+/g, '-').slice(0, 40);
  if (EVIDENCE) writeFileSync(`${EVIDENCE}/US3-observed-${info.line}-${name}.json`, JSON.stringify(observed, null, 1));
};
test.beforeEach(() => {
  observed.length = 0;
});
const shot = async (person: Person, name: string) => {
  if (EVIDENCE) await person.page.screenshot({ path: `${EVIDENCE}/US3-${name}.png` });
};

class Person {
  constructor(readonly page: Page) {}

  overlay = () => this.page.getByTestId('call-overlay');
  frame = () => this.overlay().locator('iframe');
  ui = (): FrameLocator => this.page.frameLocator('[data-testid=call-overlay] iframe');
  region = () => this.page.getByTestId('call-region');
  toggle = () => this.page.getByTestId('call-chat-toggle');
  dot = () => this.page.getByTestId('call-chat-unread-dot');
  chat = () => this.page.getByTestId('call-chat-panel');
  /** The bar is the chat's first control; on a wide window it is there but not shown. */
  bar = () => this.chat().locator(':scope > button');
  composer = () => this.chat().getByRole('textbox').last();
  tiles = () => this.ui().getByTestId('videoTile');
  /** The platform's own chat panel (the call window is a dialog too, but not an expandable one). */
  panel = () => this.page.locator('[role=dialog][data-expanded]');
  message = (text: string) => this.chat().locator('[data-message-id]').filter({ hasText: text }).last();

  async send(text: string) {
    if ((await this.toggle().getAttribute('aria-expanded')) === 'false') await this.toggle().click();
    await this.composer().fill(text);
    await this.composer().press('Enter');
    await expect(this.message(text)).toBeVisible();
  }
}

async function signIn(
  browser: Browser,
  { email }: typeof A,
  options: Parameters<Browser['newContext']>[0]
): Promise<Person> {
  const context = await browser.newContext({
    baseURL: BASE,
    locale: 'en-US',
    permissions: ['camera', 'microphone'],
    ...options,
  });
  context.setDefaultTimeout(45_000);
  const page = await context.newPage();
  await page.goto('/login');
  const cookies = page.getByRole('button', { name: /only necessary/i });
  await cookies.click({ timeout: 4_000 }).catch(() => undefined);
  const submit = page.getByRole('button', { name: 'Sign in', exact: true });
  // Typing that lands before the form is hydrated is lost.
  await expect(async () => {
    await page.getByRole('textbox', { name: /E-Mail/i }).fill('');
    await page.getByRole('textbox', { name: /E-Mail/i }).fill(email);
    await page.getByLabel(/^Password/).fill('');
    await page.getByLabel(/^Password/).fill(PASSWORD);
    await expect(submit).toBeEnabled({ timeout: 1_000 });
  }).toPass({ timeout: 30_000 });
  await submit.click();
  await page.waitForURL(url => !/login|ory|oidc/.test(url.pathname), { timeout: 45_000 });
  await cookies.click({ timeout: 3_000 }).catch(() => undefined);
  return new Person(page);
}

const signInPhone = (browser: Browser) => signIn(browser, A, { ...devices['Pixel 7'], viewport: PHONE });
const signInDesktop = (browser: Browser, who = B) => signIn(browser, who, { viewport: { width: 1280, height: 800 } });

/** `strings` is the person's own language; the header's button on a phone is not part of the chat's strings. */
async function openConversation(person: Person, name: string, strings = en) {
  const { page } = person;
  if (!(await person.panel().count())) {
    const launcher = page.getByRole('button', { name: new RegExp(`^${strings.launcher.open}`) });
    await launcher
      .or(page.locator('header button:has(svg.lucide-message-square), header button:has(svg.lucide-message-circle)'))
      .first()
      .click({ timeout: 45_000 });
  }
  const row = person.panel().getByRole('listitem').filter({ hasText: name });
  await expect(row).toBeVisible({ timeout: 45_000 });
  await row.getByRole('button').first().click();
  await expect(person.panel().getByRole('textbox', { name: strings.thread.messagePlaceholder })).toBeVisible({
    timeout: SYNC,
  });
}

/** A group call opens on its device check; a one-to-one call joins at once. */
async function joinFromLobby(person: Person, direct = false) {
  if (!direct) await person.ui().getByTestId('lobby_joinCall').click({ timeout: 45_000 });
  await expect(person.ui().getByTestId('incall_leave')).toBeVisible({ timeout: 45_000 });
}

/** `first` starts a call in the open conversation and `second` joins or answers it. */
async function startCall(first: Person, second: Person, direct = false) {
  await first.page.getByTestId('call-start').first().click();
  await joinFromLobby(first, direct);
  await joinRunning(second, direct);
  // On a phone a one-to-one call shows only the other person while one's own camera is off.
  await expect(first.tiles()).toHaveCount(direct ? 1 : 2, { timeout: SYNC });
  await expect(second.tiles()).toHaveCount(2, { timeout: SYNC });
}

async function joinRunning(person: Person, direct = false) {
  const banner = person.page.getByTestId('call-banner').or(person.page.getByTestId('call-banner-ringing'));
  // The join button, or answer: the one that is not "decline".
  await banner.locator('button.bg-success').first().click({ timeout: SYNC });
  await joinFromLobby(person, direct);
}

async function leaveCall(person: Person) {
  if (!(await person.overlay().count())) return;
  const bar = person.bar();
  if ((await bar.count()) && (await bar.isVisible())) await bar.click();
  await showControls(person);
  await person.ui().getByTestId('incall_leave').click();
  await expect(person.overlay()).toHaveCount(0, { timeout: SYNC });
}

const markFrame = (person: Person) =>
  person.frame().evaluate((node: Marked, mark) => {
    node.__mark = mark;
    node.__loads = 0;
    node.addEventListener('load', () => {
      node.__loads = (node.__loads ?? 0) + 1;
    });
    (node.contentWindow as unknown as { __mark?: string }).__mark = mark;
  }, RUN);

/** The iframe is the marked node, fired no load since, and holds the document it had. */
const expectNotReloaded = async (person: Person) =>
  expect(
    await person.frame().evaluate((node: Marked) => ({
      node: node.__mark,
      loads: node.__loads,
      document: (node.contentWindow as unknown as { __mark?: string }).__mark,
    }))
  ).toEqual({ node: RUN, loads: 0, document: RUN });

/** With little room the call UI hides its own controls, on a press on the picture or by itself; a press shows them. */
const showControls = async (person: Person) => {
  const opacity = () =>
    person
      .ui()
      .getByTestId('footer-container')
      .evaluate(node => Number(getComputedStyle(node).opacity));
  if ((await opacity()) === 0)
    await person
      .ui()
      .locator('body')
      .click({ position: { x: 100, y: 150 } });
  await expect.poll(opacity).toBe(1);
};

const switchCamera = async (person: Person, on: boolean) => {
  await showControls(person);
  const camera = person.ui().getByTestId('incall_videomute');
  if ((await camera.getAttribute('aria-checked')) !== String(on)) await camera.click();
  await expect(camera).toHaveAttribute('aria-checked', String(on));
};

const CONTROLS = ['incall_mute', 'incall_videomute', 'incall_leave'];

/**
 * Whether a press at the middle of each of the call's controls would land on it: nothing of the platform lies over the
 * call UI there, and nothing in the call UI over the control. Not a trial click, which scrolls the call UI first.
 */
const controlsHit = async (person: Person) => {
  const hits: boolean[] = [];
  for (const id of CONTROLS) {
    const control = person.ui().getByTestId(id);
    const box = await control.boundingBox();
    if (!box) {
      hits.push(false);
      continue;
    }
    const callUiOnTop = await person.page.evaluate(
      ([x, y]) => document.elementFromPoint(x, y)?.tagName === 'IFRAME',
      [box.x + box.width / 2, box.y + box.height / 2]
    );
    const controlOnTop = await control.evaluate(node => {
      const rect = node.getBoundingClientRect();
      return node.contains(document.elementFromPoint(rect.x + rect.width / 2, rect.y + rect.height / 2));
    });
    hits.push(callUiOnTop && controlOnTop);
  }
  return hits;
};

/** Whether Tab from the window's controls ever lands in the call UI. */
const tabReachesCall = async (person: Person) => {
  await person.toggle().focus();
  for (let i = 0; i < 25; i++) {
    await person.page.keyboard.press('Tab');
    if (await person.page.evaluate(() => document.activeElement?.tagName === 'IFRAME')) return true;
  }
  return false;
};

/** The other person receives moving pictures: the only video B shows is A's, whose camera is on. */
const receivesVideo = async (person: Person) => {
  const time = () =>
    person
      .ui()
      .locator('video')
      .evaluateAll(videos => Math.max(0, ...videos.map(video => (video as HTMLVideoElement).currentTime)));
  const before = await time();
  await expect.poll(time, { timeout: 10_000 }).toBeGreaterThan(before + 1);
};

const seconds = (text: string) => {
  const match = /(?:(\d+):)?(\d{2}):(\d{2})$/.exec(text.trim());
  if (!match) throw new Error(`no running time in "${text}"`);
  return Number(match[1] ?? 0) * 3600 + Number(match[2]) * 60 + Number(match[3]);
};

async function expectCovered(person: Person) {
  await expect(person.toggle()).toHaveAttribute('aria-expanded', 'true');
  await expect(person.bar()).toBeVisible();
  await expect(person.region()).toHaveAttribute('inert', '');
  expect(await controlsHit(person)).toEqual(CONTROLS.map(() => false));
}

/** The call is not inert, and a press on each of its controls would land on that control. */
async function expectCallReachable(person: Person) {
  await expect(person.region()).not.toHaveAttribute('inert');
  await expect(async () => {
    await showControls(person);
    expect(await controlsHit(person)).toEqual(CONTROLS.map(() => true));
  }).toPass({ timeout: 20_000 });
}

/** How far the call UI's last control lies from the right edge of the call; negative when it is cut off. */
const hangUpMargin = async (person: Person) => {
  const [region, leave] = [
    await person.region().boundingBox(),
    await person.ui().getByTestId('incall_leave').boundingBox(),
  ];
  if (!region || !leave) throw new Error('the call or its hang-up control has no box');
  return Math.round(region.x + region.width - leave.x - leave.width);
};

test('phone, group call: the chat covers the call under the Back to call bar, and the call goes on', async ({
  browser,
}, info) => {
  const a = await signInPhone(browser);
  const b = await signInDesktop(browser);
  try {
    await openConversation(a, GROUP);
    await openConversation(b, GROUP);
    const startedAt = Date.now();
    await startCall(a, b);
    await switchCamera(b, false);
    await switchCamera(a, true);
    await receivesVideo(b);
    await markFrame(a);

    // Hidden at the start; the call is the whole window below the top bar.
    await expect(a.toggle()).toHaveAttribute('aria-expanded', 'false');
    await expect(a.chat()).toHaveCount(0);
    await expectCallReachable(a);
    note(info, `hang-up control to the right edge of the call, camera on: ${await hangUpMargin(a)}px`);

    // A message from B: the dot, the name, the announcement.
    const first = `phone one ${RUN}`;
    await b.send(first);
    await expect(a.dot()).toBeVisible({ timeout: SYNC });
    await expect(a.toggle()).toHaveAccessibleName(`${en.launcher.open}, ${en.call.chat.newMessages}`);
    await expect(a.overlay().locator('output')).toHaveText(en.call.chat.newMessages);
    note(info, `dot colour ${await a.dot().evaluate(node => getComputedStyle(node).backgroundColor)}`);
    await shot(a, '01-phone-red-dot');

    await a.toggle().click();
    await expectCovered(a);
    await expect(a.message(first)).toBeVisible({ timeout: SYNC });
    await expect(a.toggle()).toHaveAccessibleName(en.launcher.close);
    await expect(a.dot()).toHaveCount(0);
    await expect(a.chat()).toBeFocused();
    const [chat, region] = [await a.chat().boundingBox(), await a.region().boundingBox()];
    expect(chat).toEqual(region);
    expect(chat?.width).toBe(PHONE.width);
    await expect(a.bar()).toContainText(en.call.chat.backToCall);
    note(
      info,
      `bar ${await a.bar().evaluate(node => getComputedStyle(node).backgroundColor)}, chat box ${JSON.stringify(chat)}`
    );

    // The running time is the call's own, and goes on.
    const shown = seconds(await a.bar().innerText());
    const real = (Date.now() - startedAt) / 1000;
    expect(shown).toBeLessThanOrEqual(real + 1);
    expect(shown).toBeGreaterThan(real - 25);
    await shot(a, '02-phone-chat-over-call');
    await expect.poll(async () => seconds(await a.bar().innerText())).toBeGreaterThanOrEqual(shown + 3);
    note(
      info,
      `bar time ${shown}s at ${real.toFixed(1)}s after the start was pressed, then ${await a.bar().innerText()}`
    );

    // Connected while covered: B still has A's tile and moving picture. Neither Tab nor a press reaches the call.
    await expect(b.tiles()).toHaveCount(2);
    await receivesVideo(b);
    expect(await tabReachesCall(a)).toBe(false);
    await expectNotReloaded(a);
    await shot(b, '03-other-person-sees-phone-joined');

    const reply = `phone reply ${RUN}`;
    await a.send(reply);
    await expect(b.message(reply)).toBeVisible({ timeout: SYNC });

    await a.bar().click();
    await expect(a.toggle()).toHaveAttribute('aria-expanded', 'false');
    await expect(a.toggle()).toBeFocused();
    await expect(a.chat()).toBeHidden();
    await expectCallReachable(a);
    // The call UI takes presses again.
    const mute = a.ui().getByTestId('incall_mute');
    const wasOn = await mute.getAttribute('aria-checked');
    await mute.click();
    await expect(mute).not.toHaveAttribute('aria-checked', wasOn ?? '');
    await expect(b.tiles()).toHaveCount(2);
    await receivesVideo(b);
    await expectNotReloaded(a);
    await expect(a.dot()).toHaveCount(0);
    await shot(a, '04-phone-back-in-call');

    // Hidden again, the next message is unread again; the top bar's button closes the chat as well as the bar does.
    const second = `phone two ${RUN}`;
    await b.send(second);
    await expect(a.dot()).toBeVisible({ timeout: SYNC });
    await a.toggle().click();
    await expectCovered(a);
    await expect(a.message(second)).toBeVisible();
    await a.toggle().click();
    await expectCallReachable(a);
    await expectNotReloaded(a);

    // After the call: both messages are in the conversation, and nothing is left unread in the list.
    await leaveCall(b);
    await leaveCall(a);
    for (const text of [first, reply, second]) await expect(a.panel().getByText(text)).toBeVisible();
    await a.panel().getByRole('button', { name: 'Back to conversations' }).click();
    const row = a.panel().getByRole('listitem').filter({ hasText: GROUP });
    await expect(row).toBeVisible();
    await expect(row.locator('[data-slot=badge]')).toHaveCount(0);
    note(info, `list row after the call: ${(await row.innerText()).replace(/\s+/g, ' ')}`);
    await shot(a, '05-phone-list-after-call');
  } finally {
    await a.page.context().close();
    await b.page.context().close();
  }
});

test('phone, one-to-one call: the chat covers the call and leads back to it', async ({ browser }, info) => {
  const a = await signInPhone(browser);
  const b = await signInDesktop(browser);
  try {
    await openConversation(a, B.name);
    await openConversation(b, A.name);
    await startCall(a, b, true);
    await switchCamera(b, false);
    await switchCamera(a, true);
    await receivesVideo(b);
    await markFrame(a);
    const text = `phone direct ${RUN}`;
    await b.send(text);
    await expect(a.dot()).toBeVisible({ timeout: SYNC });
    await a.toggle().click();
    await expectCovered(a);
    await expect(a.message(text)).toBeVisible({ timeout: SYNC });
    const shown = seconds(await a.bar().innerText());
    await expect.poll(async () => seconds(await a.bar().innerText())).toBeGreaterThan(shown);
    await expect(b.tiles()).toHaveCount(2);
    await receivesVideo(b);
    await expect(a.region()).toHaveAttribute('inert', '');
    await shot(a, '06-phone-direct-chat-over-call');
    await a.bar().click();
    await expectCallReachable(a);
    await expect(b.tiles()).toHaveCount(2);
    await receivesVideo(b);
    await expectNotReloaded(a);
    note(info, `one-to-one: covered at ${shown}s and back, same iframe, B still sees two tiles`);
    await leaveCall(a);
  } finally {
    await a.page.context().close();
    await b.page.context().close();
  }
});

test('phone: the composer stays in the visible part of the screen when a keyboard takes the rest', async ({
  browser,
}, info) => {
  const a = await signInPhone(browser);
  try {
    await openConversation(a, GROUP);
    await a.page.getByTestId('call-start').first().click();
    await joinFromLobby(a);
    await markFrame(a);
    await a.toggle().click();
    await expectCovered(a);
    await a.composer().click();

    // A keyboard shrinks the visual viewport and leaves the layout viewport as it is; iOS may also scroll it.
    const keyboard = (height: number, offsetTop: number) =>
      a.page.evaluate(
        area => {
          const viewport = window.visualViewport;
          if (!viewport) throw new Error('no visual viewport');
          Object.defineProperty(viewport, 'height', { configurable: true, get: () => area.height });
          Object.defineProperty(viewport, 'offsetTop', { configurable: true, get: () => area.offsetTop });
          viewport.dispatchEvent(new Event('resize'));
        },
        { height, offsetTop }
      );
    for (const [height, offsetTop] of [
      [500, 0],
      [460, 120],
    ]) {
      await keyboard(height, offsetTop);
      await expect.poll(async () => (await a.overlay().boundingBox())?.height).toBe(height);
      const composer = await a.composer().boundingBox();
      const bar = await a.bar().boundingBox();
      if (!composer || !bar) throw new Error('the composer or the bar has no box');
      expect(composer.y).toBeGreaterThan(bar.y + bar.height);
      expect(composer.y + composer.height).toBeLessThanOrEqual(offsetTop + height);
      expect(bar.y).toBeGreaterThanOrEqual(offsetTop);
      note(
        info,
        `visible ${offsetTop}..${offsetTop + height}: bar from ${bar.y}, composer ${composer.y}..${composer.y + composer.height}`
      );
      await shot(a, `07-phone-keyboard-${height}-${offsetTop}`);
    }
    await a.send(`with keyboard ${RUN}`);

    // Back in the call the window fills the screen again, keyboard or not.
    await a.bar().click();
    await expect.poll(async () => (await a.overlay().boundingBox())?.height).toBe(PHONE.height);
    await expectCallReachable(a);
    await expectNotReloaded(a);
    await leaveCall(a);
  } finally {
    await a.page.context().close();
  }
});

test('the button, the bar and the new-messages name are in the language of the platform', async ({ browser }, info) => {
  test.setTimeout(480_000);
  const a = await signInPhone(browser);
  const b = await signInDesktop(browser);

  let last: string | undefined;
  const setLanguage = async (code: string) => {
    // The account's language arrives after the page, which opens in English: picking a language before that does nothing.
    if (last) await expect(a.page.locator('html')).toHaveAttribute('lang', last, { timeout: SYNC });
    last = code;
    // Each language names the others in its own words.
    const labels = ['en', 'nl', 'de', 'fr', 'es', 'bg'].map(lng => translations('common', lng).languages[code]);
    const option = a.page.getByRole('menuitem', { name: new RegExp(`^(${labels.join('|')})$`) });
    // The page footer's menu, by keyboard: on a phone the page's bottom bar lies over it, and content that is still
    // loading moves it.
    await a.page.locator('footer button[aria-haspopup=menu]').press('Enter');
    await option.press('Enter');
    await expect(a.page.locator('html')).toHaveAttribute('lang', code, { timeout: SYNC });
    await a.page.reload();
    await expect(a.page.locator('html')).toHaveAttribute('lang', code, { timeout: SYNC });
  };

  try {
    await openConversation(b, GROUP);
    await b.page.getByTestId('call-start').first().click();
    await joinFromLobby(b);
    for (const code of ['nl', 'de', 'fr', 'es', 'bg']) {
      const strings = chatStrings(code);
      expect(strings.launcher.open).not.toBe(en.launcher.open);
      expect(strings.call.chat.backToCall).not.toBe(en.call.chat.backToCall);
      expect(strings.call.chat.newMessages).not.toBe(en.call.chat.newMessages);

      await setLanguage(code);
      await openConversation(a, GROUP, strings);
      await joinRunning(a);
      const text = `lang ${code} ${RUN}`;
      await expect(a.toggle()).toHaveAccessibleName(strings.launcher.open);
      await b.send(text);
      await expect(a.dot()).toBeVisible({ timeout: SYNC });
      const unreadName = `${strings.launcher.open}, ${strings.call.chat.newMessages}`;
      await expect(a.toggle()).toHaveAccessibleName(unreadName);
      await expect(a.overlay().locator('output')).toHaveText(strings.call.chat.newMessages);
      await expect(a.page.getByTestId('call-overlay-close')).toHaveAccessibleName(strings.call.close);
      await a.toggle().click();
      await expect(a.message(text)).toBeVisible({ timeout: SYNC });
      await expect(a.toggle()).toHaveAccessibleName(strings.launcher.close);
      await expect(a.chat()).toHaveAccessibleName(strings.panel.title);
      await expect(a.bar()).toHaveText(new RegExp(`^${strings.call.chat.backToCall}(\\d+:)?\\d{2}:\\d{2}$`));
      note(
        info,
        `${code}: "${unreadName}" / "${strings.launcher.close}" / bar "${(await a.bar().innerText()).replace(/\s+/g, ' ')}"`
      );
      await shot(a, `08-lang-${code}`);
      await leaveCall(a);
      await a.page.reload();
    }
  } finally {
    await a.page.reload();
    await setLanguage('en').catch(error => console.error('the account language was not restored', error));
    await leaveCall(b).catch(() => undefined);
    await a.page.context().close();
    await b.page.context().close();
  }
});

test('895px covers the call, 896px and up show the chat beside it, and the call survives the change', async ({
  browser,
}, info) => {
  const a = await signInDesktop(browser, A);
  const b = await signInDesktop(browser);
  try {
    await openConversation(a, GROUP);
    await openConversation(b, GROUP);
    await startCall(a, b);
    await markFrame(a);
    await a.toggle().click();
    await expect(a.composer()).toBeVisible();

    for (const width of [767, 768, 820, 895, 896, 897, 895, 897]) {
      await a.page.setViewportSize({ width, height: 900 });
      if (width < 896) {
        await expectCovered(a);
        // Full screen below 768px; from there the chat covers the call inside the centred window.
        const window = await a.overlay().boundingBox();
        const border = width < 768 ? 0 : 2;
        // Full screen is what the browser gives a fixed surface that fills it: the page keeps a lane for its
        // scrollbar (`scrollbar-gutter` in index.css), also under a dialog, and no fixed surface reaches into it.
        const fullScreen = await a.page.evaluate(() => {
          const probe = document.body.appendChild(document.createElement('div'));
          probe.style.cssText = 'position:fixed;inset:0;visibility:hidden';
          const { width } = probe.getBoundingClientRect();
          probe.remove();
          return width;
        });
        expect(width - fullScreen).toBeLessThanOrEqual(20);
        expect(window?.width).toBeCloseTo(width < 768 ? fullScreen : width * 0.9, 0);
        expect((await a.chat().boundingBox())?.width).toBeCloseTo((window?.width ?? 0) - border, 0);
        expect(await tabReachesCall(a)).toBe(false);
      } else {
        await expect(a.region()).not.toHaveAttribute('inert');
        await expect(a.bar()).toBeHidden();
        await expect.poll(async () => (await a.chat().boundingBox())?.width).toBe(360);
        await expectCallReachable(a);
        expect(await tabReachesCall(a)).toBe(true);
        const mute = a.ui().getByTestId('incall_mute');
        const before = await mute.getAttribute('aria-checked');
        await mute.click();
        await expect(mute).not.toHaveAttribute('aria-checked', before ?? '');
      }
      const [region, chat] = [await a.region().boundingBox(), await a.chat().boundingBox()];
      note(
        info,
        `${width}px: call ${region?.width}x${region?.height} at ${region?.x}, chat ${chat?.width} at ${chat?.x}, hang-up margin ${await hangUpMargin(a)}px`
      );
      await shot(a, `09-width-${width}`);
      await expect(b.tiles()).toHaveCount(2);
      await expectNotReloaded(a);
    }

    // Narrow and hidden: the call has the window to itself and its controls answer.
    await a.page.setViewportSize({ width: 895, height: 900 });
    await a.bar().click();
    await expectCallReachable(a);
    await expectNotReloaded(a);
    await leaveCall(b);
    await leaveCall(a);
  } finally {
    await a.page.context().close();
    await b.page.context().close();
  }
});
