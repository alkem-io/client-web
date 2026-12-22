import { execSync } from 'node:child_process';
import { type Browser, type BrowserContext, expect, type Locator, type Page, type Route, test } from '@playwright/test';

/**
 * @forge-acceptance
 * Editing a comment: who may do it, and when.
 *
 * Only the author can edit a comment; an administrator of the space and the platform cannot, neither in the page
 * nor by calling the server directly. Once comments are closed nobody can, and an author whose editor was already
 * open is told so and keeps the typed text. An edit that mentions nobody new notifies nobody, and it does not put
 * out the "message sent" event that virtual contributors answer to.
 *
 * Headless, three signed-in browser contexts: an administrator (E2E_ADMIN_EMAIL), who creates a post of its own for
 * each run, the author of the comments (E2E_AUTHOR_EMAIL) and another member of the space (E2E_MEMBER_EMAIL).
 *
 * Direct Matrix requests are sent from the account's own signed-in page, with the X-Alkemio-Client header copied from
 * a request the client itself made there. Every refusal is paired with the same request being accepted when it should
 * be, so that a refusal cannot be down to the shape of the request.
 *
 * Env: E2E_PASSWORD (required), E2E_BASE_URL (default http://localhost:3700), E2E_SPACE (handle of a space with the
 * three accounts in it, default testspace), E2E_ADMIN_EMAIL, E2E_AUTHOR_EMAIL, E2E_MEMBER_EMAIL, E2E_EVIDENCE_DIR
 * (screenshots), E2E_CHROMIUM_EXECUTABLE, and E2E_PSQL: a command that runs the SQL given to it with -c against the
 * stack's database and prints bare values (psql -XAt). Without E2E_PSQL the event check is skipped.
 */
const BASE = process.env.E2E_BASE_URL ?? 'http://localhost:3700';
const PASSWORD = process.env.E2E_PASSWORD ?? '';
const SPACE = process.env.E2E_SPACE ?? 'testspace';
const ADMIN = process.env.E2E_ADMIN_EMAIL ?? 'admin@alkem.io';
const AUTHOR = process.env.E2E_AUTHOR_EMAIL ?? 'seed-0004@dev.alkem.io';
const MEMBER = process.env.E2E_MEMBER_EMAIL ?? 'seed-0005@dev.alkem.io';
const EVIDENCE = process.env.E2E_EVIDENCE_DIR;
const PSQL = process.env.E2E_PSQL;

const REFUSED = "Your changes were not saved. You can't edit comments here right now.";
const FAILED = 'A connection problem occurred. Please check your connection and try again.';

test.use({
  ...(process.env.E2E_CHROMIUM_EXECUTABLE
    ? { launchOptions: { executablePath: process.env.E2E_CHROMIUM_EXECUTABLE } }
    : {}),
});
test.describe.configure({ mode: 'serial' });
test.setTimeout(180_000);

type MessageContent = {
  body?: string;
  'm.mentions'?: { user_ids?: string[] };
  'm.new_content'?: { body?: string; 'm.mentions'?: { user_ids?: string[] } };
};
type Sent = { status: number; content: MessageContent; eventId?: string; errcode?: string };
type Who = { context: BrowserContext; page: Page; headers?: Record<string, string>; sent: Sent[] };
type Answer = { status: number; json: { event_id?: string; errcode?: string; error?: string } | null };

const dismissBanners = async (page: Page) => {
  for (const name of ['Only necessary', 'Dismiss']) {
    const button = page.getByRole('button', { name, exact: true });
    if (await button.isVisible().catch(() => false)) await button.click();
  }
};

