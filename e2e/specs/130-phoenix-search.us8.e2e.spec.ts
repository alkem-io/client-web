import { type Browser, type BrowserContext, expect, type Locator, type Page, test } from '@playwright/test';

/**
 * @forge-acceptance
 * Acceptance walk: the client's search works against the Go server.
 *
 * Walks the seven acceptance scenarios (AS1..AS7) as a signed-in member of the isolated Phoenix stack: the global
 * search overlay, the flow-state search widget of a space tab, and the spaces explorer. AS7 needs the stack started with search off
 * (`stack.sh up --no-search`) and runs only when SEARCH_OFF=1; every other scenario needs search on.
 *
 * Fixture (seeded once per stack by this walk's fixture; names come from the env so a re-seed can rename them):
 *  - a PUBLIC space `QSR_SPACE` (default `quasar-public`, "Quasar Public Commons") holding, on its Home tab, the
 *    callouts "Quasar Callout Alpha" (tags alphatag, sharedtag; response "Quasar Response Alpha"), "Plain Callout Beta"
 *    (tags betatag, sharedtag; response "Zephyrine Response" — the only place the word Zephyrine occurs), a whiteboard
 *    callout, a tagged post and seven "Quasar Pentad Callout N"; a Community-tab callout tagged alphatag;
 *  - a second space "Quasar Second Space" (+ subspace), a private space "Quasar Private Vault" holding "Quasar Vault
 *    Callout", and an unpublished "Quasar Draft Callout" — the member may read none of the last two's content;
 *  - the member (QSR_EMAIL / QSR_PASSWORD, default quasar.walker@example.test) is a user named "Quasar Walker";
 *    an organization "Quasar Guild" (handle quasar-guild) exists; "Quasar Second Space" is PUBLIC like "Quasar Public Commons",
 *    the private vault is not.
 *
 * Env: E2E_BASE_URL (default http://localhost:15400), QSR_EMAIL, QSR_PASSWORD (required), SEARCH_OFF, E2E_EVIDENCE_DIR
 * (optional screenshots), E2E_CHROMIUM_EXECUTABLE (optional browser binary). Never runs headed.
 */
const BASE = process.env.E2E_BASE_URL ?? 'http://localhost:15400';
const SPACE_NAMEID = process.env.QSR_SPACE ?? 'quasar-public';
const EMAIL = process.env.QSR_EMAIL ?? 'quasar.walker@example.test';
const PASSWORD = process.env.QSR_PASSWORD ?? '';
const EVIDENCE = process.env.E2E_EVIDENCE_DIR;
const SEARCH_OFF = process.env.SEARCH_OFF === '1';

test.use({
  viewport: { width: 1400, height: 1000 },
  ...(process.env.E2E_CHROMIUM_EXECUTABLE
    ? { launchOptions: { executablePath: process.env.E2E_CHROMIUM_EXECUTABLE } }
    : {}),
});
test.describe.configure({ mode: 'serial' });

let context: BrowserContext;
let page: Page;

const evidence = async (name: string) => {
  if (EVIDENCE) await page.screenshot({ path: `${EVIDENCE}/${name}.png` });
};

type GraphqlCall = { operationName: string; variables: Record<string, any>; errorCodes: string[] };

/** Records the GraphQL calls of one operation made by the page (request body + the codes of the response's errors). */
const recordOperation = (target: Page, operation: string): GraphqlCall[] => {
  const calls: GraphqlCall[] = [];
  target.on('response', async response => {
    if (!response.url().includes('graphql')) return;
    let body: Pick<GraphqlCall, 'operationName' | 'variables'> | null;
    try {
      body = response.request().postDataJSON();
    } catch {
      return;
    }
    if (body?.operationName !== operation) return;
    const answer = await response.json().catch(() => ({}));
    calls.push({
      operationName: body.operationName,
      variables: body.variables ?? {},
      errorCodes: (answer.errors ?? []).map((e: any) => e.extensions?.code),
    });
  });
  return calls;
};

const signIn = async (browser: Browser) => {
  context = await browser.newContext();
  page = await context.newPage();
  await page.goto(`${BASE}/`);
  await page
    .getByRole('button', { name: /only necessary/i })
    .click({ timeout: 3000 })
    .catch(() => {});
  await page
    .getByRole('link', { name: /log in/i })
    .first()
    .click();
  await page
    .getByLabel(/e-?mail|identifier/i)
    .first()
    .fill(EMAIL);
  await page.locator('input[type=password]').first().fill(PASSWORD);
  await page
    .getByRole('button', { name: /log in|sign in|continue/i })
    .first()
    .click();
  await expect(page.getByRole('button', { name: /search/i }).first()).toBeVisible({ timeout: 30_000 });
};

const overlay = () => page.getByRole('dialog', { name: 'Platform Search' });

