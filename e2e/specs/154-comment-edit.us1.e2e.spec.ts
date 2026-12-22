import { readFileSync, writeFileSync } from 'node:fs';
import { type Browser, type BrowserContext, expect, type Locator, type Page, test } from '@playwright/test';

/**
 * @forge-acceptance
 * Editing a comment: the author corrects a comment and a reply on a post.
 *
 * An administrator creates a post for the run. The author writes a comment with bold text and a mention, another
 * member reacts and replies to it, and the author replies too. The author then edits the comment and the reply while
 * the member watches the same post in a second browser, and both reload. The walk covers where Edit is offered, the
 * editor (what it starts with, Save, Cancel, Esc), texts that cannot be saved, what is sent, the "Edited" label with
 * its time, what must stay as it was, and the texts in every language.
 *
 * Headless; never run headed. Needs a live stack and four accounts in the space, with English as their language:
 *   E2E_PASSWORD (required), E2E_BASE_URL (default http://localhost:3700), E2E_SPACE (default testspace),
 *   E2E_ADMIN_EMAIL (may add posts), E2E_AUTHOR_EMAIL, E2E_MEMBER_EMAIL + E2E_MEMBER_NAME (mentioned from the start),
 *   E2E_OTHER_NAME (mentioned by the edit; never signs in), optional E2E_ATTACHMENT_PATH, E2E_EVIDENCE_DIR
 *   (screenshots and a log of what was seen) and E2E_CHROMIUM_EXECUTABLE.
 *
 * Editing an old comment needs one that already exists, because a comment cannot be made old through the app:
 * E2E_OLD_COMMENT_POST (title of the post) and E2E_OLD_COMMENT_TEXT (its text, written by the author at least two
 * days ago). On a throwaway stack it can be inserted into the message table. Without them that test is skipped.
 */
const BASE = process.env.E2E_BASE_URL ?? 'http://localhost:3700';
const PASSWORD = process.env.E2E_PASSWORD ?? '';
const SPACE = process.env.E2E_SPACE ?? 'testspace';
const ADMIN = process.env.E2E_ADMIN_EMAIL ?? 'admin@alkem.io';
const AUTHOR = process.env.E2E_AUTHOR_EMAIL ?? 'seed-0001@dev.alkem.io';
const MEMBER = process.env.E2E_MEMBER_EMAIL ?? 'seed-0002@dev.alkem.io';
const MEMBER_NAME = process.env.E2E_MEMBER_NAME ?? 'seed-0002 Seed';
const OTHER_NAME = process.env.E2E_OTHER_NAME ?? 'seed-0003 Seed';
const IMAGE = process.env.E2E_ATTACHMENT_PATH ?? 'e2e/fixtures/assets/attachment-smoke.png';
const OLD_POST = process.env.E2E_OLD_COMMENT_POST;
const OLD_TEXT = process.env.E2E_OLD_COMMENT_TEXT;
const EVIDENCE = process.env.E2E_EVIDENCE_DIR;
const LIMIT = 2000;

const RUN = Date.now().toString(36).slice(-5);
const POST = `Comment edit ${RUN}`;

test.use({
  actionTimeout: 20_000,
  ...(process.env.E2E_CHROMIUM_EXECUTABLE
    ? { launchOptions: { executablePath: process.env.E2E_CHROMIUM_EXECUTABLE } }
    : {}),
});
test.describe.configure({ mode: 'serial' });
test.setTimeout(240_000);

type Content = {
  msgtype?: string;
  body: string;
  format?: string;
  formatted_body?: string;
  'm.mentions'?: { user_ids?: string[] };
  'm.new_content'?: Content;
  'm.relates_to'?: { rel_type?: string; event_id?: string };
};
type Sent = { status: number; content: Content; eventId?: string };
type Who = { context: BrowserContext; page: Page; sent: Sent[] };

