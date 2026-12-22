import { mkdirSync } from 'node:fs';
import { join } from 'node:path';
import { type Browser, type BrowserContext, expect, type Locator, type Page, test } from '@playwright/test';

/**
 * Editing your own comment on the surfaces beside a post's own discussion: a response, a forum discussion and a
 * calendar event.
 *
 * Self-seeding through the UI, with a per-run tag: the space admin creates a post that collects responses and a
 * calendar event; the author, an ordinary member, adds the response and the forum discussion. On each surface the
 * author then writes a comment and a reply and corrects both, while a second member has the same comments open.
 *
 * Env (the account defaults match server-go deploy/local/seed-test-data.sh):
 *   ALKEMIO_BASE_URL             the stack's gateway                 (default http://localhost:3000)
 *   AUTH_TEST_HARNESS_PASSWORD   shared password of the accounts     (required)
 *   E2E_SPACE_URL                path of the seeded space            (default /testspace)
 *   E2E_ADMIN_EMAIL              an admin of that space              (default admin@alkem.io)
 *   E2E_AUTHOR_EMAIL             a member of it, writes the comments (default seed-0002@dev.alkem.io)
 *   E2E_VIEWER_EMAIL             another member, watches             (default seed-0003@dev.alkem.io)
 *   E2E_EVIDENCE_DIR             when set, screenshots go here
 *   E2E_CHROMIUM_EXECUTABLE      optional browser binary
 */
const BASE = process.env.ALKEMIO_BASE_URL || 'http://localhost:3000';
const PASSWORD = process.env.AUTH_TEST_HARNESS_PASSWORD || '';
const SPACE = process.env.E2E_SPACE_URL || '/testspace';
const ADMIN = process.env.E2E_ADMIN_EMAIL || 'admin@alkem.io';
const AUTHOR = process.env.E2E_AUTHOR_EMAIL || 'seed-0002@dev.alkem.io';
const VIEWER = process.env.E2E_VIEWER_EMAIL || 'seed-0003@dev.alkem.io';
const EVIDENCE = process.env.E2E_EVIDENCE_DIR || '';
const TAG = Date.now().toString(36);

const BOARD = `Board ${TAG}`;
const RESPONSE = `Answer ${TAG}`;
const DISCUSSION = `Talk ${TAG}`;
const EVENT = `Event ${TAG}`;

type Session = { context: BrowserContext; page: Page };

test.use({
  ...(process.env.E2E_CHROMIUM_EXECUTABLE
    ? { launchOptions: { executablePath: process.env.E2E_CHROMIUM_EXECUTABLE } }
    : {}),
});
test.describe.configure({ mode: 'serial' });

const shot = async (page: Page, name: string) => {
  if (!EVIDENCE) return;
  // The last reply, so that the whole thread is in the picture. Retried: a comment just sent is drawn again.
  await expect(() =>
    page
      .getByText(/^A rep/)
      .last()
      .scrollIntoViewIfNeeded({ timeout: 2_000 })
  ).toPass();
  mkdirSync(EVIDENCE, { recursive: true });
  await page.screenshot({ path: join(EVIDENCE, `${name}.png`) });
};

const signIn = async (browser: Browser, email: string): Promise<Session> => {
  const context = await browser.newContext({ viewport: { width: 1400, height: 1000 }, locale: 'en-US' });
  const page = await context.newPage();
  page.setDefaultTimeout(30_000);
  await page.goto(BASE);
  // The cookie banner hides the page from the accessibility tree until it is answered.
  await page.getByRole('button', { name: 'Only necessary', exact: true }).click();
  await page
    .getByRole('link', { name: /log ?in|sign ?in/i })
    .first()
    .click();
  await page.getByRole('textbox', { name: /E-Mail/i }).fill(email);
  await page.getByLabel(/^Password/).fill(PASSWORD);
  await page.getByRole('button', { name: 'Sign in', exact: true }).click();
  await page.waitForURL(/home/);
  await expect(page.getByRole('button', { name: 'Notifications' })).toBeVisible();
  return { context, page };
};

const composer = (page: Page) => page.getByRole('textbox', { name: 'Add a comment...' });

/** The innermost list item that shows the text: one comment, or one reply without the comment above it. */
const commentWith = (page: Page, text: string): Locator =>
  page.getByRole('listitem').filter({ hasText: text }).last();

/**
 * The label is found by its accessible name, which says when the comment was edited. A comment's own label comes
 * before those of its replies.
 */
const editedLabel = (comment: Locator) => comment.getByRole('button', { name: /^Edited .*(second|minute|now)/ });

/** The dialog's formatted text field. It is shown before it can be typed in, hence the attribute. */
const richText = (dialog: Locator) => dialog.locator('[contenteditable="true"]');

