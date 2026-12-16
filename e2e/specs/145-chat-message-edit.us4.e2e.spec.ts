import { type Browser, type Locator, type Page, expect, test } from '@playwright/test';
import { LoginPage } from '../fixtures/loginPage';

/**
 * workspace#145-chat-message-edit, US4 (AC10): edits travel between Element and the web client.
 *
 * AS1: an Element-shaped replacement (top-level " * …" fallback, HTML formatted_body, m.new_content,
 *      empty m.mentions, m.relates_to m.replace) sent through the Matrix API shows in place, with the
 *      Edited label, for the sender and the other member, and no " * " fallback text.
 * AS2: an edit made in the web client is stored and served by /messages as the standard Matrix
 *      replacement: m.relates_to {rel_type: m.replace, event_id: <original>}, body "* <new>",
 *      m.new_content {msgtype: m.text, body: <new>}, and no m.mentions anywhere.
 *
 * Raw Matrix requests run from the signed-in page with the two session headers the client itself sent
 * (the gateway refuses a cookie request without them), and each has a positive control.
 *
 * Headless by default (root playwright.config.ts). Needs a live stack and two accounts that can open a
 * 1:1 chat with each other:
 *   ALKEMIO_BASE_URL, AUTH_TEST_HARNESS_PASSWORD,
 *   E2E_CHAT_SENDER_EMAIL + E2E_CHAT_SENDER_NAME, E2E_CHAT_READER_EMAIL + E2E_CHAT_READER_NAME
 *   (the names are the accounts' display names as the chat shows them).
 */

const SENDER_EMAIL = process.env.E2E_CHAT_SENDER_EMAIL ?? '';
const SENDER_NAME = process.env.E2E_CHAT_SENDER_NAME ?? '';
const READER_EMAIL = process.env.E2E_CHAT_READER_EMAIL ?? '';
const READER_NAME = process.env.E2E_CHAT_READER_NAME ?? '';

type SessionHeaders = Record<string, string>;
type Session = { page: Page; headers: () => SessionHeaders; close: () => Promise<void> };
type SendRecord = { url: string; body: Record<string, unknown>; status: number; eventId?: string };

const escapeRe = (s: string) => s.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');

async function signIn(browser: Browser, email: string): Promise<Session> {
  const context = await browser.newContext({ locale: 'en-US', viewport: { width: 1400, height: 900 } });
  const page = await context.newPage();
  let headers: SessionHeaders | undefined;
  page.on('request', request => {
    if (!request.url().includes('/_matrix/')) return;
    const h = request.headers();
    if (h['x-alkemio-client-instance']) {
      headers = { 'X-Alkemio-Client': h['x-alkemio-client'], 'X-Alkemio-Client-Instance': h['x-alkemio-client-instance'] };
    }
  });
  await new LoginPage(page).login(email);
  // The cookie banner (button "Accept all") comes back after sign-in and covers the chat launcher.
  const accept = page.getByRole('button', { name: /^Accept all$/i });
  await accept
    .waitFor({ state: 'visible', timeout: 8_000 })
    .then(() => accept.click())
    .catch(() => undefined);
  // Accepting shows a "Cookie settings saved." toast over the chat launcher; a pointer resting on it
  // keeps it open, so move the pointer away and wait for it to leave before any click near the launcher.
  await page.mouse.move(0, 0);
  await expect(page.locator('[data-sonner-toast]')).toHaveCount(0, { timeout: 20_000 });
  return {
    page,
    headers: () => {
      if (!headers) throw new Error('no Matrix request seen yet: session headers unknown');
      return headers;
    },
    close: () => context.close(),
  };
}

async function rawMatrix(session: Session, method: string, path: string, body?: unknown) {
  return session.page.evaluate(
    async ({ method, path, body, hdr }) => {
      const headers: Record<string, string> = { ...hdr };
      if (body !== undefined) headers['Content-Type'] = 'application/json';
      const response = await fetch(path, {
        method,
        credentials: 'include',
        headers,
        body: body === undefined ? undefined : JSON.stringify(body),
      });
      return { status: response.status, json: await response.json().catch(() => null) };
    },
    { method, path, body, hdr: session.headers() }
  );
}