const escapeRe = (s: string) => s.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
const text = (words: string) => `${words} ${RUN}`;
const record: { check: string; seen: string }[] = [];
const note = (check: string, seen: string) => {
  record.push({ check, seen });
  if (EVIDENCE) writeFileSync(`${EVIDENCE}/walk-log.json`, JSON.stringify({ run: RUN, post: POST, record }, null, 1));
};
const shot = async (page: Page, name: string) => {
  if (EVIDENCE) await page.screenshot({ path: `${EVIDENCE}/${name}.png` });
};

const signIn = async (browser: Browser, email: string): Promise<Who> => {
  const context = await browser.newContext({ locale: 'en-US', viewport: { width: 1400, height: 1000 } });
  const page = await context.newPage();
  const who: Who = { context, page, sent: [] };
  page.on('response', async response => {
    const request = response.request();
    if (request.method() !== 'PUT' || !request.url().includes('/send/m.room.message/')) return;
    const answer = (await response.json().catch(() => ({}))) as { event_id?: string };
    who.sent.push({
      status: response.status(),
      content: JSON.parse(request.postData() ?? '{}') as Content,
      eventId: answer.event_id,
    });
  });
  await page.goto(`${BASE}/api/auth/oidc/login?returnTo=%2Fhome`);
  await page.waitForURL(/login/);
  await page.getByRole('textbox', { name: /E-Mail/i }).fill(email);
  await page.getByLabel(/^Password/).fill(PASSWORD);
  await page.getByRole('button', { name: 'Sign in', exact: true }).click();
  await page.waitForURL(/\/home/, { timeout: 30_000 });
  const cookies = page.getByRole('button', { name: 'Only necessary', exact: true });
  if (await cookies.waitFor({ timeout: 6_000 }).then(() => true, () => false)) await cookies.click();
  return who;
};

const dialogOf = (page: Page, title = POST): Locator => page.getByRole('dialog', { name: title });
const openPost = async (page: Page, title = POST) => {
  await page.goto(`${BASE}/${SPACE}`);
  const link = page.getByRole('link', { name: `Open ${title}` });
  await expect(page.getByRole('link', { name: /^Open / }).first()).toBeVisible({ timeout: 60_000 });
  // Posts further down load as the page is scrolled to them.
  await expect(async () => {
    if (!(await link.count())) await page.getByRole('status', { name: 'Loading Post' }).last().scrollIntoViewIfNeeded({ timeout: 1_000 });
    await expect(link).toBeVisible({ timeout: 1_000 });
  }).toPass({ timeout: 60_000 });
  await link.click();
  await expect(dialogOf(page, title)).toBeVisible();
};

/** One comment or reply, without the replies under it. */
const row = (page: Page, words: string, title = POST): Locator =>
  dialogOf(page, title).locator('[class~="group/comment"]').filter({ hasText: words });
/** The comment whose editor is open; its text is in the field, so it cannot be found by its words. */
const editing = (page: Page): Locator =>
  page.locator('[class~="group/comment"]').filter({ has: page.getByRole('textbox', { name: 'Edit comment' }) });
const editor = (page: Page): Locator => page.getByRole('textbox', { name: 'Edit comment' });
const button = (scope: Locator, name: string): Locator => scope.getByRole('button', { name, exact: true });
const newComment = (page: Page): Locator => dialogOf(page).getByRole('textbox', { name: 'Add a comment...' }).first();
const label = (scope: Locator): Locator => scope.getByText('Edited', { exact: true });
/** The time a comment shows beside its author's name. */
const timeOf = async (scope: Locator) => ((await scope.locator('span.text-body-emphasis ~ span.text-caption').first().textContent()) ?? '').trim();
/** Every comment and reply of the post, top to bottom, by the first of `words` it contains. */
const orderOf = async (page: Page, words: string[]) => {
  const rows = await dialogOf(page).locator('[class~="group/comment"]').allTextContents();
  return rows.map(content => words.findIndex(word => content.includes(word)));
};
const edits = (who: Who) => who.sent.filter(({ content }) => content['m.relates_to']?.rel_type === 'm.replace');