const openResponse = async (page: Page) => {
  await page.goto(`${BASE}${SPACE}`);
  await page.getByRole('heading', { name: BOARD }).getByRole('link').click();
  const dialog = page.getByRole('dialog', { name: BOARD });
  await dialog.getByRole('button', { name: new RegExp(`^${RESPONSE}`) }).click();
  await expect(dialog.getByRole('region', { name: 'Selected contribution preview' })).toContainText(RESPONSE);
  await expect(composer(page)).toBeVisible();
};

const openDiscussion = async (page: Page) => {
  await page.goto(`${BASE}/forum/discussion/talk-${TAG}`);
  await expect(page.getByRole('heading', { name: DISCUSSION })).toBeVisible();
  await expect(composer(page)).toBeVisible();
};

const openEvent = async (page: Page) => {
  await page.goto(`${BASE}${SPACE}/calendar/event-${TAG}`);
  await expect(page.getByRole('heading', { name: EVENT })).toBeVisible();
  await expect(composer(page)).toBeVisible();
};

const send = async (page: Page, field: Locator, text: string) => {
  await field.fill(text);
  await field.press('Enter');
  await expect(commentWith(page, text).getByRole('button', { name: 'Delete', exact: true })).toBeVisible();
};

const expectEditBesideDelete = async (comment: Locator) => {
  const edit = comment.getByRole('button', { name: 'Edit', exact: true }).first();
  await expect(edit).toBeVisible();
  await expect(edit.locator('xpath=following-sibling::button[1]')).toHaveText('Delete');
};

/** Corrects a text through the inline editor. */
const editText = async (page: Page, from: string, to: string) => {
  await commentWith(page, from).getByRole('button', { name: 'Edit', exact: true }).first().click();
  const editor = page.getByRole('textbox', { name: 'Edit comment' });
  await expect(editor).toHaveValue(from);
  await editor.fill(to);
  await page.getByRole('button', { name: 'Save', exact: true }).click();
  await expect(editor).toHaveCount(0);
};

const expectEdited = async (page: Page, from: string, to: string) => {
  await expect(page.getByText(to, { exact: true })).toBeVisible();
  await expect(page.getByText(from, { exact: true })).toHaveCount(0);
  await expect(editedLabel(commentWith(page, to)).first()).toHaveText('Edited');
};

/** The time shows when the pointer is on the label. */
const expectEditTime = async (page: Page, text: string) => {
  const label = editedLabel(commentWith(page, text)).first();
  const tooltip = page.getByRole('tooltip');
  await label.scrollIntoViewIfNeeded();
  await label.hover();
  await expect(tooltip).toHaveText(/^Edited .*(second|minute|now)/);
};

/** The time also shows when the label is reached with the keyboard. */
const expectEditTimeByKeyboard = async (page: Page, text: string) => {
  const label = editedLabel(commentWith(page, text)).first();
  // Moved in steps, as a hand does: a tooltip closes on the movement away from it, not on a single jump.
  await page.mouse.move(0, 0, { steps: 15 });
  await expect(page.getByRole('tooltip')).toHaveCount(0);
  // Focus lands on the control before the label, then Tab moves on to the label itself.
  await label.focus();
  await page.keyboard.press('Shift+Tab');
  await expect(label).not.toBeFocused();
  await page.keyboard.press('Tab');
  await expect(label).toBeFocused();
  await expect(page.getByRole('tooltip')).toHaveText(/^Edited .*(second|minute|now)/);
};