const threadPanel = (page: Page): Locator =>
  page
    .locator('[role=dialog]')
    .filter({ has: page.getByRole('textbox', { name: /Write a message/ }) })
    .last();

const bubbleTexts = (page: Page) =>
  threadPanel(page)
    .locator('div.rounded-2xl')
    .evaluateAll(els =>
      els
        .filter(el => el.className.includes('max-w-[85%]'))
        .map(el => (el as HTMLElement).innerText.replace(/\s+/g, ' ').trim())
    );

async function openConversation(page: Page, counterpartName: string, canCreate: boolean) {
  await page.getByRole('button', { name: 'Open chat' }).click();
  const list = page.getByRole('dialog', { name: 'Chat' });
  await expect(list.getByRole('searchbox')).toBeVisible();
  const row = list.getByRole('button', { name: new RegExp(`^${escapeRe(counterpartName)}`) }).first();
  if (await row.isVisible({ timeout: 5_000 }).catch(() => false)) {
    await row.click();
  } else {
    if (!canCreate) throw new Error(`no conversation with ${counterpartName}`);
    await list.getByRole('button', { name: 'New message' }).click();
    const dialog = page.getByRole('dialog', { name: 'New message' });
    await dialog.getByRole('textbox', { name: 'Search people…' }).fill(counterpartName);
    await dialog.getByRole('button', { name: new RegExp(escapeRe(counterpartName)) }).click();
    await dialog.getByRole('button', { name: 'Start chat' }).click();
  }
  await expect(threadPanel(page).getByRole('textbox', { name: /Write a message/ })).toBeVisible();
}

