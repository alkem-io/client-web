import { type Browser, type BrowserContext, expect, type Locator, type Page, test } from '@playwright/test';

/**
 * @forge-acceptance
 * workspace#145-chat-message-edit — US3: only the sender can edit, and the server says so (alkem-io/alkemio#2203).
 *
 * Headless, three browser contexts at once: the sender (E2E_SENDER_EMAIL, seed-0001, who creates the group and so
 * holds the room's admin credential), another member (E2E_MEMBER_EMAIL, seed-0002) and a platform administrator
 * (E2E_PLATFORM_ADMIN_EMAIL, admin@alkem.io, found in the people picker by its display name,
 * E2E_PLATFORM_ADMIN_NAME). The sender starts a group with the other two through the chat popup.
 *
 *   AS1  another member, and the group admin, PUT a Matrix replacement of someone else's message: 403 from edit
 *        admission (not the session boundary); every view still shows the original text, without "Edited".
 *   AS2  the platform administrator does the same to the sender's message: the same 403, the same unchanged views.
 *   AS3  the sender PUTs a replacement with an empty / whitespace-only body: 400 M_INVALID_PARAM "empty replacement";
 *        the message is unchanged in every view, also after a reload.
 *
 * Raw Matrix requests follow the walk's raw-request rule: sent from the account's signed-in page with
 * fetch(credentials: 'include') and the X-Alkemio-Client / X-Alkemio-Client-Instance headers copied from a Matrix
 * request the client itself made in that context. Every refusal has a positive control in the same step: the same
 * account edits its OWN message with the same request shape and gets 200 with an event_id, and that edit shows
 * "Edited" in every view (so "unchanged" is not just a view that never updates).
 *
 * Env: E2E_BASE_URL (default http://localhost:3600), E2E_PASSWORD (required), E2E_SENDER_EMAIL, E2E_MEMBER_EMAIL,
 * E2E_PLATFORM_ADMIN_EMAIL, E2E_PLATFORM_ADMIN_NAME (default "admin alkemio"), E2E_EVIDENCE_DIR (screenshots),
 * E2E_CHROMIUM_EXECUTABLE. Never runs headed.
 */
const BASE = process.env.E2E_BASE_URL ?? 'http://localhost:3600';
const PASSWORD = process.env.E2E_PASSWORD ?? '';
const SENDER = process.env.E2E_SENDER_EMAIL ?? 'seed-0001@dev.alkem.io';
const MEMBER = process.env.E2E_MEMBER_EMAIL ?? 'seed-0002@dev.alkem.io';
const PLATFORM_ADMIN = process.env.E2E_PLATFORM_ADMIN_EMAIL ?? 'admin@alkem.io';
const PLATFORM_ADMIN_NAME = process.env.E2E_PLATFORM_ADMIN_NAME ?? 'admin alkemio';
const EVIDENCE = process.env.E2E_EVIDENCE_DIR;
const SESSION_BOUNDARY_ERRORS = [
  'X-Alkemio-Client: web required',
  'platform origin required',
  'one client instance UUID required',
];

test.use({
  ...(process.env.E2E_CHROMIUM_EXECUTABLE
    ? { launchOptions: { executablePath: process.env.E2E_CHROMIUM_EXECUTABLE } }
    : {}),
});
test.describe.configure({ mode: 'serial' });
test.setTimeout(240_000);

type Send = { room: string; body: unknown; eventId?: string };
type Who = {
  tag: string;
  context: BrowserContext;
  page: Page;
  headers?: Record<string, string>;
  sends: Send[];
};
type RawResult = { status: number; json: { event_id?: string; errcode?: string; error?: string } | null };

const dismissBanners = async (page: Page) => {
  for (const name of ['Only necessary', 'Dismiss']) {
    const button = page.getByRole('button', { name, exact: true });
    if (await button.isVisible().catch(() => false)) await button.click();
  }
};

