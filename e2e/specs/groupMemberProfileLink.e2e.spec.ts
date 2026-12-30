import { mkdirSync, writeFileSync } from 'node:fs';
import { type Browser, type BrowserContext, type Locator, type Page, type Request, expect, test } from '@playwright/test';
import { LoginPage } from '../fixtures/loginPage';

/**
 * Opening a member's profile from the group chat's settings.
 *
 * Four people share a group chat. The owner made it and may manage it; the others may not. One of them has a very
 * long name and a status message; the last one is removed at the end. The walk checks that every name in
 * Group settings > Members links to that person's profile, how the link opens on the web and in the app, how it
 * behaves with the keyboard, what is shown when the address is not known, and that the rest of the row still works.
 *
 * Each run makes its own group, named with a per-run token, so the walk can run again with the same accounts.
 *
 * Runs headless (UI_HEADLESS unset or true). Needs a live stack and four verified accounts, in English, that can
 * chat with each other and that no other walk uses at the same time:
 *   ALKEMIO_BASE_URL (default http://localhost:3000), AUTH_TEST_HARNESS_PASSWORD,
 *   E2E_GROUP_OWNER_EMAIL, E2E_GROUP_MEMBER_EMAIL, E2E_GROUP_LONG_NAME_EMAIL, E2E_GROUP_LEAVER_EMAIL,
 *   optional GROUP_LINK_EVIDENCE_DIR for screenshots and a log of what was seen.
 * The walk is skipped unless all four accounts are set.
 * The walk gives the long-name account a 128-character display name and a status message, turns on "Show when
 * you're online" for it and the owner, and leaves these set.
 */

const BASE = process.env.ALKEMIO_BASE_URL || 'http://localhost:3000';
const PASSWORD = process.env.AUTH_TEST_HARNESS_PASSWORD;
const EVIDENCE = process.env.GROUP_LINK_EVIDENCE_DIR;
const EMAILS = {
  owner: process.env.E2E_GROUP_OWNER_EMAIL ?? '',
  member: process.env.E2E_GROUP_MEMBER_EMAIL ?? '',
  long: process.env.E2E_GROUP_LONG_NAME_EMAIL ?? '',
  leaver: process.env.E2E_GROUP_LEAVER_EMAIL ?? '',
};
const RUN = Date.now().toString(36).slice(-5);
const GROUP = `Walk group ${RUN}`;
const STATUS = `Writing the quarterly report ${RUN}`;
const DRAFT = `an unsent message ${RUN}`;
// The longest name the server accepts.
const LONG_NAME = 'Wilhelmina Alexandrovna van der Longname-Featherstonehaugh '.repeat(3).slice(0, 127).trim().padEnd(128, 'x');

type Role = keyof typeof EMAILS;
type Lookup = { ids: string[]; withUrl: boolean };
type Session = { context: BrowserContext; page: Page; id: string; name: string; profile: string; lookups: Lookup[] };

test.describe.configure({ mode: 'serial' });
test.setTimeout(180_000);
test.skip(
  Object.values(EMAILS).some(email => !email),
  'The four E2E_GROUP_*_EMAIL accounts are not all set'
);

const observations: { step: string; seen: unknown }[] = [];
const note = (step: string, seen: unknown) => {
  observations.push({ step, seen });
  if (EVIDENCE) writeFileSync(`${EVIDENCE}/walk-log.json`, JSON.stringify(observations, null, 1));
};
const shot = async (target: Page | Locator, name: string) => {
  if (!EVIDENCE) return;
  // Let the opening animation finish.
  await new Promise(resolve => setTimeout(resolve, 400));
  await target.screenshot({ path: `${EVIDENCE}/${name}.png` });
};

const lookupOf = (request: Request): Lookup | undefined => {
  if (request.method() !== 'POST' || !request.url().includes('graphql')) return undefined;
  const body = request.postData() ?? '';
  if (!body.includes('MessageAuthorFaces')) return undefined;
  const parsed = JSON.parse(body);
  const operation = (Array.isArray(parsed) ? parsed : [parsed]).find(o => o.operationName === 'MessageAuthorFaces');
  return operation && { ids: operation.variables.ids, withUrl: operation.variables.withUrl === true };
};
const watchLookups = (page: Page): Lookup[] => {
  const lookups: Lookup[] = [];
  page.on('request', request => {
    const lookup = lookupOf(request);
    if (lookup) lookups.push(lookup);
  });
  return lookups;
};
const addressLookups = (lookups: Lookup[]) => lookups.filter(lookup => lookup.withUrl);