const pickMention = async (page: Page, field: Locator, name: string) => {
  await field.press('End');
  await field.pressSequentially(` @${name.slice(0, 9)}`, { delay: 40 });
  await page.getByRole('option', { name }).first().click();
};

/** The number the post's card shows in the space. */
const commentCount = async (page: Page) => {
  await page.goto(`${BASE}/${SPACE}`);
  const card = page
    .locator('div')
    .filter({ has: page.getByRole('link', { name: `Open ${POST}` }) })
    .filter({ has: page.getByRole('button', { name: /comments$/i }) })
    .last();
  const toggle = card.getByRole('button', { name: 'Expand comments' }).first();
  await expect(toggle).not.toHaveText(/^0 /);
  return ((await toggle.textContent()) ?? '').trim();
};

const FIRST = text('Meting on Tuesday');
const FIXED = text('Meeting on Wednesday');
const MEMBER_REPLY = text('I will be there');
const OWN_REPLY = text('Bring the notse');
const OWN_REPLY_FIXED = text('Bring the notes');
const LATER = text('A later comment');
const REACTION = '🚀';

let author: Who;
let member: Who;
let firstId: string;
let replyId: string;
let countBefore: string;

test.beforeAll(async ({ browser }, info) => {
  info.setTimeout(300_000);
  if (!PASSWORD) throw new Error('E2E_PASSWORD is required');
  const admin = await signIn(browser, ADMIN);
  await admin.page.goto(`${BASE}/${SPACE}`);
  await admin.page.getByRole('button', { name: 'Add Post' }).first().click({ timeout: 60_000 });
  const create = admin.page.getByRole('dialog', { name: 'Create Post' });
  await create.getByRole('textbox', { name: 'Title' }).fill(POST);
  await button(create, 'Post').click();
  await expect(admin.page.getByRole('heading', { name: POST })).toBeVisible();
  await admin.context.close();

  author = await signIn(browser, AUTHOR);
  member = await signIn(browser, MEMBER);
  await openPost(author.page);

  const field = newComment(author.page);
  await field.fill(`**${FIRST}**`);
  await pickMention(author.page, field, MEMBER_NAME);
  await field.press('Enter');
  await expect(row(author.page, FIRST)).toBeVisible();
  await expect.poll(() => author.sent.length).toBe(1);
  firstId = author.sent[0].eventId ?? '';

  await openPost(member.page);
  const seen = row(member.page, FIRST);
  await button(seen, 'Add reaction').click();
  await member.page.locator('[data-radix-popper-content-wrapper]').getByRole('button', { name: REACTION }).click();
  await expect(seen).toContainText(REACTION);
  await button(seen, 'Reply').click();
  const reply = dialogOf(member.page).getByRole('textbox', { name: 'Add a comment...' }).last();
  await reply.fill(MEMBER_REPLY);
  await reply.press('Enter');
  await expect(row(member.page, MEMBER_REPLY)).toBeVisible();

  await button(row(author.page, FIRST), 'Reply').click();
  const ownReply = dialogOf(author.page).getByRole('textbox', { name: 'Add a comment...' }).last();
  await ownReply.fill(OWN_REPLY);
  await ownReply.press('Enter');
  await expect(row(author.page, OWN_REPLY)).toBeVisible();
  await expect.poll(() => author.sent.length).toBe(2);
  replyId = author.sent[1].eventId ?? '';

  await newComment(author.page).fill(LATER);
  await newComment(author.page).press('Enter');
  await expect(row(author.page, LATER)).toBeVisible();
  expect(firstId && replyId).toBeTruthy();

  const counting = await author.context.newPage();
  countBefore = await commentCount(counting);
  await counting.close();
  await shot(author.page, 'setup-author');
  note('setup', `post '${POST}'; comment ${firstId}, reply ${replyId}; the card shows '${countBefore}'`);
});