const signIn = async (browser: Browser, email: string, tag: string): Promise<Who> => {
  const context = await browser.newContext({ locale: 'en-US', viewport: { width: 1400, height: 900 } });
  const page = await context.newPage();
  const who: Who = { tag, context, page, sends: [] };
  page.on('request', request => {
    if (!request.url().includes('/_matrix/')) return;
    const headers = request.headers();
    if (headers['x-alkemio-client'] && headers['x-alkemio-client-instance']) {
      who.headers = {
        'X-Alkemio-Client': headers['x-alkemio-client'],
        'X-Alkemio-Client-Instance': headers['x-alkemio-client-instance'],
      };
    }
  });
  page.on('response', async response => {
    const match = response.url().match(/\/_matrix\/client\/v3\/rooms\/([^/]+)\/send\/m\.room\.message\//);
    if (!match || response.request().method() !== 'PUT') return;
    const json = await response.json().catch(() => null);
    let body: unknown = null;
    try {
      body = JSON.parse(response.request().postData() ?? 'null');
    } catch {
      body = null;
    }
    who.sends.push({ room: decodeURIComponent(match[1]), body, eventId: json?.event_id });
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
  await page.waitForTimeout(2500);
  await dismissBanners(page);
  return who;
};

/** The chat popup: named "Chat" on the list and after the conversation once a thread is open. */
const chat = (who: Who): Locator =>
  who.page
    .getByRole('dialog')
    .filter({ has: who.page.getByRole('banner').getByRole('button', { name: 'Close chat' }) });
const composer = (who: Who) => chat(who).getByRole('textbox', { name: /Write a message/ });
const bubble = (who: Who, text: string) => chat(who).locator('div.rounded-2xl', { hasText: text }).first();

const openChatList = async (who: Who) => {
  if (!(await chat(who).isVisible().catch(() => false))) {
    await who.page.getByRole('button', { name: 'Open chat' }).click();
  }
  const back = chat(who).getByRole('button', { name: 'Back to conversations' });
  if (await back.isVisible().catch(() => false)) await back.click();
  await expect(chat(who)).toBeVisible();
};

const openConversationShowing = async (who: Who, text: string) => {
  await openChatList(who);
  const row = chat(who).getByRole('listitem').filter({ hasText: text }).first();
  await row.getByRole('button').first().click({ timeout: 30_000 });
  await expect(composer(who)).toBeVisible();
};

const sendViaUi = async (who: Who, text: string): Promise<Send> => {
  const from = who.sends.length;
  await composer(who).fill(text);
  await composer(who).press('Enter');
  await expect
    .poll(() => who.sends.slice(from).find(s => (s.body as { body?: string })?.body === text && s.eventId), {
      timeout: 20_000,
    })
    .toBeTruthy();
  return who.sends.slice(from).find(s => (s.body as { body?: string })?.body === text && s.eventId) as Send;
};

let txn = 0;
const rawEdit = async (who: Who, room: string, original: string, newBody: string): Promise<RawResult> => {
  expect(who.headers, `${who.tag}: the client made no Matrix request to copy headers from`).toBeTruthy();
  txn += 1;
  const url = `${BASE}/_matrix/client/v3/rooms/${encodeURIComponent(room)}/send/m.room.message/us3-${Date.now()}-${txn}`;
  const body = JSON.stringify({
    msgtype: 'm.text',
    body: `* ${newBody}`,
    'm.new_content': { msgtype: 'm.text', body: newBody },
    'm.relates_to': { rel_type: 'm.replace', event_id: original },
  });
  return who.page.evaluate(
    async ({ url, headers, body }) => {
      const response = await fetch(url, {
        method: 'PUT',
        credentials: 'include',
        headers: { ...headers, 'Content-Type': 'application/json' },
        body,
      });
      return { status: response.status, json: await response.json().catch(() => null) };
    },
    { url, headers: who.headers as Record<string, string>, body }
  );
};

const expectForbiddenByEditAdmission = (result: RawResult, what: string) => {
  expect(result.status, `${what}: ${JSON.stringify(result.json)}`).toBe(403);
  expect(result.json?.errcode).toBe('M_FORBIDDEN');
  for (const boundary of SESSION_BOUNDARY_ERRORS) expect(result.json?.error ?? '').not.toContain(boundary);
};

const expectAccepted = (result: RawResult, what: string) => {
  expect(result.status, `${what}: ${JSON.stringify(result.json)}`).toBe(200);
  expect(result.json?.event_id).toBeTruthy();
};

const expectUnedited = async (who: Who, text: string) => {
  await expect(bubble(who, text)).toBeVisible();
  await expect(bubble(who, text)).not.toContainText('Edited');
  await expect(bubble(who, text)).not.toContainText('hijacked');
};

const evidence = async (who: Who, name: string) => {
  if (EVIDENCE) await who.page.screenshot({ path: `${EVIDENCE}/${name}.png` });
};

test.describe('145 US3 — only the sender can edit, and the server says so', () => {
  test.skip(!PASSWORD, 'Set E2E_PASSWORD (the stack accounts’ password) and run the local stack.');

  const run = Date.now().toString(36);
  const ORIGINAL = `US3 original by sender ${run}`;
  let sender: Who;
  let member: Who;
  let platformAdmin: Who;
  let room = '';
  let original = '';

  test.beforeAll(async ({ browser }) => {
    [sender, member, platformAdmin] = await Promise.all([
      signIn(browser, SENDER, 'sender'),
      signIn(browser, MEMBER, 'member'),
      signIn(browser, PLATFORM_ADMIN, 'platform-admin'),
    ]);
    await Promise.all([sender, member, platformAdmin].map(openChatList));

    // The sender starts a group with the member and the platform administrator through the popup.
    await chat(sender).getByRole('button', { name: 'New message' }).click();
    const dialog = sender.page.getByRole('dialog', { name: 'New message' });
    for (const [query, pick] of [
      [MEMBER.split('@')[0], new RegExp(MEMBER.split('@')[0], 'i')],
      [
        PLATFORM_ADMIN_NAME.split(' ')[0],
        new RegExp(PLATFORM_ADMIN_NAME.replace(/[.*+?^${}()|[\]\\]/g, '\\$&'), 'i'),
      ],
    ] as const) {
      await dialog.getByRole('textbox').first().fill(query);
      await dialog.getByRole('button', { name: pick }).first().click({ timeout: 15_000 });
    }
    await dialog.getByRole('button', { name: 'Start group chat' }).click();
    await expect(composer(sender)).toBeVisible({ timeout: 30_000 });

    const sent = await sendViaUi(sender, ORIGINAL);
    room = sent.room;
    original = sent.eventId as string;
    await openConversationShowing(member, ORIGINAL);
    await openConversationShowing(platformAdmin, ORIGINAL);
    for (const who of [sender, member, platformAdmin]) await expect(bubble(who, ORIGINAL)).toBeVisible();
  });

  test.afterAll(async () => {
    await Promise.all([sender, member, platformAdmin].filter(Boolean).map(who => who.context.close()));
  });

  test('US3-AS2: a platform administrator cannot edit the sender’s message', async () => {
    const own = await sendViaUi(platformAdmin, `US3 admin own ${run}`);
    expectAccepted(await rawEdit(platformAdmin, room, own.eventId as string, `US3 admin own edited ${run}`), 'control');
    expectForbiddenByEditAdmission(
      await rawEdit(platformAdmin, room, original, `hijacked by admin ${run}`),
      'platform admin edits the sender’s message'
    );
    for (const who of [sender, member, platformAdmin]) {
      await expect(bubble(who, `US3 admin own edited ${run}`)).toContainText('Edited');
      await expectUnedited(who, ORIGINAL);
    }
    await evidence(platformAdmin, 'us3-spec-AS2-platform-admin-view');
  });

  test('US3-AS1: another member, and the group admin, cannot edit someone else’s message', async () => {
    const own = await sendViaUi(member, `US3 member own ${run}`);
    expectAccepted(await rawEdit(member, room, own.eventId as string, `US3 member own edited ${run}`), 'control');
    expectForbiddenByEditAdmission(
      await rawEdit(member, room, original, `hijacked by member ${run}`),
      'member edits the sender’s message'
    );

    // The group's creator holds the room's admin credential; it tries to edit the member's message.
    const target = await sendViaUi(member, `US3 member target ${run}`);
    const senderOwn = await sendViaUi(sender, `US3 sender second ${run}`);
    expectAccepted(await rawEdit(sender, room, senderOwn.eventId as string, `US3 sender second edited ${run}`), 'control');
    expectForbiddenByEditAdmission(
      await rawEdit(sender, room, target.eventId as string, `hijacked by group admin ${run}`),
      'group admin edits the member’s message'
    );
    for (const who of [sender, member, platformAdmin]) {
      await expect(bubble(who, `US3 member own edited ${run}`)).toContainText('Edited');
      await expect(bubble(who, `US3 sender second edited ${run}`)).toContainText('Edited');
      await expectUnedited(who, ORIGINAL);
      await expectUnedited(who, `US3 member target ${run}`);
      await expect(chat(who).getByText(/hijacked by/)).toHaveCount(0);
    }
    await evidence(member, 'us3-spec-AS1-member-view');
  });

  test('US3-AS3: the sender cannot save an empty or whitespace-only edit', async () => {
    for (const blank of ['', '   ']) {
      const result = await rawEdit(sender, room, original, blank);
      expect(result.status, JSON.stringify(result.json)).toBe(400);
      expect(result.json?.errcode).toBe('M_INVALID_PARAM');
      expect(result.json?.error).toBe('empty replacement');
    }
    for (const who of [sender, member, platformAdmin]) {
      await who.page.reload();
      await who.page.waitForTimeout(2500);
      await dismissBanners(who.page);
      await openConversationShowing(who, run);
      await expect(bubble(who, `US3 admin own edited ${run}`)).toBeVisible({ timeout: 30_000 });
      await expectUnedited(who, ORIGINAL);
    }
    await evidence(sender, 'us3-spec-AS3-sender-view-after-reload');
  });
});