async function graphql<T>(page: Page, query: string, variables: Record<string, unknown> = {}): Promise<T> {
  const response = await page.context().request.post(`${BASE}/graphql`, {
    data: { query, variables },
    headers: { Origin: BASE },
  });
  const body = await response.json();
  expect(body.errors, JSON.stringify(body.errors)).toBeUndefined();
  return body.data as T;
}

async function dismissCookies(page: Page) {
  const cookies = page.getByRole('button', { name: /^(Only necessary|Accept all)$/ }).first();
  if (
    await cookies.waitFor({ timeout: 4_000 }).then(
      () => true,
      () => false
    )
  ) {
    await cookies.click();
  }
}

async function signIn(browser: Browser, role: Role): Promise<Session> {
  const context = await browser.newContext({ locale: 'en-US', viewport: { width: 1400, height: 900 } });
  const page = await context.newPage();
  page.setDefaultTimeout(20_000);
  const lookups = watchLookups(page);
  await new LoginPage(page, BASE).login(EMAILS[role], PASSWORD);
  await dismissCookies(page);
  const { viewer } = await graphql<{ viewer: { id: string } }>(page, '{ viewer { id } }');
  if (role === 'long') {
    await graphql(page, 'mutation($id: UUID!, $name: String!) { updateActor(id: $id, about: { displayName: $name }) { id } }', {
      id: viewer.id,
      name: LONG_NAME,
    });
  }
  const { actors } = await graphql<{
    actors: { edges: { node: { url: string; about: { displayName: string } } }[] };
  }>(page, 'query($ids: [UUID!]!) { actors(filter: { ids: $ids }) { edges { node { url about { displayName } } } } }', {
    ids: [viewer.id],
  });
  const { url, about } = actors.edges[0].node;
  return { context, page, id: viewer.id, name: about.displayName, profile: new URL(url, BASE).href, lookups };
}

const panel = (page: Page) =>
  page
    .locator('[role=dialog]')
    .filter({ has: page.getByRole('button', { name: 'Close chat', includeHidden: true }) })
    .last();
const composer = (page: Page) => page.getByRole('textbox', { name: 'Write a message…', includeHidden: true });
const settings = (page: Page) => page.getByRole('dialog', { name: 'Group settings', includeHidden: true });
const row = (page: Page, person: Session) =>
  settings(page).getByRole('listitem', { includeHidden: true }).filter({ hasText: person.name });
const nameLink = (page: Page, person: Session) => row(page, person).getByRole('link', { name: person.name, exact: true });

async function openPanel(page: Page) {
  // The header button, as a toast can cover the round one in the corner and stays while the pointer is on it.
  await page.getByRole('banner').getByRole('button', { name: 'Messages' }).click({ timeout: 30_000 });
  await expect(panel(page)).toBeVisible();
}

async function openGroup(page: Page) {
  if (!(await panel(page).count())) await openPanel(page);
  await panel(page)
    .getByRole('listitem')
    .getByRole('button', { name: new RegExp(`^${GROUP}`) })
    .first()
    .click();
  await expect(composer(page)).toBeVisible();
}

async function openSettings(page: Page) {
  await page.getByRole('button', { name: 'Chat options' }).click();
  await page.getByRole('menuitem', { name: 'Group settings' }).click();
  await expect(settings(page)).toBeVisible();
}

/** Turns on "Show when you're online", which is off until chosen, and sets the status message if one is given. */
async function showOnline(page: Page, status?: string) {
  await page.getByRole('button', { name: 'Chat options' }).click();
  await page.getByRole('menuitem', { name: /^(Set|Edit) status$/ }).click();
  const dialog = page.getByRole('dialog', { name: /^(Set|Edit) status$/ });
  const toggle = dialog.getByRole('switch', { name: "Show when you're online" });
  if (!(await toggle.isChecked())) await toggle.click();
  const text = dialog.getByRole('textbox', { name: 'Your status' });
  await expect(text).toBeVisible();
  if (status) {
    await text.fill(status);
    await dialog.getByRole('button', { name: 'Save status' }).click();
  } else {
    await dialog.getByRole('button', { name: 'Cancel' }).click();
  }
  await expect(dialog).toHaveCount(0);
}