test.afterAll(async () => {
  await Promise.all([author, member].filter(Boolean).map(who => who.context.close()));
});

test('the author finds Edit beside Delete on a comment and a reply, another member does not', async () => {
  for (const words of [FIRST, OWN_REPLY]) {
    const own = row(author.page, words);
    const names = (await own.getByRole('button').allTextContents()).map(name => name.trim());
    expect(names.indexOf('Delete')).toBe(names.indexOf('Edit') + 1);
    expect(names).toContain('Edit');
    const theirs = row(member.page, words);
    await expect(button(theirs, 'Add reaction')).toBeVisible();
    await expect(button(theirs, 'Edit')).toHaveCount(0);
  }
  await expect(button(row(author.page, MEMBER_REPLY), 'Edit')).toHaveCount(0);
  await expect(button(row(member.page, MEMBER_REPLY), 'Edit')).toBeVisible();
  await shot(author.page, 'offered-author');
  await shot(member.page, 'offered-member');
  note('where Edit is offered', 'author: Edit directly before Delete on own comment and reply, none on the member reply; member: the reverse');
});

test('a comment with an image and a deleted comment offer no Edit, and the editor takes no files', async () => {
  const { page } = author;
  const dialog = dialogOf(page);

  await button(row(page, LATER), 'Edit').click();
  await expect(editor(page)).toBeVisible();
  await expect(button(editing(page), 'Mention someone')).toBeVisible();
  await expect(button(editing(page), 'Add image')).toHaveCount(0);
  await expect(editing(page).locator('input[type=file]')).toHaveCount(0);
  await shot(page, 'editor-takes-no-files');
  await button(editing(page), 'Cancel').click();

  const caption = text('With a picture');
  await dialog.locator('input[type=file]').first().setInputFiles(IMAGE);
  await newComment(page).fill(caption);
  await button(dialog, 'Send').first().click();
  const picture = row(page, caption);
  await expect(button(picture, 'Delete')).toBeVisible({ timeout: 30_000 });
  await expect(picture.locator('img[alt]').last()).toBeVisible();
  await expect(button(picture, 'Edit')).toHaveCount(0);
  await shot(page, 'not-offered-image-comment');

  // A deleted comment stays as a placeholder while it has replies.
  const doomed = text('To be deleted');
  await newComment(page).fill(doomed);
  await newComment(page).press('Enter');
  await button(row(page, doomed), 'Reply').click();
  const under = text('Under the deleted one');
  const reply = dialog.getByRole('textbox', { name: 'Add a comment...' }).last();
  await reply.fill(under);
  await reply.press('Enter');
  await expect(row(page, under)).toBeVisible();
  await button(row(page, doomed), 'Delete').click();
  await page.getByRole('alertdialog').getByRole('button', { name: 'Delete' }).click();
  const placeholder = row(page, 'This comment was deleted');
  await expect(placeholder).toBeVisible();
  await expect(button(placeholder, 'Edit')).toHaveCount(0);
  await expect(button(row(page, under), 'Edit')).toBeVisible();
  await shot(page, 'not-offered-deleted-comment');

  // Tidy up, so that the count compared later is the one taken before.
  for (const words of [under, caption]) {
    await button(row(page, words), 'Delete').click();
    await page.getByRole('alertdialog').getByRole('button', { name: 'Delete' }).click();
    await expect(row(page, words)).toHaveCount(0);
  }
  note('where Edit is not offered', 'editor: Mention someone but no Add image and no file input; image comment and deleted placeholder: no Edit');
});