test.describe('editing your own comment on a response, a forum discussion and a calendar event', () => {
  test.skip(!PASSWORD, 'Set AUTH_TEST_HARNESS_PASSWORD and run against a local stack.');
  test.setTimeout(180_000);

  let author: Session;
  let viewer: Session;

  test.beforeAll(async ({ browser }) => {
    test.setTimeout(240_000);
    const admin = await signIn(browser, ADMIN);
    author = await signIn(browser, AUTHOR);
    viewer = await signIn(browser, VIEWER);

    await admin.page.goto(`${BASE}${SPACE}`);
    await admin.page.getByRole('button', { name: 'Add Post' }).first().click();
    const post = admin.page.getByRole('dialog', { name: 'Create Post' });
    await post.getByRole('textbox', { name: 'Title' }).fill(BOARD);
    await post.getByRole('radio', { name: 'Posts' }).click();
    await post.getByRole('button', { name: 'Post', exact: true }).click();
    await expect(post).toBeHidden();

    await admin.page.goto(`${BASE}${SPACE}/calendar?new=1`);
    const event = admin.page.getByRole('dialog', { name: 'Add event' });
    await event.getByRole('textbox', { name: 'Title' }).fill(EVENT);
    await event.getByRole('combobox', { name: 'Type' }).click();
    await admin.page.getByRole('option').first().click();
    await richText(event).fill('An event to comment on');
    await event.getByRole('button', { name: 'Save' }).click();
    await admin.page.waitForURL(new RegExp(`/calendar/event-${TAG}`));
    await admin.context.close();

    await author.page.goto(`${BASE}${SPACE}`);
    await author.page.getByRole('heading', { name: BOARD }).getByRole('link').click();
    await author.page.getByRole('dialog', { name: BOARD }).getByRole('button', { name: 'Add Post' }).click();
    const response = author.page.getByRole('dialog', { name: 'Create Post' });
    await response.getByRole('textbox', { name: 'Title' }).fill(RESPONSE);
    await richText(response).fill('A response to comment on');
    await response.getByRole('button', { name: 'Post', exact: true }).click();
    await expect(response).toBeHidden();

    await author.page.goto(`${BASE}/forum?dialog=new`);
    const discussion = author.page.getByRole('dialog', { name: 'Create Discussion' });
    await discussion.getByRole('textbox', { name: 'Title' }).fill(DISCUSSION);
    await discussion.getByRole('combobox', { name: 'Category *' }).click();
    await author.page.getByRole('option').first().click();
    await richText(discussion).fill('A discussion to comment on');
    await discussion.getByRole('button', { name: 'Create Discussion', exact: true }).click();
    await author.page.waitForURL(new RegExp(`/forum/discussion/talk-${TAG}`));
  });

  test.afterAll(async () => {
    await author?.context.close();
    await viewer?.context.close();
  });

  for (const surface of [
    { name: 'response', open: openResponse },
    { name: 'forum', open: openDiscussion },
    { name: 'event', open: openEvent },
  ]) {
    test(`${surface.name}: the author corrects a comment and a reply, and everyone sees it`, async () => {
      const comment = { from: `First coment on ${surface.name}`, to: `First comment on ${surface.name}, corrected` };
      const reply = { from: `A repply on ${surface.name}`, to: `A reply on ${surface.name}, corrected` };

      await test.step('the author has Edit beside Delete on their comment and reply', async () => {
        await surface.open(author.page);
        await send(author.page, composer(author.page), comment.from);
        await commentWith(author.page, comment.from).getByRole('button', { name: 'Reply', exact: true }).click();
        await send(author.page, commentWith(author.page, comment.from).getByRole('textbox'), reply.from);
        await expectEditBesideDelete(commentWith(author.page, comment.from));
        await expectEditBesideDelete(commentWith(author.page, reply.from));
        await expect(editedLabel(author.page.locator('body'))).toHaveCount(0);
        await shot(author.page, `us2-${surface.name}-ac1-author-edit-beside-delete`);
      });

      await test.step('the author and an open viewer see the new texts, still there after a reload', async () => {
        await surface.open(viewer.page);
        await expect(viewer.page.getByText(comment.from, { exact: true })).toBeVisible();
        await expect(viewer.page.getByText(reply.from, { exact: true })).toBeVisible();
        await expect(editedLabel(viewer.page.locator('body'))).toHaveCount(0);
        await shot(viewer.page, `us2-${surface.name}-ac5-viewer-before`);
        let viewerNavigated = false;
        const noteNavigation = () => {
          viewerNavigated = true;
        };
        viewer.page.on('domcontentloaded', noteNavigation);

        await editText(author.page, comment.from, comment.to);
        await expectEdited(author.page, comment.from, comment.to);
        await expectEdited(viewer.page, comment.from, comment.to);
        await editText(author.page, reply.from, reply.to);
        await expectEdited(author.page, reply.from, reply.to);
        await expectEdited(viewer.page, reply.from, reply.to);
        viewer.page.off('domcontentloaded', noteNavigation);
        expect(viewerNavigated).toBe(false);
        await shot(author.page, `us2-${surface.name}-ac5-author-after-save`);
        await shot(viewer.page, `us2-${surface.name}-ac5-viewer-live`);

        for (const { page } of [author, viewer]) {
          await surface.open(page);
          await expectEdited(page, comment.from, comment.to);
          await expectEdited(page, reply.from, reply.to);
        }
        await shot(author.page, `us2-${surface.name}-ac5-author-reloaded`);
        await shot(viewer.page, `us2-${surface.name}-ac5-viewer-reloaded`);
      });

      await test.step('the Edited label tells everyone when, by pointer and by keyboard', async () => {
        for (const [who, { page }] of Object.entries({ author, viewer })) {
          await expectEditTime(page, comment.to);
          await shot(page, `us2-${surface.name}-ac6-${who}-hover`);
          await expectEditTimeByKeyboard(page, reply.to);
          await shot(page, `us2-${surface.name}-ac6-${who}-keyboard`);
        }
      });
    });
  }

  test('the comments edited on the response are the response’s own, not those of the post it answers', async () => {
    const { page } = author;
    await openResponse(page);
    const text = 'First comment on response, corrected';
    await expect(page.getByText(text, { exact: true })).toBeVisible();
    await page.getByRole('button', { name: 'Close preview' }).click();
    await expect(page.getByText(text, { exact: true })).toHaveCount(0);
    await expect(composer(page)).toBeVisible();
  });
});