/** What has the keyboard focus, its ring, and every scrolling or cutting container the ring does not fit in. */
const focusedControl = (page: Page) =>
  page.evaluate(() => {
    const el = document.activeElement as HTMLElement;
    const box = el.getBoundingClientRect();
    const ring = 2;
    const clippedBy: string[] = [];
    for (let up = el.parentElement; up && up !== document.body; up = up.parentElement) {
      const style = getComputedStyle(up);
      if (style.overflowX === 'visible' && style.overflowY === 'visible') continue;
      const outer = up.getBoundingClientRect();
      if (
        box.left - ring < outer.left ||
        box.right + ring > outer.right ||
        box.top - ring < outer.top ||
        box.bottom + ring > outer.bottom
      ) {
        clippedBy.push(up.tagName + '.' + up.className);
      }
    }
    return {
      tag: el.tagName,
      label: el.getAttribute('aria-label') ?? el.textContent ?? '',
      shadow: getComputedStyle(el).boxShadow,
      clippedBy,
    };
  });

/** Starts from a fresh page, so nothing looked up before is remembered. */
async function freshSettings(page: Page) {
  await page.goto(`${BASE}/home`);
  await openGroup(page);
  await openSettings(page);
}

let owner: Session;
let member: Session;
let long: Session;
let leaver: Session;
let everyone: Session[];

test.beforeAll(async ({ browser }, testInfo) => {
  testInfo.setTimeout(300_000);
  if (EVIDENCE) mkdirSync(EVIDENCE, { recursive: true });
  long = await signIn(browser, 'long');
  owner = await signIn(browser, 'owner');
  member = await signIn(browser, 'member');
  leaver = await signIn(browser, 'leaver');
  everyone = [owner, member, long, leaver];

  const { page } = owner;
  await openPanel(page);
  await panel(page).getByRole('button', { name: 'New message' }).click();
  const dialog = page.getByRole('dialog', { name: 'New message' });
  for (const person of [member, long, leaver]) {
    const term = person.name.slice(0, 40).trim();
    await dialog.getByRole('textbox', { name: 'Search people…' }).fill(term);
    await dialog.getByRole('button', { name: term }).first().click();
  }
  await dialog.getByRole('button', { name: 'Start group chat' }).click();
  await expect(composer(page)).toBeVisible();
  await openSettings(page);
  await settings(page).getByRole('textbox', { name: 'Group name' }).fill(GROUP);
  await settings(page).getByRole('button', { name: 'Save' }).click();
  await expect(settings(page)).toHaveCount(0);

  // People see each other's availability only when both chose to show their own.
  await showOnline(page);
  await openGroup(long.page);
  await showOnline(long.page, STATUS);
});

test.afterAll(async () => {
  await Promise.all((everyone ?? []).map(person => person.context.close()));
});

test('profile addresses are looked up only while the dialog is open', async () => {
  const { page, lookups } = owner;
  lookups.length = 0;
  await page.goto(`${BASE}/home`);
  await openGroup(page);
  await page.waitForTimeout(3_000);
  expect(addressLookups(lookups)).toEqual([]);
  const before = lookups.length;

  await openSettings(page);
  for (const person of everyone) await expect(nameLink(page, person)).toBeVisible();
  const asked = addressLookups(lookups).flatMap(lookup => lookup.ids);
  expect([...asked].sort()).toEqual(everyone.map(person => person.id).sort());

  await settings(page).getByRole('button', { name: 'Cancel' }).click();
  await expect(settings(page)).toHaveCount(0);
  await page.waitForTimeout(2_000);
  expect(addressLookups(lookups)).toHaveLength(1);
  note('lookup', { otherLookupsBeforeOpening: before, addressLookupsBeforeOpening: 0, afterOpening: 1, afterClosing: 1, idsAsked: asked.length });
});