test('the editor starts with the text and its mention, and Cancel or Esc changes nothing', async () => {
  const { page } = author;
  const before = edits(author).length;
  const open = async () => {
    await button(row(page, FIRST), 'Edit').click();
    await expect(editor(page)).toBeFocused();
    await expect(editor(page)).toHaveValue(`**${FIRST}** @${MEMBER_NAME}`);
  };
  const unchanged = async () => {
    await expect(editor(page)).toHaveCount(0);
    await expect(dialogOf(page)).toBeVisible();
    const own = row(page, FIRST);
    await expect(own.locator('strong', { hasText: FIRST })).toBeVisible();
    await expect(own.getByRole('link', { name: `@${MEMBER_NAME}` })).toBeVisible();
    await expect(own).not.toContainText('scrap this');
    await expect(label(own)).toHaveCount(0);
    await expect(button(own, 'Edit')).toBeFocused();
  };

  await open();
  await expect(button(editing(page), 'Save')).toBeVisible();
  await expect(button(editing(page), 'Cancel')).toBeVisible();
  await expect(button(editing(page), 'Delete')).toHaveCount(0);
  await shot(page, 'editor-open');
  await editor(page).pressSequentially(' scrap this');
  await button(editing(page), 'Cancel').click();
  await unchanged();

  await open();
  await editor(page).pressSequentially(' scrap this');
  await page.keyboard.press('Escape');
  await unchanged();
  await shot(page, 'editor-after-esc');

  // Esc closes an open mention list first, and only then the editor.
  await open();
  await editor(page).pressSequentially(` @${OTHER_NAME.slice(0, 9)}`, { delay: 40 });
  await expect(page.getByRole('option').first()).toBeVisible();
  await shot(page, 'editor-mention-list-open');
  await page.keyboard.press('Escape');
  await expect(page.getByRole('option')).toHaveCount(0);
  await expect(editor(page)).toBeVisible();
  await expect(dialogOf(page)).toBeVisible();
  await page.keyboard.press('Escape');
  await unchanged();
  expect(edits(author)).toHaveLength(before);
  note('editor', `editor value '**${FIRST}** @${MEMBER_NAME}', focused; Cancel, Esc, and Esc after closing the mention list leave the comment and the dialog as they were; nothing sent`);
});

test('blank text cannot be saved, unchanged text sends nothing, the length limit is the one for posting', async () => {
  const { page } = author;
  const before = edits(author).length;
  await button(row(page, LATER), 'Edit').click();
  await expect(button(editing(page), 'Save')).toBeEnabled();
  for (const blank of ['', '   ', '\n\n']) {
    await editor(page).fill(blank);
    await expect(button(editing(page), 'Save')).toBeDisabled();
    await editor(page).press('Enter');
    await expect(editor(page)).toBeVisible();
  }
  await shot(page, 'unsavable-blank');
  await page.keyboard.press('Escape');

  await button(row(page, LATER), 'Edit').click();
  await button(editing(page), 'Save').click();
  await expect(editor(page)).toHaveCount(0);
  await expect(label(row(page, LATER))).toHaveCount(0);
  await page.waitForTimeout(1_500);
  expect(edits(author)).toHaveLength(before);

  const tooLong = 'x'.repeat(LIMIT + 50);
  await newComment(page).focus();
  await page.keyboard.insertText(tooLong);
  await expect(newComment(page)).toHaveValue('x'.repeat(LIMIT));
  await newComment(page).fill('');
  await button(row(page, LATER), 'Edit').click();
  await editor(page).press('ControlOrMeta+a');
  await page.keyboard.insertText(tooLong);
  await expect(editor(page)).toHaveValue('x'.repeat(LIMIT));
  await expect(editing(page)).toContainText(`${LIMIT}/${LIMIT}`);
  await shot(page, 'unsavable-limit');
  await page.keyboard.press('Escape');
  await expect(row(page, LATER)).toBeVisible();
  expect(edits(author)).toHaveLength(before);
  note('unsavable text', `'', spaces and line breaks: Save disabled, Enter sends nothing; unchanged Save closes the editor, 0 requests, no label; both fields stop at ${LIMIT}`);
});