test.describe('145 US4 — edits travel between Element and the web client', () => {
  test.skip(
    !SENDER_EMAIL || !READER_EMAIL || !SENDER_NAME || !READER_NAME,
    'E2E_CHAT_SENDER_EMAIL/_NAME and E2E_CHAT_READER_EMAIL/_NAME are required'
  );

  let sender: Session;
  let reader: Session;
  const sends: SendRecord[] = [];
  const tag = Date.now().toString(36);

  test.beforeAll(async ({ browser }) => {
    sender = await signIn(browser, SENDER_EMAIL);
    reader = await signIn(browser, READER_EMAIL);
    sender.page.on('response', async response => {
      const request = response.request();
      if (request.method() !== 'PUT' || !/\/send\/m\.room\.message\//.test(response.url())) return;
      const json = await response.json().catch(() => null);
      sends.push({ url: response.url(), body: request.postDataJSON(), status: response.status(), eventId: json?.event_id });
    });
  });

  test.afterAll(async () => {
    await sender?.close();
    await reader?.close();
  });

  async function sendFromUi(text: string): Promise<SendRecord> {
    const before = sends.length;
    const composer = threadPanel(sender.page).getByRole('textbox', { name: /Write a message/ });
    await composer.fill(text);
    await sender.page.keyboard.press('Enter');
    await expect.poll(() => sends.length).toBeGreaterThan(before);
    const record = sends[sends.length - 1];
    expect(record.status).toBe(200);
    expect(record.eventId).toBeTruthy();
    await expect(threadPanel(sender.page).getByText(text, { exact: true })).toBeVisible();
    return record;
  }

  const roomOf = (record: SendRecord) => decodeURIComponent(record.url.match(/\/rooms\/([^/]+)\/send/)![1]);

  test('AS1 and AS2', async () => {
    test.setTimeout(180_000);
    await openConversation(sender.page, READER_NAME, true);
    await sendFromUi(`us4 before ${tag}`);
    const target = await sendFromUi(`us4 target ${tag}`);
    await sendFromUi(`us4 after ${tag}`);
    const room = encodeURIComponent(roomOf(target));

    await openConversation(reader.page, SENDER_NAME, false);
    await expect(threadPanel(reader.page).getByText(`us4 after ${tag}`, { exact: true })).toBeVisible({
      timeout: 20_000,
    });

    // ---- AS1: Element -> web
    const text = `from element ${tag}`;
    const elementEdit = {
      msgtype: 'm.text',
      body: ` * ${text}`,
      format: 'org.matrix.custom.html',
      formatted_body: ` * <b>${text}</b>`,
      'm.new_content': {
        msgtype: 'm.text',
        body: text,
        format: 'org.matrix.custom.html',
        formatted_body: `<b>${text}</b>`,
        'm.mentions': {},
      },
      'm.mentions': {},
      'm.relates_to': { rel_type: 'm.replace', event_id: target.eventId },
    };
    const put = await rawMatrix(
      sender,
      'PUT',
      `/_matrix/client/v3/rooms/${room}/send/m.room.message/us4-element-${tag}`,
      elementEdit
    );
    // Positive control: the request passed the session boundary and was admitted as an edit.
    expect(put.status).toBe(200);
    expect(put.json?.event_id).toBeTruthy();

    for (const session of [sender, reader]) {
      const bubble = threadPanel(session.page).locator('div.rounded-2xl').filter({ hasText: text });
      await expect(bubble.getByText('Edited', { exact: true })).toBeVisible({ timeout: 20_000 });
      const texts = await bubbleTexts(session.page);
      // In place: same neighbours above and below, one bubble, no fallback text, no old text.
      expect(texts.slice(-3)).toEqual([`us4 before ${tag}`, `${text} Edited`, `us4 after ${tag}`]);
      expect(texts.filter(t => t.includes(text))).toHaveLength(1);
      expect(texts.some(t => t.includes('* from element'))).toBe(false);
      expect(texts.some(t => t.includes(`us4 target ${tag}`))).toBe(false);
    }

    // ---- AS2: web -> Element
    const original = await sendFromUi(`us4 web original ${tag}`);
    const panel = threadPanel(sender.page);
    const originalBubble = panel.locator('div.rounded-2xl').filter({ hasText: `us4 web original ${tag}` }).last();
    await originalBubble.hover();
    await originalBubble.locator('xpath=..').getByRole('button', { name: 'Edit', exact: true }).click();
    await expect(panel.getByText('Editing message')).toBeVisible();
    const edited = `us4 web edited ${tag}`;
    const before = sends.length;
    await panel.getByRole('textbox', { name: /Write a message/ }).fill(edited);
    await sender.page.keyboard.press('Enter');
    await expect.poll(() => sends.length).toBeGreaterThan(before);
    const webEdit = sends[sends.length - 1];
    expect(webEdit.status).toBe(200);

    for (const session of [sender, reader]) {
      const bubble = threadPanel(session.page).locator('div.rounded-2xl').filter({ hasText: edited });
      await expect(bubble.getByText('Edited', { exact: true })).toBeVisible({ timeout: 20_000 });
    }

    const messages = await rawMatrix(sender, 'GET', `/_matrix/client/v3/rooms/${room}/messages?dir=b&limit=5`);
    expect(messages.status).toBe(200);
    const chunk: Array<{ event_id: string; type: string; content: Record<string, unknown> }> = messages.json.chunk;
    // Positive control: the window reaches back to the original.
    expect(chunk.some(e => e.event_id === original.eventId)).toBe(true);
    // By its id, not by its position: another client may have written to the room since.
    const stored = chunk.find(e => e.event_id === webEdit.eventId);
    if (!stored) throw new Error(`the web edit ${webEdit.eventId} is not among the room's last events`);
    expect(stored.type).toBe('m.room.message');
    expect(stored.content['m.relates_to']).toEqual({ rel_type: 'm.replace', event_id: original.eventId });
    expect(stored.content.body).toBe(`* ${edited}`);
    expect(stored.content['m.new_content']).toEqual({ msgtype: 'm.text', body: edited });
    expect(JSON.stringify(stored.content)).not.toContain('m.mentions');
  });
});