test('every name links to that member, for the owner and for people who may not manage the group', async () => {
  for (const viewer of [owner, member, long]) {
    const { page } = viewer;
    await freshSettings(page);
    const seen: Record<string, string | null>[] = [];
    await expect(settings(page).getByRole('listitem')).toHaveCount(everyone.length);
    for (const person of everyone) {
      const link = nameLink(page, person);
      await expect(link).toBeVisible();
      const href = await link.getAttribute('href');
      expect(new URL(href ?? '', BASE).href).toBe(person.profile);
      await expect(link).toHaveAttribute('target', '_blank');
      await expect(link).toHaveAttribute('rel', 'noopener noreferrer');
      seen.push({ name: person.name.slice(0, 30), href });
    }
    const manages = viewer === owner;
    await expect(settings(page).getByRole('button', { name: /^Remove / })).toHaveCount(manages ? everyone.length - 1 : 0);
    // Only someone who may rename the group gets a field for its name.
    await expect(settings(page).getByRole('textbox', { name: 'Group name' })).toHaveCount(manages ? 1 : 0);
    if (!manages) await expect(settings(page).getByText(GROUP, { exact: true })).toBeVisible();
    // Your own row carries "(You)" outside the link.
    const you = row(page, viewer).getByText('(You)');
    await expect(you).toBeVisible();
    expect(await you.evaluate(el => el.closest('a'))).toBeNull();
    const role = manages ? 'owner' : viewer === member ? 'member' : 'long-name-member';
    await shot(page, `rows-as-${role}`);
    note(`rows as ${role}`, seen);
  }
});

test('the profile opens in a new tab and the chat, the dialog and unsaved changes stay', async () => {
  const { page, context } = owner;
  await page.goto(`${BASE}/home`);
  await openGroup(page);
  await composer(page).fill(DRAFT);
  await openSettings(page);
  await settings(page).getByRole('textbox', { name: 'Group name' }).fill(`${GROUP} edited`);
  await page.locator('input[type=file][accept*="image"]').last().setInputFiles({
    name: 'photo.png',
    mimeType: 'image/png',
    buffer: await page.screenshot({ clip: { x: 0, y: 0, width: 600, height: 600 } }),
  });
  const crop = page.getByRole('dialog', { name: 'Crop photo' });
  await crop.getByRole('button', { name: 'Save' }).click();
  await expect(crop).toHaveCount(0);
  const photo = settings(page).getByRole('button', { name: 'Change photo' }).locator('img');
  await expect(photo).toHaveAttribute('src', /^blob:/);
  const photoAddress = await photo.getAttribute('src');
  const address = page.url();

  for (const person of [member, owner, long]) {
    const [tab] = await Promise.all([context.waitForEvent('page'), nameLink(page, person).click()]);
    await tab.waitForLoadState();
    await expect(tab).toHaveURL(person.profile);
    await expect(tab.getByRole('heading', { name: person.name }).first()).toBeVisible({ timeout: 30_000 });
    expect(await tab.evaluate(() => window.opener)).toBeNull();
    if (person === member) await shot(tab, 'new-tab-profile');
    await tab.close();
  }

  expect(page.url()).toBe(address);
  await expect(settings(page)).toBeVisible();
  await expect(settings(page).getByRole('textbox', { name: 'Group name' })).toHaveValue(`${GROUP} edited`);
  await expect(photo).toHaveAttribute('src', photoAddress ?? '');
  await shot(page, 'after-new-tab-unsaved-kept');
  await expect(composer(page)).toHaveText(DRAFT).catch(() => expect(composer(page)).toHaveValue(DRAFT));
  note('new tab', { address, name: `${GROUP} edited`, photoAddress: photoAddress?.slice(0, 5), draft: DRAFT });
});

