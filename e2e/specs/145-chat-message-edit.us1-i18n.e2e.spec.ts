import { readFileSync } from 'node:fs';
import { dirname, resolve } from 'node:path';
import { fileURLToPath } from 'node:url';
import { type Browser, type BrowserContext, expect, type Locator, type Page, test } from '@playwright/test';

/**
 * @forge-acceptance
 * Editing a chat message, US1-i18n: the edit UI in German (US1-AS1, US1-AS2, US1-AS8).
 *
 * Two signed-in users whose account language is German, in browser contexts with locale de-DE, in a 1:1 chat.
 * The sender sends a message and finds Edit in its menu (the receiver gets no menu), opens edit mode (banner,
 * cancel control, Save control), saves a change, and both see the Edited label; the receiver's time tooltip and
 * screen-reader time carry the German "edited at" text. Every expected string is read from
 * `src/crd/i18n/chat/chat.de.json` and must differ from the English one, so an English fallback fails the walk.
 *
 * The app does not switch the display language from the browser locale (the browser language only drives the offer), so
 * the walk sets each account's language to Deutsch on its settings page first, and restores what it found at the end.
 *
 * Use two accounts that no English-language walk drives at the same time (the account language is per account, not
 * per browser). Locally: two verified Kratos identities created with the phoenix seed's `identity` helper
 * (deploy/local/seed-test-data.sh), e.g. i18n-de-a@dev.alkem.io / i18n-de-b@dev.alkem.io (first names i18n-de-a and
 * i18n-de-b, last name Seed). They need no space membership: a 1:1 can be started with any user.
 *
 * Env: ALKEMIO_BASE_URL (default http://localhost:3000), AUTH_TEST_HARNESS_PASSWORD, E2E_145_DE_SENDER_EMAIL,
 * E2E_145_DE_SENDER_NAME, E2E_145_DE_RECEIVER_EMAIL, E2E_145_DE_RECEIVER_NAME, E2E_145_EVIDENCE_DIR (optional
 * screenshots), E2E_CHROMIUM_EXECUTABLE (optional browser binary). Never runs headed.
 */
const BASE = process.env.ALKEMIO_BASE_URL || 'http://localhost:3000';
const PASSWORD = process.env.AUTH_TEST_HARNESS_PASSWORD || 'change_me';
const SENDER = {
  email: process.env.E2E_145_DE_SENDER_EMAIL || 'i18n-de-a@dev.alkem.io',
  name: process.env.E2E_145_DE_SENDER_NAME || 'i18n-de-a Seed',
};
const RECEIVER = {
  email: process.env.E2E_145_DE_RECEIVER_EMAIL || 'i18n-de-b@dev.alkem.io',
  name: process.env.E2E_145_DE_RECEIVER_NAME || 'i18n-de-b Seed',
};
const EVIDENCE = process.env.E2E_145_EVIDENCE_DIR;

const here = dirname(fileURLToPath(import.meta.url));
const chatJson = (lng: string) =>
  JSON.parse(readFileSync(resolve(here, `../../src/crd/i18n/chat/chat.${lng}.json`), 'utf8'));
const de = chatJson('de');
const en = chatJson('en');
const escapeRe = (s: string) => s.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');

test.use({
  viewport: { width: 1440, height: 900 },
  locale: 'de-DE',
  actionTimeout: 20_000,
  ...(process.env.E2E_CHROMIUM_EXECUTABLE
    ? { launchOptions: { executablePath: process.env.E2E_CHROMIUM_EXECUTABLE } }
    : {}),
});
test.describe.configure({ mode: 'serial' });
test.setTimeout(240_000);

const evidence = async (page: Page, name: string) => {
  if (EVIDENCE) await page.screenshot({ path: `${EVIDENCE}/${name}.png` });
};

/** Waits briefly for an optional element; isVisible() alone does not wait. */
const appears = (locator: Locator, timeout = 8_000) =>
  locator
    .waitFor({ state: 'visible', timeout })
    .then(() => true)
    .catch(() => false);

/** Cookie consent is a fixed region over the chat launcher and composer; answer it with "necessary only". */
const dismissCookies = async (page: Page) => {
  const region = page.getByRole('region', { name: 'Cookies' });
  if (await appears(region)) {
    await region.getByRole('button', { name: /^(Only necessary|Nur notwendige)$/ }).click();
    await expect(region).toBeHidden();
  }
};