test('a saved edit shows at once and live, names the right people and leaves the rest alone', async () => {
  const { page } = author;
  const words = (first: string, reply: string) => [first, MEMBER_REPLY, reply, LATER];
  await openPost(member.page);
  await expect(row(member.page, FIRST)).toBeVisible();

  // The comment must be visibly older than its edit, or a time taken from the edit would look the same.
  await expect.poll(() => timeOf(row(page, FIRST)), { timeout: 150_000 }).toMatch(/minutes? ago$/);
  const orderBefore = await orderOf(page, words(FIRST, OWN_REPLY));

  await button(row(page, FIRST), 'Edit').click();
  await expect(editor(page)).toBeFocused();
  // Replace the wrong words, keeping the mention, and add a second one at the end.
  await page.keyboard.press('Home');
  for (let i = 0; i < `**${FIRST}**`.length; i++) await page.keyboard.press('Shift+ArrowRight');
  await page.keyboard.insertText(`**${FIXED}**`);
  await pickMention(page, editor(page), OTHER_NAME);
  await expect(editor(page)).toHaveValue(new RegExp(`^\\*\\*${FIXED}\\*\\* @${escapeRe(MEMBER_NAME)} +@${escapeRe(OTHER_NAME)} ?$`));
  await shot(page, 'saved-before-save');
  const before = edits(author).length;
  await button(editing(page), 'Save').click();

  for (const [who, name] of [
    [author, 'author'],
    [member, 'member'],
  ] as const) {
    const changed = row(who.page, FIXED);
    await expect(changed.locator('strong', { hasText: FIXED })).toBeVisible();
    await expect(label(changed)).toBeVisible();
    for (const person of [MEMBER_NAME, OTHER_NAME]) {
      await expect(changed.getByRole('link', { name: `@${person}` })).toBeVisible();
    }
    await expect(row(who.page, FIRST)).toHaveCount(0);
    await expect(changed).toContainText(REACTION);
    expect(await timeOf(changed)).toMatch(/minutes? ago$/);
    expect(await orderOf(who.page, words(FIXED, OWN_REPLY))).toEqual(orderBefore);
    await shot(who.page, `saved-${name}-after-save`);
  }
  await expect(editor(page)).toHaveCount(0);
  await expect(button(row(page, FIXED), 'Edit')).toBeFocused();

  // What was sent: everyone mentioned in the new text, and at the top only the person who is new.
  await expect.poll(() => edits(author).length).toBe(before + 1);
  const [first] = edits(author).slice(before);
  const original = author.sent[0].content['m.mentions']?.user_ids ?? [];
  expect(first.status).toBe(200);
  expect(first.content['m.relates_to']).toEqual({ rel_type: 'm.replace', event_id: firstId });
  const named = first.content['m.new_content']?.['m.mentions']?.user_ids ?? [];
  expect(original).toHaveLength(1);
  expect(named).toHaveLength(2);
  expect(named).toContain(original[0]);
  expect(first.content['m.mentions']?.user_ids).toEqual(named.filter(id => id !== original[0]));

  // The reply, which mentions nobody.
  await button(row(page, OWN_REPLY), 'Edit').click();
  await expect(editor(page)).toHaveValue(OWN_REPLY);
  await editor(page).fill(OWN_REPLY_FIXED);
  await editor(page).press('Enter');
  for (const who of [author, member]) {
    await expect(label(row(who.page, OWN_REPLY_FIXED))).toBeVisible();
    await expect(row(who.page, OWN_REPLY)).toHaveCount(0);
    expect(await orderOf(who.page, words(FIXED, OWN_REPLY_FIXED))).toEqual(orderBefore);
  }
  await expect.poll(() => edits(author).length).toBe(before + 2);
  const reply = edits(author)[before + 1].content;
  expect(reply).toEqual({
    msgtype: 'm.text',
    body: `* ${OWN_REPLY_FIXED}`,
    'm.new_content': { msgtype: 'm.text', body: OWN_REPLY_FIXED },
    'm.relates_to': { rel_type: 'm.replace', event_id: replyId },
  });

  // A second edit of the comment keeps both mentions, so nobody is new.
  await button(row(page, FIXED), 'Edit').click();
  await editor(page).press('End');
  await editor(page).pressSequentially(' at ten');
  await editor(page).press('Enter');
  for (const who of [author, member]) await expect(row(who.page, FIXED)).toContainText('at ten');
  await expect.poll(() => edits(author).length).toBe(before + 3);
  const again = edits(author)[before + 2].content;
  expect(again['m.mentions']).toBeUndefined();
  expect([...(again['m.new_content']?.['m.mentions']?.user_ids ?? [])].sort()).toEqual([...named].sort());
  note('saved text', `author at once and member without reloading: '${FIXED}' and '${OWN_REPLY_FIXED}', old texts gone`);
  note('what was sent', JSON.stringify(edits(author).slice(before).map(({ status, content }) => ({ status, content }))));
});