const openOverlay = async (url: string, terms: string[]) => {
  await page.goto(url);
  await page
    .getByRole('button', { name: /^search$/i })
    .first()
    .click();
  const input = overlay().getByRole('textbox', { name: 'Search input' });
  for (const term of terms) {
    await input.fill(term);
    await input.press('Enter');
  }
  await expect(overlay().getByText(/results found/).first()).toBeVisible();
};

const section = (name: 'Spaces' | 'Posts' | 'Responses' | 'Users' | 'Organisations'): Locator =>
  overlay().getByRole('region', { name: `${name} results` });

const feedTitles = (): Locator => page.getByRole('main').locator('h3');

test.beforeAll(async ({ browser }) => {
  test.skip(!PASSWORD, 'QSR_PASSWORD is required');
  await signIn(browser);
});

test.afterAll(async () => {
  await context?.close();
});

test.describe('search on', () => {
  test.skip(SEARCH_OFF, 'search is off on this stack');

  test('US8-AS1 — the sections show what the member may read; each opens its entity', async () => {
    await openOverlay(`${BASE}/home`, ['Quasar']);
    await expect(overlay().getByRole('navigation', { name: 'Result categories' })).toBeVisible();
    await expect(section('Spaces').getByRole('heading', { name: 'Quasar Public Commons' })).toBeVisible();
    await expect(section('Posts').getByRole('heading', { name: 'Quasar Community Callout' })).toBeVisible();
    await expect(section('Responses').getByRole('heading', { name: 'Quasar Response Alpha' })).toBeVisible();
    await expect(section('Users').getByRole('heading', { name: 'Quasar Walker' })).toBeVisible();
    await expect(section('Organisations').getByRole('heading', { name: 'Quasar Guild' })).toBeVisible();
    // the private space's face is readable (a Spaces hit); a callout of another readable space is found by its own word
    await expect(section('Spaces').getByRole('heading', { name: 'Quasar Private Vault' })).toBeVisible();
    await evidence('US8-AS1');

    // each card opens its entity
    await page.getByRole('button', { name: 'Quasar Walker' }).click();
    await expect(page).toHaveURL(/\/user\/quasar-walker$/);
    await expect(page.getByRole('heading', { level: 1, name: 'Quasar Walker' })).toBeVisible();

    await openOverlay(`${BASE}/home`, ['Alpha']);
    await page.getByRole('button', { name: 'Quasar Callout Alpha' }).click();
    await expect(page).toHaveURL(`${BASE}/${SPACE_NAMEID}/collaboration/quasar-callout-alpha`);
    await expect(page.getByRole('heading', { level: 1, name: 'Quasar Callout Alpha' })).toBeVisible();

    await openOverlay(`${BASE}/home`, ['Alpha']);
    await page.getByRole('button', { name: 'Quasar Response Alpha' }).click();
    await expect(page).toHaveURL(/\/quasar-callout-alpha\/posts\/quasar-response-alpha$/);

    await openOverlay(`${BASE}/home`, ['Quasar']);
    await section('Spaces')
      .getByRole('link')
      .filter({ has: page.getByRole('heading', { name: 'Quasar Public Commons', exact: true }) })
      .click();
    await expect(page).toHaveURL(new RegExp(`/${SPACE_NAMEID}$`));
    await expect(page.getByRole('heading', { level: 1, name: /Quasar Public Commons/ })).toBeVisible();

    // The organization card navigates to the organization's own URL. That page's profile read is served by a later
    // Phoenix work package (NativeOrganizationProfile answers UNAVAILABLE at this head), so only the target is asserted.
    await openOverlay(`${BASE}/home`, ['Quasar']);
    await page.getByRole('button', { name: 'Quasar Guild' }).click();
    await expect(page).toHaveURL(/\/organization\/quasar-guild$/);

    await openOverlay(`${BASE}/home`, ['Second']);
    await expect(section('Posts').getByRole('heading', { name: 'Quasar Second Callout' })).toBeVisible();

    // what the member may not read is absent: the draft and the private space's content (each searched by its own word)
    await openOverlay(`${BASE}/home`, ['Draft']);
    await expect(overlay().getByRole('heading', { name: /Draft Callout|Draft Response/ })).toHaveCount(0);
    await evidence('US8-AS1-draft-absent');
    await openOverlay(`${BASE}/home`, ['Vault']);
    await expect(section('Spaces').getByRole('heading', { name: 'Quasar Private Vault' })).toBeVisible();
    await expect(overlay().getByRole('heading', { name: /Vault Callout|Vault Response/ })).toHaveCount(0);
    await evidence('US8-AS1-vault-content-absent');
  });

  test('US8-AS2 — scrolling the Posts section loads the next results without repeats and stops at the last', async () => {
    const calls = recordOperation(page, 'SearchOverlay');
    await openOverlay(`${BASE}/home`, ['Pentad']);
    const titles = section('Posts').getByRole('heading', { level: 4 });
    await expect(titles).toHaveCount(4);
    await section('Posts').getByRole('listitem').last().scrollIntoViewIfNeeded();
    await expect(titles).toHaveCount(7);
    const all = await titles.allTextContents();
    expect(new Set(all).size).toBe(all.length);
    await section('Posts').getByRole('listitem').last().scrollIntoViewIfNeeded();
    await evidence('US8-AS2');
    // one first page and one cursor page; the answer to the last page carried no cursor, so nothing more is asked
    await expect.poll(() => calls.filter(c => c.variables.input.cursors).length).toBe(1);
    expect(calls.filter(c => c.variables.input.cursors)).toHaveLength(1);
    expect(calls.every(c => c.errorCodes.length === 0)).toBe(true);
  });

  test('US8-AS3 — "this space" sends scope, "entire platform" does not', async () => {
    const calls = recordOperation(page, 'SearchOverlay');
    await page.goto(`${BASE}/${SPACE_NAMEID}`);
    await expect(page.getByRole('heading', { level: 1, name: /Quasar Public Commons/ })).toBeVisible();
    await page
      .getByRole('button', { name: /^search$/i })
      .first()
      .click();
    await expect(overlay().getByRole('button', { name: /Change search scope/ })).toContainText('Quasar Public Commons');
    const input = overlay().getByRole('textbox', { name: 'Search input' });
    await input.fill('Quasar');
    await input.press('Enter');
    await expect(overlay().getByText(/results found/)).toBeVisible();
    await expect(section('Spaces').getByRole('heading', { name: 'Quasar Public Subspace' })).toBeVisible();
    await expect(section('Spaces').getByRole('heading', { name: 'Quasar Second Space' })).toHaveCount(0);
    await expect(section('Posts').getByRole('heading', { name: 'Quasar Second Callout' })).toHaveCount(0);
    expect(calls.at(-1)?.variables.input.scope).toBeTruthy();
    await evidence('US8-AS3-first');

    await overlay().getByRole('button', { name: /Change search scope/ }).click();
    await page.getByRole('menuitem', { name: 'Entire platform' }).click();
    await expect(section('Spaces').getByRole('heading', { name: 'Quasar Second Space' })).toBeVisible();
    await expect(section('Posts').getByRole('heading', { name: 'Quasar Second Callout' })).toBeVisible();
    expect(calls.at(-1)?.variables.input).not.toHaveProperty('scope');
    await evidence('US8-AS3');
  });

  test('US8-AS4 — the widget shows the callout whose response holds the word once; clearing restores the feed', async () => {
    const calls = recordOperation(page, 'FlowStateSearch');
    await page.goto(`${BASE}/${SPACE_NAMEID}`);
    await expect(feedTitles().filter({ hasText: 'Quasar Pentad Callout 7' })).toHaveCount(1);
    const box = page.getByRole('searchbox', { name: 'Search posts' });
    await box.fill('Zephyrine');
    await expect(feedTitles().filter({ hasText: 'Plain Callout Beta' })).toHaveCount(1);
    await expect(feedTitles().filter({ hasText: 'Quasar Pentad Callout 7' })).toHaveCount(0);
    await evidence('US8-AS4');
    await box.fill('');
    await expect(feedTitles().filter({ hasText: 'Quasar Pentad Callout 7' })).toHaveCount(1);
    await expect(feedTitles().filter({ hasText: 'Plain Callout Beta' })).toHaveCount(0);
    await evidence('US8-AS4-cleared');
    expect(calls).toHaveLength(1);
    expect(calls[0].variables.input.terms).toEqual(['Zephyrine']);
  });

  test('US8-AS5 — selecting a tag chip shows only the tab’s callouts with that tag', async () => {
    await page.goto(`${BASE}/${SPACE_NAMEID}`);
    await expect(feedTitles().filter({ hasText: 'Quasar Pentad Callout 7' })).toHaveCount(1);
    await page.getByRole('button', { name: 'alphatag', exact: true }).click();
    await expect(feedTitles().filter({ hasText: 'Quasar Callout Alpha' })).toHaveCount(1);
    await expect(feedTitles().filter({ hasText: 'Quasar Tagged Post' })).toHaveCount(1);
    await expect(feedTitles().filter({ hasText: 'Plain Callout Beta' })).toHaveCount(0);
    await expect(feedTitles().filter({ hasText: 'Quasar Pentad Callout 7' })).toHaveCount(0);
    await evidence('US8-AS5');
    // on the Community tab the same tag matches only that tab's callout
    await page.getByRole('tab', { name: 'Community' }).click();
    await page.getByRole('button', { name: 'alphatag', exact: true }).click();
    await expect(feedTitles().filter({ hasText: 'Quasar Community Callout' })).toHaveCount(1);
    await expect(feedTitles().filter({ hasText: 'Quasar Callout Alpha' })).toHaveCount(0);
    await evidence('US8-AS5-community');
  });

  test('US8-AS6 — the spaces explorer finds a space by name, filters by type and scrolls', async () => {
    const calls = recordOperation(page, 'NativeSpaceExplorerSearch');
    await page.goto(`${BASE}/spaces`);
    await expect(page.getByRole('heading', { name: 'Explore Spaces' })).toBeVisible();
    const names = page.getByRole('list', { name: 'spaces' }).locator('h3');
    const box = page.getByRole('textbox', { name: 'Search spaces...' });
    await box.fill('Second');
    await box.press('Enter');
    await expect(names.filter({ hasText: 'Quasar Second Space' })).toHaveCount(1);
    await expect(names.filter({ hasText: 'Quasar Second Subspace' })).toHaveCount(1);
    await evidence('US8-AS6-search');

    await page.getByRole('button', { name: /^Filters/ }).click();
    await page.getByRole('menuitemcheckbox', { name: 'Subspaces only', exact: true }).click();
    await expect(names).toHaveCount(1);
    await expect(names.first()).toHaveText('Quasar Second Subspace');
    await page.getByRole('button', { name: /^Filters/ }).click();
    await page.getByRole('menuitemcheckbox', { name: 'Spaces only', exact: true }).click();
    await expect(names.filter({ hasText: 'Quasar Second Subspace' })).toHaveCount(0);
    await expect(names.filter({ hasText: 'Quasar Second Space' })).toHaveCount(1);
    await evidence('US8-AS6');

    await page.getByRole('button', { name: /^Filters/ }).click();
    await page.getByRole('menuitemcheckbox', { name: 'All types', exact: true }).click();
    for (const term of ['Quasar', 'Public']) {
      await box.fill(term);
      await box.press('Enter');
    }
    await expect(names.first()).toBeVisible();
    await expect.poll(async () => names.count()).toBeGreaterThan(0);
    const firstPage = await names.count();
    await page.evaluate(() => window.scrollTo(0, document.body.scrollHeight));
    await expect.poll(async () => names.count()).toBeGreaterThan(firstPage);
    const all = await names.allTextContents();
    expect(new Set(all).size).toBe(all.length);
    expect(calls.every(c => c.errorCodes.length === 0)).toBe(true);
  });
});