/** Signs in through Kratos, entering at the BFF login route (the anonymous language offer can cover the header link). */
const signIn = async (browser: Browser, email: string): Promise<{ context: BrowserContext; page: Page }> => {
  const context = await browser.newContext();
  const page = await context.newPage();
  await page.goto(`${BASE}/api/auth/oidc/login?returnTo=%2Fhome`);
  await page.waitForURL(/login/);
  await page.getByRole('textbox', { name: /E-Mail/i }).fill(email);
  await page.getByLabel(/^(Password|Passwort)/).fill(PASSWORD);
  await page.getByRole('button', { name: /^(Sign in|Anmelden)$/ }).click();
  await page.waitForURL(/\/home/, { timeout: 30_000 });
  await dismissCookies(page);
  return { context, page };
};

/** The signed-in user's settings path, from the dashboard's "My Account" link (/user/<nameID>/settings/account). */
const settingsPath = async (page: Page): Promise<string> => {
  await page.goto(`${BASE}/home`);
  const href = await page.getByRole('link', { name: /^(My Account|Mein Konto)$/ }).getAttribute('href');
  if (!href) throw new Error('no My Account link on the dashboard');
  return href.replace(/\/account$/, '/settings');
};

/**
 * Sets the account's interface language to `option`, which shows as `lang` on <html>. `onChange` gets the option
 * and the language code found before, ahead of the change, so that an undo is registered even when a later step fails.
 */
const setLanguage = async (
  page: Page,
  path: string,
  option: RegExp,
  lang: string,
  onChange?: (before: RegExp, langBefore: string) => void
): Promise<void> => {
  await page.goto(`${BASE}${path}`);
  const select = page.getByRole('combobox', { name: /^(Interface language|Oberflächensprache)$/ });
  const section = page.getByRole('button', { name: /^(Language|Sprache)$/ });
  await expect(section.or(select).first()).toBeVisible();
  if (!(await select.isVisible())) await section.click();
  // The select shows the account language once the current user's settings have loaded.
  await expect(select).toHaveText(/\S/);
  const before = ((await select.textContent()) ?? '').trim();
  if (!option.test(before)) {
    // The options are named in the interface language, so English reads "Englisch" on the way back.
    const undoOption = before === 'English' ? /^Englis(h|ch)$/ : new RegExp(`^${escapeRe(before)}$`);
    onChange?.(undoOption, (await page.locator('html').getAttribute('lang')) ?? 'en');
    await select.click();
    await page.getByRole('option', { name: option }).click();
  }
  await expect(select).toHaveText(option);
  await expect(page.locator('html')).toHaveAttribute('lang', lang);
};

const composer = (page: Page): Locator => page.getByRole('textbox', { name: de.thread.messagePlaceholder });
const messageRow = (page: Page, text: string): Locator =>
  page.locator('[data-chat-message][data-message-id]').filter({ hasText: text });

/** Opens the 1:1 with `name` (not a group that also names them), starting it when it does not exist yet. */
const openDirect = async (page: Page, name: string, mayCreate: boolean) => {
  await page.goto(`${BASE}/home`);
  await dismissCookies(page);
  // The launcher's name also carries its unread hint ("Chat öffnen 1 Sie haben ungelesene Nachrichten").
  await page.getByRole('button', { name: new RegExp(`^${escapeRe(de.launcher.open)}`) }).click();
  const row = page.getByRole('button', { name: new RegExp(`^${escapeRe(name)}(?! (and|und) )`) }).first();
  if (await appears(row, mayCreate ? 8_000 : 30_000)) {
    await row.click();
  } else if (mayCreate) {
    await page.getByRole('button', { name: de.list.newMessage, exact: true }).click();
    const dialog = page.getByRole('dialog', { name: de.newChat.title });
    await dialog.getByRole('textbox', { name: de.newChat.searchPlaceholder }).fill(name.split(' ')[0]);
    await dialog.getByRole('button', { name: new RegExp(escapeRe(name)) }).first().click();
    await dialog.getByRole('button', { name: de.newChat.create, exact: true }).click();
  } else {
    throw new Error(`no 1:1 with ${name} in the conversation list`);
  }
  await expect(composer(page)).toBeVisible();
};