test('after a reload the edit, its label and everything around it are still there', async () => {
  for (const who of [author, member]) {
    await who.page.reload();
    await openPost(who.page);
    const changed = row(who.page, FIXED);
    await expect(changed).toContainText('at ten');
    await expect(label(changed)).toBeVisible();
    await expect(changed).toContainText(REACTION);
    expect(await timeOf(changed)).toMatch(/minutes? ago$/);
    await expect(label(row(who.page, OWN_REPLY_FIXED))).toBeVisible();
    await expect(label(row(who.page, MEMBER_REPLY))).toHaveCount(0);
    await expect(label(row(who.page, LATER))).toHaveCount(0);
    const order = await orderOf(who.page, [FIXED, MEMBER_REPLY, OWN_REPLY_FIXED, LATER]);
    expect(order).toEqual([3, 0, 1, 2]);
    // Earlier versions are not shown anywhere.
    for (const old of [FIRST, OWN_REPLY]) await expect(dialogOf(who.page).getByText(old)).toHaveCount(0);

    // The time of the edit: by hovering, by keyboard, and as the name a screen reader reads.
    const trigger = changed.getByRole('button', { name: /^Edited .+ago$/ });
    await expect(trigger).toHaveText('Edited');
    const name = (await trigger.getAttribute('aria-label')) ?? '';
    const tooltip = who.page.getByRole('tooltip');
    await trigger.hover();
    await expect(tooltip).toHaveText(/^Edited .+ago$/);
    await shot(who.page, `edited-time-${who === author ? 'author' : 'member'}-hover`);
    await who.page.mouse.move(0, 0);
    await who.page.mouse.move(4, 4);
    await expect(tooltip).toHaveCount(0);
    await newComment(who.page).focus();
    for (let i = 0; i < 40 && !(await trigger.evaluate(el => el === document.activeElement)); i++) {
      await who.page.keyboard.press('Tab');
    }
    await expect(trigger).toBeFocused();
    await expect(tooltip).toHaveText(/^Edited .+ago$/);
    await shot(who.page, `edited-time-${who === author ? 'author' : 'member'}-keyboard`);
    note('edited time', `${who === author ? 'author' : 'member'}: label 'Edited', name '${name}', the same time on hover and on keyboard focus; order ${order}; comment time '${await timeOf(changed)}'`);
  }
  const counting = await author.context.newPage();
  expect(await commentCount(counting)).toBe(countBefore);
  await shot(counting, 'comment-count');
  await counting.close();
  note('unchanged around the edit', `reaction, replies, order and time kept; the card still shows '${countBefore}'`);
});