test('the link is reached with Tab, shows an unclipped focus ring and opens with Enter', async () => {
  const { page, context } = owner;
  await freshSettings(page);
  for (const person of everyone) await expect(nameLink(page, person)).toBeVisible();
  await settings(page).getByRole('textbox', { name: 'Add people…' }).focus();

  const order: string[] = [];
  const rings: unknown[] = [];
  for (let i = 0; i < everyone.length * 2 - 1; i += 1) {
    await page.keyboard.press('Tab');
    const focused = await focusedControl(page);
    order.push(`${focused.tag}:${focused.label.slice(0, 30)}`);
    if (focused.tag !== 'A') continue;
    expect(focused.shadow).toMatch(/0px 0px 0px 2px/);
    // A name too long for the dialog has its own test below.
    if (focused.label !== long.name) expect(focused.clippedBy).toEqual([]);
    rings.push({ label: focused.label.slice(0, 30), shadow: focused.shadow });
    await shot(settings(page), `focus-ring-${rings.length}`);
  }
  expect(rings).toHaveLength(everyone.length);

  await nameLink(page, member).focus();
  const [tab] = await Promise.all([context.waitForEvent('page'), page.keyboard.press('Enter')]);
  await expect(tab).toHaveURL(member.profile);
  await tab.close();
  await expect(settings(page)).toBeVisible();
  note('keyboard', { order, rings });
});

test('a name whose address is pending, failed or missing is plain text, laid out as the linked one', async () => {
  const { page, context } = member;
  const layout = () =>
    settings(page)
      .getByRole('listitem')
      .evaluateAll(items =>
        items.map(item => {
          const name = item.querySelector('.text-body') as HTMLElement;
          const box = name.getBoundingClientRect();
          const text = getComputedStyle(name.querySelector('a') ?? name);
          return [item.getBoundingClientRect().height, box.x, box.y, box.height, text.color, text.fontSize, text.textDecorationLine];
        })
      );
  const isAddressLookup = (request: Request) => lookupOf(request)?.withUrl === true;

  let release: () => void = () => undefined;
  const held = new Promise<void>(resolve => (release = resolve));
  await page.route('**/graphql', async route => {
    if (isAddressLookup(route.request())) await held;
    await route.continue().catch(() => undefined);
  });
  await freshSettings(page);
  await expect(settings(page).getByRole('listitem')).toHaveCount(everyone.length);
  await page.waitForTimeout(1_500);
  await expect(settings(page).getByRole('listitem').getByRole('link')).toHaveCount(0);
  for (const person of everyone) await expect(row(page, person)).toBeVisible();
  await shot(page, 'pending-plain-names');
  const plain = await layout();
  release();
  await expect(settings(page).getByRole('listitem').getByRole('link')).toHaveCount(everyone.length);
  expect(await layout()).toEqual(plain);
  await page.unroute('**/graphql');

  let failed = 0;
  await page.route('**/graphql', route => {
    if (!isAddressLookup(route.request())) return route.continue();
    failed += 1;
    return route.fulfill({ status: 500, body: 'unavailable' });
  });
  await freshSettings(page);
  await expect.poll(() => failed).toBeGreaterThan(0);
  await page.waitForTimeout(1_500);
  await expect(settings(page).getByRole('listitem')).toHaveCount(everyone.length);
  await expect(settings(page).getByRole('listitem').getByRole('link')).toHaveCount(0);
  await shot(page, 'failed-plain-names');
  await page.unroute('**/graphql');

  await page.route('**/graphql', async route => {
    if (!isAddressLookup(route.request())) return route.continue();
    const response = await route.fetch();
    const body = await response.json();
    const answer = Array.isArray(body) ? body[0] : body;
    answer.data.actors.edges = answer.data.actors.edges.filter((edge: { node: { id: string } }) => edge.node.id !== leaver.id);
    return route.fulfill({ response, json: body });
  });
  await freshSettings(page);
  for (const person of [owner, member, long]) await expect(nameLink(page, person)).toBeVisible();
  await expect(row(page, leaver)).toBeVisible();
  await expect(row(page, leaver).getByRole('link')).toHaveCount(0);
  const tabs = context.pages().length;
  await row(page, leaver).getByText(leaver.name).click();
  await page.waitForTimeout(500);
  expect(context.pages()).toHaveLength(tabs);
  await shot(page, 'one-unresolved-plain-name');
  await page.unroute('**/graphql');
  note('plain names', { pending: 0, failed: 0, failedRequests: failed, missingOne: 'plain, the other three linked', plain });
});

