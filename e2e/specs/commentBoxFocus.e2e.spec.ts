import { expect, type Locator, type Page, test } from '@playwright/test';

/**
 * @forge-acceptance
 * Leaving a comment box that holds text, in the dialog of a post: Tab and a click reach the control they aim at.
 *
 * Real key presses and mouse clicks, because a browser moves the focus in steps that jsdom does not have.
 *
 * Headless. Needs a live stack and an account that may add posts, with English as its language:
 *   E2E_PASSWORD (required), E2E_BASE_URL (default http://localhost:3700), E2E_SPACE (default testspace),
 *   E2E_ADMIN_EMAIL, and optional E2E_EVIDENCE_DIR (screenshots).
 */
const BASE = process.env.E2E_BASE_URL ?? 'http://localhost:3700';
const PASSWORD = process.env.E2E_PASSWORD ?? '';
const SPACE = process.env.E2E_SPACE ?? 'testspace';
const ADMIN = process.env.E2E_ADMIN_EMAIL ?? 'admin@alkem.io';
const EVIDENCE = process.env.E2E_EVIDENCE_DIR;

test.use({ actionTimeout: 15_000, locale: 'en-US', viewport: { width: 1400, height: 1000 } });
test.setTimeout(120_000);

const button = (scope: Locator, name: string) => scope.getByRole('button', { name, exact: true });
/** The bordered box around a comment field and its buttons. */
const boxOf = (field: Locator) => field.locator('xpath=ancestor::div[.//button][1]');
// Soft, so that one run lists every control that cannot be reached.
const reached = (control: Locator) => expect.soft(control).toBeFocused({ timeout: 1_000 });
const shot = async (page: Page, name: string) => {
  if (EVIDENCE) await page.screenshot({ path: `${EVIDENCE}/${name}.png` });
};

/** Signs in, adds a post and opens it. Returns the dialog of the post. */
const openNewPost = async (page: Page) => {
  if (!PASSWORD) throw new Error('E2E_PASSWORD is required');
  const title = `Comment focus ${Date.now().toString(36)}`;
  await page.goto(`${BASE}/api/auth/oidc/login?returnTo=%2F${SPACE}`);
  await page.getByRole('textbox', { name: /E-Mail/i }).fill(ADMIN);
  await page.getByLabel(/^Password/).fill(PASSWORD);
  await button(page.locator('body'), 'Sign in').click();
  await button(page.locator('body'), 'Only necessary').click();
  await page.getByRole('button', { name: 'Add Post' }).first().click({ timeout: 60_000 });
  const create = page.getByRole('dialog', { name: 'Create Post' });
  await create.getByRole('textbox', { name: 'Title' }).fill(title);
  await button(create, 'Post').click();
  await page.getByRole('link', { name: `Open ${title}` }).click({ timeout: 60_000 });
  return page.getByRole('dialog', { name: title });
};
const newComment = (dialog: Locator) => dialog.getByRole('textbox', { name: 'Add a comment...' });
const comment = (dialog: Locator, words: string) =>
  dialog.locator('[class~="group/comment"]').filter({ hasText: words });

test('Tab goes through the buttons to Send, and Enter there posts the comment once', async ({ page }) => {
  const dialog = await openNewPost(page);
  const field = newComment(dialog);

  await field.click();
  await page.keyboard.type('Sent with Tab');
  for (const name of ['Add image', 'Mention someone', 'Add reaction', 'Send']) {
    await page.keyboard.press('Tab');
    await reached(button(boxOf(field), name));
    if (name === 'Add image') await shot(page, 'tab-once');
  }
  await shot(page, 'tab-to-send');
  await page.keyboard.press('Enter');
  await expect(comment(dialog, 'Sent with Tab')).toHaveCount(1);
  await expect(field).toHaveValue('');
});

test('a clicked button gets the focus, and Send posts the comment once', async ({ page }) => {
  const dialog = await openNewPost(page);
  const field = newComment(dialog);
  const emoji = button(boxOf(field), 'Add reaction');

  await field.click();
  await page.keyboard.type('Sent with a click');
  // Pressed only, because the picker that the full click opens takes the focus.
  await emoji.hover();
  await page.mouse.down();
  await reached(emoji);
  await shot(page, 'click-button');
  await page.mouse.up();
  await expect(page.locator('[data-radix-popper-content-wrapper]')).toBeVisible();
  await page.keyboard.press('Escape');

  // The press itself still does its work: dragging over the title selects it.
  await field.click();
  const title = dialog.getByRole('heading', { level: 2 }).first();
  const at = await title.boundingBox();
  if (!at) throw new Error('The title of the post is not visible');
  await page.mouse.move(at.x + 2, at.y + at.height / 2);
  await page.mouse.down();
  await page.mouse.move(at.x + 150, at.y + at.height / 2, { steps: 5 });
  await page.mouse.up();
  expect.soft(await page.evaluate(() => String(getSelection()))).toContain('Comment');

  await button(boxOf(field), 'Send').click();
  await expect(comment(dialog, 'Sent with a click')).toHaveCount(1);
  await expect(field).toHaveValue('');
});

test('from the editor of a comment, Tab reaches Save and Cancel, and a click goes to the other field', async ({ page }) => {
  const dialog = await openNewPost(page);
  const field = newComment(dialog);

  await field.click();
  await page.keyboard.type('Sent with the shortcut');
  await page.keyboard.press('Control+Enter');
  await expect(comment(dialog, 'Sent with the shortcut')).toHaveCount(1);

  await button(comment(dialog, 'Sent with the shortcut'), 'Edit').click();
  const editor = dialog.getByRole('textbox', { name: 'Edit comment' });
  await expect(editor).toBeFocused();
  await page.keyboard.type(' and edited');
  for (const name of ['Mention someone', 'Add reaction', 'Save']) {
    await page.keyboard.press('Tab');
    await reached(button(boxOf(editor), name));
  }
  await shot(page, 'tab-to-save');
  await page.keyboard.press('Tab');
  await reached(button(dialog, 'Cancel'));

  await editor.click();
  await field.click();
  await page.keyboard.type('Typed after one click');
  await expect.soft(field).toHaveValue('Typed after one click', { timeout: 1_000 });
  await shot(page, 'click-other-field');
});