test.describe('search off', () => {
  test.skip(!SEARCH_OFF, 'run against `stack.sh up --no-search` with SEARCH_OFF=1');

  test('US8-AS7 — each screen shows its not-available notice once and repeats no request', async () => {
    const overlayCalls = recordOperation(page, 'SearchOverlay');
    const widgetCalls = recordOperation(page, 'FlowStateSearch');
    const explorerCalls = recordOperation(page, 'NativeSpaceExplorerSearch');

    await openOverlayRefused();
    await expect(overlay().getByRole('alert')).toHaveText('This action is not available yet.');
    await expect(overlay().getByRole('alert')).toHaveCount(1);
    await evidence('US8-AS7-overlay');

    await page.goto(`${BASE}/${SPACE_NAMEID}`);
    await expect(page.getByRole('heading', { level: 1, name: /Quasar Public Commons/ })).toBeVisible();
    await page.getByRole('searchbox', { name: 'Search posts' }).fill('Zephyrine');
    await expect(page.getByText('Search is not available yet.')).toHaveCount(1);
    await evidence('US8-AS7-widget');

    await page.goto(`${BASE}/spaces`);
    await expect(page.getByRole('heading', { name: 'Explore Spaces' })).toBeVisible();
    const box = page.getByRole('textbox', { name: 'Search spaces...' });
    await box.fill('Second');
    await box.press('Enter');
    await expect(page.getByText('This content is not available yet.')).toHaveCount(1);
    await expect(page.getByText('Oops!')).toHaveCount(0);
    await evidence('US8-AS7-explorer');

    // each refusal arrived as UNAVAILABLE exactly once: nothing retried it
    for (const calls of [overlayCalls, widgetCalls, explorerCalls]) {
      await expect.poll(() => calls.length).toBe(1);
      expect(calls[0].errorCodes).toEqual(['UNAVAILABLE']);
    }
  });
});

async function openOverlayRefused() {
  await page.goto(`${BASE}/home`);
  await page
    .getByRole('button', { name: /^search$/i })
    .first()
    .click();
  const input = overlay().getByRole('textbox', { name: 'Search input' });
  await input.fill('Quasar');
  await input.press('Enter');
  await expect(overlay().getByRole('alert')).toBeVisible();
}