const signIn = async (browser: Browser, email: string): Promise<Who> => {
  const context = await browser.newContext({ locale: 'en-US', viewport: { width: 1400, height: 900 } });
  const page = await context.newPage();
  const who: Who = { context, page, sent: [] };
  page.on('request', request => {
    const client = request.url().includes('/_matrix/') && request.headers()['x-alkemio-client'];
    if (client) who.headers = { 'X-Alkemio-Client': client };
  });
  page.on('response', async response => {
    if (response.request().method() !== 'PUT' || !response.url().includes('/send/m.room.message/')) return;
    const content = JSON.parse(response.request().postData() ?? '{}');
    const json = await response.json().catch(() => null);
    who.sent.push({ status: response.status(), content, eventId: json?.event_id, errcode: json?.errcode });
  });
  await page.goto(BASE);
  await page.waitForTimeout(2500);
  await dismissBanners(page);
  await page.getByRole('link', { name: /log ?in|sign ?in/i }).first().click({ timeout: 20_000 });
  await page.waitForURL(/login/, { timeout: 20_000 });
  await page.getByRole('textbox', { name: /E-Mail/i }).fill(email);
  await page.getByLabel(/^Password/).fill(PASSWORD);
  await page.getByRole('button', { name: 'Sign in', exact: true }).click();
  await page.waitForURL(/home/, { timeout: 30_000 });
  await page.waitForTimeout(2000);
  await dismissBanners(page);
  return who;
};

const gql = async <T>(who: Who, query: string, variables: Record<string, unknown> = {}): Promise<T> => {
  const answer = await who.page.evaluate(
    async ({ query, variables }) => {
      const response = await fetch('/graphql', {
        method: 'POST',
        credentials: 'include',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ query, variables }),
      });
      return response.json();
    },
    { query, variables }
  );
  expect(answer.errors, JSON.stringify(answer.errors)).toBeUndefined();
  return answer.data as T;
};

/** A post with comments on, in the space, published without telling anyone. */
const createPost = async (admin: Who, title: string) => {
  await admin.page.goto(`${BASE}/${SPACE}`);
  const { resolve } = await gql<{ resolve: { node: { id: string } } }>(
    admin,
    'query($url: String!) { resolve(url: $url) { node { id } } }',
    { url: `/${SPACE}` }
  );
  const blueprint = {
    v: 1,
    root: 'post',
    nodes: [
      {
        key: 'post',
        parent: null,
        type: 'post',
        data: { content_kind: 'text', comments_enabled: true, response_policy: {} },
        profile: { display_name: title, description: 'A post for checking comment edits.' },
        attributes: [],
      },
    ],
    choiceSets: [],
    labels: [],
    references: [],
    links: [],
    defaults: [],
    files: [],
    assets: {},
    artifacts: {},
    bindings: { assets: {}, documents: {} },
  };
  const { createPost: created } = await gql<{ createPost: { node: { id: string; url: string; room: { id: string } } } }>(
    admin,
    'mutation($i: CreatePostInput!) { createPost(input: $i) { node { id ... on Post { url room { id } } } } }',
    { i: { parent: resolve.node.id, blueprint, publish: true, notify: false } }
  );
  return created.node;
};

/** The text every mention notification of this account shows now, for the comments of this run. */
const mentionsOf = async (who: Who, run: string) => {
  const { notifications } = await gql<{
    notifications: { edges: { node: { type: string; messageText: string | null } }[] };
  }>(who, '{ notifications(first: 50) { edges { node { type messageText } } } }');
  return notifications.edges
    .map(({ node }) => node)
    .filter(node => node.type.endsWith('mention') && node.messageText?.includes(run))
    .map(node => node.messageText);
};

const sql = (query: string) => execSync(`${PSQL} -c "${query}"`, { encoding: 'utf8' }).trim();