test('a comment written days ago can still be edited', async () => {
  test.skip(!OLD_POST || !OLD_TEXT, 'needs E2E_OLD_COMMENT_POST and E2E_OLD_COMMENT_TEXT');
  const { page } = author;
  const [post, old] = [OLD_POST ?? '', OLD_TEXT ?? ''];
  await openPost(page, post);
  const own = row(page, old, post);
  expect(await timeOf(own)).toMatch(/(days|months?|years?) ago$/);
  const age = await timeOf(own);
  const before = edits(author).length;
  await button(own, 'Edit').click();
  await editor(page).press('End');
  await editor(page).pressSequentially(` corrected ${RUN}`);
  await editor(page).press('Enter');
  await expect(own).toContainText(`corrected ${RUN}`);
  await expect(label(own)).toBeVisible();
  await expect.poll(() => edits(author).length).toBe(before + 1);
  expect(edits(author)[before].status).toBe(200);
  expect(await timeOf(own)).toBe(age);
  await shot(page, 'old-comment');
  note('old comment', `comment shown as '${age}' edited: answered ${edits(author)[before].status}, labelled, still '${age}'`);
});

test('the texts are there in every language', async () => {
  const english = JSON.parse(readFileSync('src/crd/i18n/space/space.en.json', 'utf8')).comments;
  const keys = ['edit', 'editing', 'editSave', 'editCancel', 'edited', 'editedAt', 'editRefused'];
  const seen: string[] = [];
  for (const language of ['en', 'bg', 'de', 'es', 'fr', 'nl']) {
    const texts = JSON.parse(readFileSync(`src/crd/i18n/space/space.${language}.json`, 'utf8')).comments;
    for (const key of keys) {
      expect(texts[key], `${language} ${key}`).toBeTruthy();
      if (language !== 'en') expect(texts[key], `${language} ${key}`).not.toBe(english[key]);
    }
    const page = await author.context.newPage();
    try {
      // Shown in this language in this tab only: the account keeps its own, which other sessions share.
      await page.route('**/graphql', async route => {
        const response = await route.fetch();
        const json = (await response.json()) as { data?: { viewer?: { actor?: { settings?: object } } } };
        const actor = json.data?.viewer?.actor;
        if (actor) actor.settings = { ...actor.settings, language, language_offer_answered: true };
        await route.fulfill({ response, json });
      });
      await page.goto(`${BASE}/${SPACE}`);
      await expect(page.locator('html')).toHaveAttribute('lang', language);
      await page.getByRole('heading', { name: POST }).getByRole('link').click({ timeout: 60_000 });
      const own = row(page, FIXED);
      await expect(own.getByText(texts.edited, { exact: true })).toBeVisible();
      const lead = texts.editedAt.split('{{time}}')[0];
      expect(await own.getByText(texts.edited, { exact: true }).getAttribute('aria-label')).toContain(lead);
      await button(own, texts.edit).click();
      const field = page.getByRole('textbox', { name: texts.editing });
      await expect(field).toBeFocused();
      const open = page.locator('[class~="group/comment"]').filter({ has: field });
      await expect(button(open, texts.editSave)).toBeVisible();
      await expect(button(open, texts.editCancel)).toBeVisible();
      // A refusal answered here in place of the server, so that its text can be read in each language.
      await page.route('**/send/m.room.message/**', route =>
        route.fulfill({ status: 403, json: { errcode: 'M_FORBIDDEN', error: 'forbidden' } })
      );
      await field.press('End');
      await field.pressSequentially(' x');
      await button(open, texts.editSave).click();
      await expect(page.getByText(texts.editRefused, { exact: true })).toHaveCount(1);
      await expect(page.locator('[data-sonner-toast]')).toHaveCount(1);
      await expect(field).toHaveValue(/ x$/);
      await shot(page, `language-${language}`);
      seen.push(`${language}: ${keys.map(key => texts[key]).join(' | ')}`);
    } finally {
      await page.close();
    }
  }
  note('languages', seen.join('\n'));
});