test('US1-i18n: Edit, the editing banner, Save and the Edited label show the German strings', async ({ browser }) => {
  // Every string the walk asserts is translated (not the English fallback).
  for (const key of ['action', 'editing', 'cancel', 'save', 'edited']) expect(de.edit[key]).not.toBe(en.edit[key]);
  expect(de.thread.messageOptions).not.toBe(en.thread.messageOptions);
  expect(de.edit.editedAt).toContain('{{time}}');
  const editedAtDe = de.edit.editedAt.split('{{time}}')[0];
  const editedAtEn = en.edit.editedAt.split('{{time}}')[0];

  const sender = await signIn(browser, SENDER.email);
  const receiver = await signIn(browser, RECEIVER.email);
  const restore: Array<() => Promise<unknown>> = [];
  try {
    for (const user of [sender, receiver]) {
      const path = await settingsPath(user.page);
      // The account's own language comes back, whatever it was.
      await setLanguage(user.page, path, /^Deutsch$/, 'de', (before, langBefore) =>
        restore.push(() => setLanguage(user.page, path, before, langBefore))
      );
    }

    const stamp = Date.now().toString(36);
    const original = `Halo Team ${stamp}`;
    const edited = `Hallo Team ${stamp}`;

    await openDirect(sender.page, RECEIVER.name, true);
    await composer(sender.page).fill(original);
    await composer(sender.page).press('Enter');
    const own = messageRow(sender.page, original);
    await expect(own).toBeVisible();

    await openDirect(receiver.page, SENDER.name, false);
    const theirs = messageRow(receiver.page, original);
    await expect(theirs).toBeVisible();

    // US1-AS1: my own message's menu and its Edit are named in German; the receiver gets no menu on it.
    await own.getByText(original, { exact: true }).hover();
    await own.getByRole('button', { name: de.thread.messageOptions, exact: true }).click();
    const editItem = sender.page.getByRole('menuitem', { name: de.edit.action, exact: true });
    await expect(editItem).toBeVisible();
    await expect(sender.page.getByRole('menuitem', { name: en.edit.action, exact: true })).toHaveCount(0);
    await evidence(sender.page, 'us1-i18n-as1-sender-edit-action-de');
    await theirs.getByText(original, { exact: true }).hover();
    await expect(theirs.getByRole('button', { name: de.reply.action, exact: true })).toBeVisible();
    await expect(theirs.getByRole('button', { name: de.thread.messageOptions, exact: true })).toHaveCount(0);
    await evidence(receiver.page, 'us1-i18n-as1-receiver-no-edit-de');

    // US1-AS2: edit mode — the banner text, its cancel control and the Save control are German.
    await editItem.click();
    const banner = sender.page.getByTestId('chat-edit-banner');
    await expect(banner).toContainText(de.edit.editing);
    await expect(banner).not.toContainText(en.edit.editing);
    await expect(banner.getByRole('button', { name: de.edit.cancel, exact: true })).toBeVisible();
    await expect(composer(sender.page)).toHaveValue(original);
    const save = sender.page.getByRole('button', { name: de.edit.save, exact: true });
    await expect(save).toBeVisible();
    await expect(save).toHaveAttribute('title', de.edit.save);
    await expect(save.locator('svg.lucide-check')).toHaveCount(1);
    await expect(sender.page.getByRole('button', { name: en.edit.save, exact: true })).toHaveCount(0);
    await evidence(sender.page, 'us1-i18n-as2-sender-edit-mode-de');

    // US1-AS3/AS8: save; both views show the new text with the German Edited label.
    await composer(sender.page).fill(edited);
    await composer(sender.page).press('Enter');
    await expect(banner).toHaveCount(0);
    const ownEdited = messageRow(sender.page, edited);
    await expect(ownEdited.getByText(de.edit.edited, { exact: true })).toBeVisible();
    await expect(ownEdited.getByText(en.edit.edited, { exact: true })).toHaveCount(0);
    await evidence(sender.page, 'us1-i18n-as3-sender-edited-de');

    // The receiver, without reloading: new text, German label, and the edit time in German in the one time surface.
    const theirsEdited = messageRow(receiver.page, edited);
    await expect(theirsEdited.getByText(de.edit.edited, { exact: true })).toBeVisible();
    await expect(receiver.page.getByText(original, { exact: true })).toHaveCount(0);
    await expect(theirsEdited.locator(':scope > .sr-only')).toContainText(editedAtDe);
    await theirsEdited.getByText(edited, { exact: true }).hover();
    const tooltip = receiver.page.getByRole('tooltip');
    await expect(tooltip).toBeVisible();
    await expect(tooltip).toContainText(editedAtDe);
    await expect(tooltip).not.toContainText(editedAtEn);
    await evidence(receiver.page, 'us1-i18n-as8-receiver-edited-tooltip-de');
  } finally {
    for (const undo of restore) {
      await undo().catch(error => console.error('US1-i18n: the account language was not restored', error));
    }
    await sender.context.close();
    await receiver.context.close();
  }
});