test('in the app the profile opens in the same view', async () => {
  const page = await member.context.newPage();
  page.setDefaultTimeout(20_000);
  await page.addInitScript(() => {
    Object.assign(window, {
      Capacitor: { isNativePlatform: () => true, getPlatform: () => 'ios', isPluginAvailable: () => false, Plugins: {} },
    });
  });
  await page.setViewportSize({ width: 390, height: 844 });
  await freshSettings(page);
  for (const person of everyone) {
    const link = nameLink(page, person);
    await expect(link).toBeVisible();
    expect(await link.getAttribute('target')).toBeNull();
    expect(await link.getAttribute('rel')).toBeNull();
  }
  await shot(page, 'app-mode-dialog');
  const tabs = member.context.pages().length;
  await nameLink(page, owner).click();
  await expect(page).toHaveURL(owner.profile);
  await expect(page.getByRole('heading', { name: owner.name }).first()).toBeVisible({ timeout: 30_000 });
  expect(member.context.pages()).toHaveLength(tabs);
  await shot(page, 'app-mode-profile-same-view');
  note('app', { url: page.url(), tabsBefore: tabs, tabsAfter: member.context.pages().length });
  await page.close();
});

test('availability, status, "(You)" and Remove work as before, and Remove never opens the profile', async () => {
  const { page, context } = owner;
  await freshSettings(page);
  await expect(nameLink(page, long)).toBeVisible();
  await expect(row(page, long).getByText(STATUS)).toBeVisible();
  await expect(row(page, long).getByRole('img', { name: 'Online' })).toBeVisible();
  await expect(row(page, owner).getByText('(You)')).toBeVisible();
  await expect(row(page, owner).getByRole('button')).toHaveCount(0);
  await shot(settings(page), 'dot-status-you-remove');

  const tabs = context.pages().length;
  const address = page.url();
  const confirm = page.getByRole('alertdialog').or(page.getByRole('dialog', { name: 'Remove member?' }));
  const remove = row(page, leaver).getByRole('button', { name: `Remove ${leaver.name}` });
  await remove.click();
  await expect(confirm.getByText('Remove member?')).toBeVisible();
  await shot(page, 'remove-confirmation');
  await confirm.getByRole('button', { name: 'Cancel' }).click();
  await expect(row(page, leaver)).toBeVisible();

  await remove.click();
  await confirm.getByRole('button', { name: 'Remove' }).click();
  await expect(row(page, leaver)).toHaveCount(0);
  await expect(settings(page).getByRole('listitem')).toHaveCount(everyone.length - 1);
  for (const person of [owner, member, long]) await expect(nameLink(page, person)).toBeVisible();
  expect(context.pages()).toHaveLength(tabs);
  expect(page.url()).toBe(address);
  await shot(page, 'after-remove');
  note('remove', { tabs, address, rowsLeft: everyone.length - 1 });
});

test('a very long name is cut inside the dialog, with its focus ring, "(You)" and the buttons in view', async () => {
  const seen: unknown[] = [];
  for (const [viewer, width] of [
    [owner, 1400],
    [long, 1400],
    [owner, 390],
  ] as const) {
    const { page } = viewer;
    await page.setViewportSize({ width, height: 900 });
    await freshSettings(page);
    await expect(nameLink(page, long)).toBeVisible();
    // Tab from the dialog itself, so that the ring is the keyboard one.
    await settings(page).focus();
    let focused = await focusedControl(page);
    for (let i = 0; i < 10 && focused.label !== long.name; i += 1) {
      await page.keyboard.press('Tab');
      focused = await focusedControl(page);
    }
    expect(focused.label).toBe(long.name);
    await shot(page, `long-name-focus-${viewer === owner ? 'owner' : 'own-row'}-${width}`);
    const size = await settings(page).evaluate(el => ({ visible: el.clientWidth, content: el.scrollWidth }));
    seen.push({ viewer: viewer === owner ? 'owner' : 'long-name member', width, ...size, ringClipped: focused.clippedBy.length > 0 });
  }
  note('very long name', seen);
  for (const item of seen as { visible: number; content: number; ringClipped: boolean }[]) {
    expect.soft(item.content, JSON.stringify(item)).toBeLessThanOrEqual(item.visible);
    expect.soft(item.ringClipped, JSON.stringify(item)).toBe(false);
  }
});