test.describe('Editing a comment: who may, and when', () => {
  test.skip(!PASSWORD, 'Set E2E_PASSWORD (the stack accounts’ password) and run the local stack.');

  const run = Date.now().toString(36);
  const title = `Comment edit rules ${run}`;
  let admin: Who;
  let author: Who;
  let member: Who;
  let post: { id: string; url: string; room: { id: string } };
  /** The messages of the notification test, whose events the test after it reads. */
  let mentions: { first: string; edit: string; second: string };

  const comment = (who: Who, text: string): Locator =>
    who.page.getByRole('dialog', { name: title }).getByRole('listitem').filter({ hasText: text });
  const action = (who: Who, text: string, name: string) =>
    comment(who, text).getByRole('button', { name, exact: true });
  const editor = (who: Who) => who.page.getByLabel('Edit comment', { exact: true });
  const save = (who: Who) => who.page.getByRole('button', { name: 'Save', exact: true });
  const toasts = (who: Who) => who.page.locator('[data-sonner-toast]');
  /** Exactly one message. Counted once, after a second one had time to join it: a retried count would outwait it. */
  const expectOneToast = async (who: Who, text: string) => {
    await expect(toasts(who).first()).toBeVisible();
    await who.page.waitForTimeout(1500);
    expect(await toasts(who).count()).toBe(1);
    await expect(toasts(who)).toContainText(text);
  };
  const evidence = async (who: Who, name: string) => {
    if (EVIDENCE) await who.page.screenshot({ path: `${EVIDENCE}/${name}.png` });
  };

  const openPost = async (who: Who) => {
    await who.page.goto(new URL(post.url, BASE).href);
    await expect(who.page.getByRole('dialog', { name: title }).getByText('Discussion')).toBeVisible({ timeout: 30_000 });
  };

  const nextSend = async (who: Who, act: () => Promise<void>): Promise<Sent> => {
    const from = who.sent.length;
    await act();
    await expect.poll(() => who.sent.length, { timeout: 20_000 }).toBe(from + 1);
    return who.sent[from];
  };

  /** Posts a comment through the page; `mention` is picked from the list the composer offers. */
  const addComment = async (who: Who, text: string, mention?: string): Promise<string> => {
    const box = who.page.getByLabel('Add a comment...', { exact: true });
    await box.fill(`${text} `);
    if (mention) {
      await box.pressSequentially(`@${mention}`, { delay: 40 });
      await who.page.getByRole('option', { name: mention }).click();
    }
    const { status, eventId } = await nextSend(who, () =>
      who.page.getByRole('button', { name: 'Send', exact: true }).click()
    );
    expect(status).toBe(200);
    await expect(comment(who, text)).toBeVisible();
    return eventId as string;
  };

  let requests = 0;
  const directEdit = async (who: Who, eventId: string, text: string): Promise<Answer> => {
    expect(who.headers, 'the client made no Matrix request to copy the header from').toBeTruthy();
    requests += 1;
    const room = encodeURIComponent(`!${post.room.id}:${new URL(BASE).host}`);
    return who.page.evaluate(
      async ({ url, headers, content }) => {
        const response = await fetch(url, {
          method: 'PUT',
          credentials: 'include',
          headers: { ...headers, 'Content-Type': 'application/json' },
          body: JSON.stringify(content),
        });
        return { status: response.status, json: await response.json().catch(() => null) };
      },
      {
        url: `${BASE}/_matrix/client/v3/rooms/${room}/send/m.room.message/edit-rules-${run}-${requests}`,
        headers: who.headers as Record<string, string>,
        content: {
          msgtype: 'm.text',
          body: `* ${text}`,
          'm.new_content': { msgtype: 'm.text', body: text },
          'm.relates_to': { rel_type: 'm.replace', event_id: eventId },
        },
      }
    );
  };
  const expectRefused = ({ status, json }: Answer) => {
    expect({ status, errcode: json?.errcode }, JSON.stringify(json)).toEqual({ status: 403, errcode: 'M_FORBIDDEN' });
    // The same code also answers a request that does not come from the web client at all.
    expect(json?.error ?? '').not.toMatch(/X-Alkemio-Client|platform origin/);
  };
  const expectAccepted = ({ status, json }: Answer) => {
    expect(status, JSON.stringify(json)).toBe(200);
    expect(json?.event_id).toBeTruthy();
  };

  test.beforeAll(async ({ browser }) => {
    [admin, author, member] = await Promise.all([ADMIN, AUTHOR, MEMBER].map(email => signIn(browser, email)));
    post = await createPost(admin, title);
    await Promise.all([admin, author, member].map(openPost));
  });

  test.afterAll(async () => {
    await Promise.all([admin, author, member].filter(Boolean).map(who => who.context.close()));
  });

  test('only the author is offered Edit, and the server refuses anyone else', async () => {
    const original = `Written by the author ${run}`;
    const adminText = `Written by the admin ${run}`;
    const memberText = `Written by the member ${run}`;
    const authorEvent = await addComment(author, original);
    const adminEvent = await addComment(admin, adminText);
    const memberEvent = await addComment(member, memberText);

    // Each account sees Edit on its own comment, so its absence elsewhere is not a missing button.
    for (const [who, own] of [
      [author, original],
      [admin, adminText],
      [member, memberText],
    ] as const) {
      for (const text of [original, adminText, memberText]) {
        await expect(comment(who, text)).toBeVisible();
        await expect(action(who, text, 'Edit')).toHaveCount(text === own ? 1 : 0);
        await expect(action(who, text, 'Delete')).toHaveCount(text === own || who === admin ? 1 : 0);
      }
    }
    await evidence(admin, 'us3-admin-no-edit-on-others');
    await evidence(member, 'us3-member-no-edit-on-others');

    for (const [who, own, name] of [
      [admin, adminEvent, 'admin'],
      [member, memberEvent, 'member'],
    ] as const) {
      expectAccepted(await directEdit(who, own, `Own text changed by the ${name} ${run}`));
      expectRefused(await directEdit(who, authorEvent, `Hijacked by the ${name} ${run}`));
    }
    for (const who of [author, admin, member]) {
      for (const name of ['admin', 'member']) {
        await expect(comment(who, `Own text changed by the ${name} ${run}`)).toContainText('Edited');
      }
      await expect(comment(who, original)).toBeVisible();
      await expect(comment(who, original)).not.toContainText('Edited');
      await expect(comment(who, 'Hijacked')).toHaveCount(0);
    }
    await author.page.reload();
    await expect(comment(author, original)).toBeVisible({ timeout: 30_000 });
    await expect(comment(author, 'Hijacked')).toHaveCount(0);
    await evidence(author, 'us3-author-comment-unchanged-after-refusals');
  });

  test('an edit notifies nobody it already mentioned, while a new comment does', async () => {
    const mention = MEMBER.split('@')[0];
    const first = `First mention ${run}`;
    const event = await addComment(author, first, mention);
    await expect.poll(async () => (await mentionsOf(member, run)).length, { timeout: 30_000 }).toBe(1);

    await action(author, first, 'Edit').click();
    await expect(editor(author)).toBeFocused();
    await author.page.keyboard.press('Home');
    await author.page.keyboard.type('Reworded. ');
    const edit = await nextSend(author, () => save(author).click());
    expect(edit.status).toBe(200);
    expect(edit.content['m.new_content']?.['m.mentions']?.user_ids).toHaveLength(1);
    expect(edit.content['m.mentions']).toBeUndefined();
    await expect(comment(member, `Reworded. ${first}`)).toContainText('Edited');
    await evidence(member, 'us3-member-sees-edited-mention');

    // A later mention arriving shows that notifications for the edit have had their turn.
    const second = await addComment(author, `Second mention ${run}`, mention);
    await expect.poll(async () => (await mentionsOf(member, run)).length, { timeout: 30_000 }).toBeGreaterThan(1);
    await member.page.waitForTimeout(3000);
    expect(await mentionsOf(member, run)).toHaveLength(2);

    mentions = { first: event, edit: edit.eventId as string, second };
  });

  test('an edit is no new message, which virtual contributors would answer, while a new comment is', async () => {
    test.skip(!PSQL, 'Set E2E_PSQL to check the events in the database.');
    const events = (id: string) =>
      sql(
        `select kind || '=' || count(*) from outbox where payload->>'message_id'='${id.slice(1)}' and kind like 'chat.%' group by kind order by kind`
      ).split('\n');
    // The comment that was edited has the one event from being posted, and one for its changed text.
    expect(events(mentions.first)).toEqual(['chat.message.changed.v1=1', 'chat.message.text.changed.v1=1']);
    expect(events(mentions.second)).toEqual(['chat.message.changed.v1=1']);
    // The edit is not announced as a message of its own either.
    expect(events(mentions.edit)).toEqual(['']);
    expect(
      sql(
        `select count(*) from notification n join outbox o on o.id=n.outbox_id where o.kind='chat.message.text.changed.v1' and o.payload->>'room_id'='${post.room.id}'`
      )
    ).toBe('0');
  });

  test('closing comments stops an edit that is already open, with one message and the text kept', async () => {
    const text = `Kept as it was ${run}`;
    const typed = `Typed before comments closed ${run}`;
    const event = await addComment(author, text);
    await action(author, text, 'Edit').click();
    await editor(author).fill(typed);

    // Any other failure gives the general message, once, and also keeps the text: a lost connection, and a refusal
    // that has the same status as closed comments but another error code.
    const send = '**/send/m.room.message/**';
    for (const fail of [
      (route: Route) => route.abort(),
      (route: Route) => route.fulfill({ status: 403, json: { errcode: 'M_UNKNOWN', error: 'forbidden' } }),
    ]) {
      await author.page.route(send, fail);
      await save(author).click();
      await expectOneToast(author, FAILED);
      await expect(editor(author)).toHaveValue(typed);
      await evidence(author, 'us3-other-failure-general-message');
      await author.page.unroute(send);
      await expect(toasts(author)).toHaveCount(0, { timeout: 30_000 });
    }

    // The administrator closes comments in the post's own settings.
    await admin.page.getByRole('dialog', { name: title }).getByRole('button', { name: 'Settings' }).click();
    await admin.page.getByRole('menuitem', { name: 'Edit', exact: true }).click();
    const form = admin.page.getByRole('dialog', { name: 'Edit Post' });
    await form.getByRole('button', { name: 'More options' }).click();
    await form.getByRole('switch', { name: 'Allow comments' }).click();
    await form.getByRole('button', { name: 'Save', exact: true }).click();
    await expect
      .poll(async () => (await gql<{ post: { commentsEnabled: boolean } }>(admin, `{ post(id: "${post.id}") { commentsEnabled } }`)).post.commentsEnabled)
      .toBe(false);

    await expect(editor(author)).toHaveValue(typed);
    const refused = await nextSend(author, () => save(author).click());
    expect(refused).toMatchObject({ status: 403, errcode: 'M_FORBIDDEN' });
    await expectOneToast(author, REFUSED);
    await expect(editor(author)).toHaveValue(typed);
    await evidence(author, 'us3-comments-closed-refused-text-kept');
    await expect(comment(member, text)).not.toContainText('Edited');

    // From then on nobody is offered Edit, the comment is as it was, and the server refuses a direct edit too.
    for (const who of [author, member, admin]) {
      await openPost(who);
      await expect(comment(who, text)).toBeVisible({ timeout: 30_000 });
      await expect(comment(who, text)).not.toContainText('Edited');
      await expect(who.page.getByText(typed)).toHaveCount(0);
      await expect(who.page.getByRole('dialog', { name: title }).getByRole('button', { name: 'Edit', exact: true })).toHaveCount(0);
    }
    await evidence(author, 'us3-comments-closed-no-edit-after-reload');
    expectRefused(await directEdit(author, event, `Slipped in after closing ${run}`));

    // With comments open again the very same request is accepted.
    await gql(admin, `mutation { updatePost(id: "${post.id}", commentsEnabled: true) { node { id } } }`);
    expectAccepted(await directEdit(author, event, `Changed after reopening ${run}`));
    await openPost(member);
    await expect(comment(member, `Changed after reopening ${run}`)).toContainText('Edited', { timeout: 30_000 });
  });
});
