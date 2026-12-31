import { execFileSync } from 'node:child_process';
import { writeFileSync } from 'node:fs';
import { type Browser, type BrowserContext, expect, type Locator, type Page, test } from '@playwright/test';
import { pickFromMessageMenu } from '../fixtures/chatMessage';

/**
 * @foundry-acceptance
 * Acceptance walk: what a deletion leaves behind.
 *
 * Accounts on a local stack: SENDER deletes its own messages through the chat popup; RECEIVER watches the same 1:1
 * conversation in two contexts (one with the popup open, one with it closed for the launcher badge); NEWER is only a
 * partner for a newer conversation so the walked row sits below it, and the third member of a group.
 *
 *   Quotes:  RECEIVER replies to "secret plan"; SENDER deletes it. Both views keep the reply with its own text and its
 *        quote says "Message deleted"; "secret plan" is nowhere on either page; the same after a reload.
 *   Attachments:  SENDER sends an image and a file through "Attach files"; each offers Delete; after Confirm both views show
 *        "Message deleted" in place and no image or download for it; the same after a reload. (E2E_COMPOSE) the
 *        message rows no longer reference their media locator.
 *   Chat list:  With the deleted message the newest, the chat-list preview in both views drops its text, the row keeps its
 *        place (never moves up) and gains no unread badge. Also in a group.
 *   Silence:  The delete sends exactly one PUT .../redact/ and nothing else; RECEIVER's row badge, launcher badge and chat
 *        sound stay unchanged; (E2E_COMPOSE) no outbox, notification or delivery row; (E2E_MAIL_URL) no mail. A
 *        control message afterwards proves the same observers do react.
 *
 * Env: E2E_BASE_URL (default http://localhost:3700), E2E_PASSWORD (required), E2E_SENDER_EMAIL
 * (us2del-sender@dev.alkem.io), E2E_RECEIVER_EMAIL (us2del-receiver@dev.alkem.io), E2E_NEWER_EMAIL
 * (us2del-third@dev.alkem.io), E2E_COMPOSE (the stack's compose wrapper, for the PostgreSQL checks), E2E_MAIL_URL
 * (the stack's mail catcher), E2E_EVIDENCE_DIR (screenshots), E2E_CHROMIUM_EXECUTABLE, E2E_PW_WS_ENDPOINT (a
 * `playwright run-server` to drive a headless browser in a container). The accounts are verified Kratos identities
 * with E2E_PASSWORD, in English, used by no other walk at the same time. Never runs headed.
 */
const BASE = process.env.E2E_BASE_URL ?? 'http://localhost:3700';
const PASSWORD = process.env.E2E_PASSWORD ?? '';
const SENDER = process.env.E2E_SENDER_EMAIL ?? 'us2del-sender@dev.alkem.io';
const RECEIVER = process.env.E2E_RECEIVER_EMAIL ?? 'us2del-receiver@dev.alkem.io';
const NEWER = process.env.E2E_NEWER_EMAIL ?? 'us2del-third@dev.alkem.io';
const COMPOSE = process.env.E2E_COMPOSE;
const MAIL = process.env.E2E_MAIL_URL;
const EVIDENCE = process.env.E2E_EVIDENCE_DIR;
const STAMP = Date.now().toString(36);
const QUIET_MS = 6500;
const DELETED = 'Message deleted';

test.use({
  headless: true,
  ...(process.env.E2E_CHROMIUM_EXECUTABLE
    ? { launchOptions: { executablePath: process.env.E2E_CHROMIUM_EXECUTABLE } }
    : {}),
  ...(process.env.E2E_PW_WS_ENDPOINT ? { connectOptions: { wsEndpoint: process.env.E2E_PW_WS_ENDPOINT } } : {}),
});
test.describe.configure({ mode: 'serial' });

type Who = {
  email: string;
  context: BrowserContext;
  page: Page;
  headers?: Record<string, string>;
  userId?: string;
  /** Every non-GET Matrix client request this page sent, in order. */
  writes: string[];
};

const sleep = (ms: number) => new Promise(resolve => setTimeout(resolve, ms));
const record: Record<string, unknown> = { stamp: STAMP };
const writeRecord = () => {
  if (EVIDENCE) writeFileSync(`${EVIDENCE}/153-us2-walk-log.json`, JSON.stringify(record, null, 1));
};
const shot = async (page: Page, name: string) => {
  if (EVIDENCE) await page.screenshot({ path: `${EVIDENCE}/153-us2-${name}.png` });
};

/** Counts every play() of a media element, so a chat sound is observable without audio. */
const countPlays = () => {
  (window as unknown as { __plays: string[] }).__plays = [];
  HTMLMediaElement.prototype.play = function play(this: HTMLMediaElement) {
    (window as unknown as { __plays: string[] }).__plays.push(this.src);
    return Promise.resolve();
  };
};
const chatPlays = (who: Who) =>
  who.page.evaluate(
    () => (window as unknown as { __plays: string[] }).__plays.filter(src => src.includes('/sounds/chat')).length
  );

const signIn = async (browser: Browser, email: string): Promise<Who> => {
  const context = await browser.newContext({ locale: 'en-US', viewport: { width: 1400, height: 900 } });
  await context.addInitScript(countPlays);
  const page = await context.newPage();
  const who: Who = { email, context, page, writes: [] };
  page.on('request', request => {
    const headers = request.headers();
    if (!who.headers && request.url().includes('/_matrix/') && headers['x-alkemio-client']) {
      who.headers = { 'X-Alkemio-Client': headers['x-alkemio-client'] };
    }
    if (request.url().includes('/_matrix/client/') && request.method() !== 'GET' && request.method() !== 'OPTIONS') {
      who.writes.push(`${request.method()} ${new URL(request.url()).pathname}`);
    }
  });
  await page.goto(`${BASE}/`);
  await page.getByRole('button', { name: /only necessary/i }).click({ timeout: 5000 }).catch(() => {});
  await page.getByRole('link', { name: /log ?in|sign ?in/i }).first().click({ timeout: 15000 });
  await page.waitForURL(/login/, { timeout: 20000 });
  await page.getByRole('textbox', { name: /E-?Mail/i }).fill(email);
  await page.getByLabel(/^Password/).fill(PASSWORD);
  await page.getByRole('button', { name: 'Sign in', exact: true }).click();
  await page.waitForURL(/home/, { timeout: 30000 });
  await page.getByRole('button', { name: /only necessary/i }).click({ timeout: 8000 }).catch(() => {});
  await expect.poll(() => Boolean(who.headers), { timeout: 60000 }).toBe(true);
  who.userId = (await matrix(who, 'GET', '/account/whoami')).json.user_id;
  return who;
};

/** A raw Matrix request from the signed-in page, with the session header the client itself sent. */
const matrix = (who: Who, method: string, path: string, body?: unknown) =>
  who.page.evaluate(
    async ({ url, method, headers, body }) => {
      const response = await fetch(url, {
        method,
        credentials: 'include',
        headers: { ...headers, 'Content-Type': 'application/json' },
        body: body === undefined ? undefined : JSON.stringify(body),
      });
      return { status: response.status, json: await response.json().catch(() => null) };
    },
    { url: `${BASE}/_matrix/client/v3${path}`, method, headers: who.headers ?? {}, body }
  );

const sendRaw = async (who: Who, roomId: string, text: string) => {
  const answer = await matrix(
    who,
    'PUT',
    `/rooms/${encodeURIComponent(roomId)}/send/m.room.message/${crypto.randomUUID()}`,
    { msgtype: 'm.text', body: text }
  );
  expect(answer.status, JSON.stringify(answer.json)).toBe(200);
  return answer.json.event_id as string;
};

/** The direct room between `who` and `peer`, created when there is none. */
const directRoom = async (who: Who, peer: Who) => {
  const created = await matrix(who, 'POST', '/createRoom', { is_direct: true, invite: [peer.userId] });
  if (created.status === 200) return created.json.room_id as string;
  const direct = await matrix(who, 'GET', `/user/${encodeURIComponent(who.userId!)}/account_data/m.direct`);
  const room = direct.json?.[peer.userId!]?.[0];
  expect(room, `no direct room with ${peer.userId}: ${JSON.stringify(created.json)}`).toBeTruthy();
  return room as string;
};

const psql = (sql: string) =>
  COMPOSE
    ? execFileSync(COMPOSE, ['exec', '-T', 'postgres', 'psql', '-U', 'alkemio', '-d', 'alkemio', '-XAt', '-c', sql], {
        encoding: 'utf8',
      }).trim()
    : undefined;
const uuidOf = (matrixId: string) => matrixId.replace(/^[$!@]/, '').split(':')[0];
/**
 * What a delete must not produce for the receiver: notification or delivery rows. `outbox` is the newest outbox id, so
 * the rows a step wrote for one room can be read back with `roomOutboxSince`.
 */
const sideEffects = () => {
  const out = psql(
    `SELECT (SELECT coalesce(max(id), 0) FROM outbox) || '|' || (SELECT count(*) FROM notification n JOIN "user" u ON u.id = n.recipient_id WHERE u.email = '${RECEIVER}') || '|' || (SELECT count(*) FROM notification_delivery d JOIN "user" u ON u.id = d.recipient_id WHERE u.email = '${RECEIVER}')`
  );
  if (out === undefined) return undefined;
  const [outbox, notifications, deliveries] = out.split('|').map(Number);
  return { outbox, notifications, deliveries };
};
/** The outbox rows written for a room after an outbox id, as `kind/operation/message`. */
const roomOutboxSince = (roomId: string, afterId: number) =>
  (
    psql(
      `SELECT coalesce(string_agg(kind || '/' || coalesce(payload->>'operation', '') || '/' || coalesce(payload->>'message_id', ''), ',' ORDER BY id), '') FROM outbox WHERE id > ${afterId} AND aggregate_id = '${uuidOf(roomId)}'`
    ) ?? ''
  )
    .split(',')
    .filter(Boolean);
const mailTotal = async () =>
  MAIL ? ((await (await fetch(`${MAIL}/api/v1/messages?limit=1`)).json()).total as number) : undefined;

// The conversation list: the popup dialog with the conversation search (a thread may hold lists of its own).
const listPanel = (page: Page) =>
  page.getByRole('dialog').filter({ has: page.getByRole('searchbox', { name: 'Search conversations…' }) }).first();
const messageEl = (page: Page, text: string) => page.locator('[data-chat-message]').filter({ hasText: text }).last();
const messageById = (page: Page, eventId: string) => page.locator(`[data-chat-message][data-message-id="${eventId}"]`);

const openList = async (page: Page) => {
  const launcher = page.getByRole('button', { name: 'Open chat' });
  const back = page.getByRole('button', { name: 'Back to conversations' });
  const rows = listPanel(page).locator('ul[role="list"] > li');
  // After a load the popup is closed; after a thread it shows Back; otherwise the list is already up.
  await expect(launcher.or(back).or(rows.first())).toBeVisible({ timeout: 30000 });
  if (await launcher.isVisible().catch(() => false)) await launcher.click();
  if (await back.isVisible().catch(() => false)) await back.click();
  await rows.first().waitFor({ timeout: 30000 });
};
const openThread = async (page: Page, rowMarker: string, expectText: string) => {
  await openList(page);
  await listPanel(page).locator('ul[role="list"] > li').filter({ hasText: rowMarker }).getByRole('button').first().click();
  await expect(messageEl(page, expectText)).toBeVisible({ timeout: 20000 });
};

type Row = { name: string; time: string; preview: string; badge: string | null };
const listRows = (page: Page): Promise<Row[]> =>
  listPanel(page)
    .locator('ul[role="list"] > li')
    .evaluateAll(items =>
      items.map(item => {
        const button = item.querySelector('button')!;
        const text = (selector: string) => button.querySelector(selector)?.textContent?.trim() ?? '';
        return {
          name: text('.text-body'),
          time: text('.shrink-0.text-caption'),
          preview: text('.truncate.text-caption'),
          badge: button.querySelector('[class*="min-w-5"]')?.textContent?.trim() ?? null,
        };
      })
    );
const rowOf = (rows: Row[], name: string) => rows.findIndex(row => row.name === name);
const launcherBadge = (page: Page) =>
  page
    .locator('button.fixed[aria-expanded="false"]')
    .locator('span > span[aria-hidden="true"]')
    .textContent({ timeout: 1000 })
    .catch(() => null);

/** Delete through the UI: hover, Delete in the message's menu, then Confirm in the dialog. Returns the Matrix writes it caused. */
const deleteInUi = async (sender: Who, message: Locator) => {
  const page = sender.page;
  await message.hover();
  await pickFromMessageMenu(message, 'Delete');
  const dialog = page.getByRole('alertdialog').or(page.getByRole('dialog', { name: 'Delete this message?' }));
  await expect(dialog.getByText('Delete this message?')).toBeVisible();
  const before = sender.writes.length;
  await dialog.getByRole('button', { name: 'Delete', exact: true }).click();
  await expect(page.getByText('Delete this message?')).toHaveCount(0);
  await expect(message.getByText(DELETED, { exact: true })).toBeVisible({ timeout: 15000 });
  await sleep(2500); // anything else the client would send for the delete
  return sender.writes.slice(before);
};

/** A deleted bubble: the placeholder, and no Reply, menu or reaction. */
const expectDeletedBubble = async (bubble: Locator) => {
  await expect(bubble.getByText(DELETED, { exact: true })).toBeVisible({ timeout: 20000 });
  await bubble.hover();
  for (const name of ['Reply', 'Message options', 'Add reaction']) {
    await expect(bubble.getByRole('button', { name, exact: true })).toHaveCount(0);
  }
};

const readConversation = async (receiver: Who, rowName: string, marker: string) => {
  const page = receiver.page;
  await openList(page);
  await listPanel(page).locator('ul[role="list"] > li').filter({ hasText: rowName }).getByRole('button').first().click();
  await expect(messageEl(page, marker)).toBeVisible({ timeout: 20000 });
  await sleep(2500);
  await page.getByRole('button', { name: 'Back to conversations' }).click();
  await expect
    .poll(
      async () => {
        const row = (await listRows(page)).find(candidate => candidate.name === rowName);
        return row ? row.badge : 'row not found';
      },
      { timeout: 20000 }
    )
    .toBeNull();
};

const PDF = Buffer.from(
  '%PDF-1.1\n1 0 obj<</Type/Catalog/Pages 2 0 R>>endobj\n2 0 obj<</Type/Pages/Kids[3 0 R]/Count 1>>endobj\n3 0 obj<</Type/Page/Parent 2 0 R/MediaBox[0 0 72 72]>>endobj\ntrailer<</Root 1 0 R>>\n%%EOF\n'
);

test.describe('what a deletion leaves behind', () => {
  test.skip(!PASSWORD, 'Set E2E_PASSWORD (the stack accounts’ password) and run the local stack.');
  test.setTimeout(15 * 60_000);

  test('quotes, attachments, chat-list preview and silence after a delete', async ({ browser }) => {
    const sender = await signIn(browser, SENDER);
    const receiver = await signIn(browser, RECEIVER);
    const watcher = await signIn(browser, RECEIVER); // popup closed: the launcher badge
    const newer = await signIn(browser, NEWER);
    const m = `u2-${STAMP}`;
    const room = await directRoom(sender, receiver);
    const newerRoom = await directRoom(receiver, newer);
    const senderName = (await matrix(sender, 'GET', `/profile/${encodeURIComponent(sender.userId!)}`)).json
      ?.displayname as string;
    const receiverName = (await matrix(receiver, 'GET', `/profile/${encodeURIComponent(receiver.userId!)}`)).json
      ?.displayname as string;
    record.accounts = { sender: sender.userId, receiver: receiver.userId, senderName, receiverName, room };

    // ---- a reply to a deleted message keeps its text; its quote no longer shows the deleted text ----
    const secret = `secret plan ${m}`;
    const reply = `what did you mean? ${m}`;
    const secretId = await sendRaw(sender, room, secret);
    await openThread(receiver.page, m, secret);
    const target = messageEl(receiver.page, secret);
    await target.hover();
    await target.getByRole('button', { name: 'Reply', exact: true }).click();
    const composer = receiver.page.getByRole('textbox', { name: 'Write a message…' });
    await composer.fill(reply);
    await composer.press('Enter');
    await expect(messageEl(receiver.page, reply)).toContainText(secret, { timeout: 15000 }); // the quote, before
    await openThread(sender.page, m, reply);
    await expect(messageEl(sender.page, reply)).toContainText(secret);
    await shot(sender.page, 'ac4-01-sender-before-delete');

    const ac4Writes = await deleteInUi(sender, messageById(sender.page, secretId));
    record.ac4Writes = ac4Writes;
    for (const page of [sender.page, receiver.page]) {
      await expectDeletedBubble(messageById(page, secretId));
      const replyBubble = messageEl(page, reply);
      await expect(replyBubble).toContainText(reply);
      await expect(replyBubble.getByText(DELETED, { exact: true })).toBeVisible();
      await expect(page.getByText(secret)).toHaveCount(0, { timeout: 15000 });
    }
    await shot(sender.page, 'ac4-02-sender-after-delete');
    await shot(receiver.page, 'ac4-03-receiver-after-delete');

    // ---- an image and a file can be deleted; the attachment is no longer shown ----
    const fileName = `notes-${STAMP}.pdf`;
    const imageName = 'attachment-smoke.png';
    const attach = async (files: Parameters<import('@playwright/test').FileChooser['setFiles']>[0]) => {
      const chooser = sender.page.waitForEvent('filechooser');
      await sender.page.getByRole('button', { name: 'Attach files' }).click();
      await (await chooser).setFiles(files);
      await sender.page.getByRole('button', { name: /^send$/i }).click();
    };
    await attach('e2e/fixtures/assets/attachment-smoke.png');
    const image = (page: Page) => page.getByRole('img', { name: `Attached image: ${imageName}`, exact: true });
    await expect(image(sender.page)).toHaveCount(1, { timeout: 30000 });
    await attach({ name: fileName, mimeType: 'application/pdf', buffer: PDF });
    const download = (page: Page) => page.getByText(fileName);
    await expect(download(sender.page).first()).toBeVisible({ timeout: 30000 });
    for (const page of [receiver.page]) {
      await expect(image(page)).toHaveCount(1, { timeout: 30000 });
      await expect(download(page).first()).toBeVisible({ timeout: 30000 });
    }
    const imageId = (await sender.page
      .locator('[data-chat-message]')
      .filter({ has: image(sender.page) })
      .last()
      .getAttribute('data-message-id'))!;
    const fileId = (await sender.page
      .locator('[data-chat-message]')
      .filter({ hasText: fileName })
      .last()
      .getAttribute('data-message-id'))!;
    record.ac5Ids = { imageId, fileId };
    record.ac5LocatorsBefore = psql(
      `SELECT string_agg(id || '=' || coalesce(media_locator_id::text, 'null'), ',') FROM message WHERE id IN ('${uuidOf(imageId)}', '${uuidOf(fileId)}')`
    );
    await shot(sender.page, 'ac5-01-sender-before-delete');
    await shot(receiver.page, 'ac5-02-receiver-before-delete');
    record.ac5ImageWrites = await deleteInUi(sender, messageById(sender.page, imageId));
    record.ac5FileWrites = await deleteInUi(sender, messageById(sender.page, fileId));
    for (const page of [sender.page, receiver.page]) {
      await expectDeletedBubble(messageById(page, imageId));
      await expectDeletedBubble(messageById(page, fileId));
      await expect(image(page)).toHaveCount(0);
      await expect(download(page)).toHaveCount(0);
      await expect(page.getByRole('button', { name: `Download ${fileName}` })).toHaveCount(0);
      await expect(page.getByRole('link', { name: `Download ${fileName}` })).toHaveCount(0);
    }
    record.ac5LocatorsAfter = psql(
      `SELECT string_agg(id || '=' || coalesce(media_locator_id::text, 'null'), ',') FROM message WHERE id IN ('${uuidOf(imageId)}', '${uuidOf(fileId)}')`
    );
    if (record.ac5LocatorsAfter) expect(record.ac5LocatorsAfter).not.toMatch(/=[0-9a-f]{8}-/);
    await shot(sender.page, 'ac5-03-sender-after-delete');
    await shot(receiver.page, 'ac5-04-receiver-after-delete');

    // after a reload, in both views.
    for (const [who, name] of [
      [sender, 'sender'],
      [receiver, 'receiver'],
    ] as const) {
      await who.page.reload();
      await openThread(who.page, m, reply);
      for (const id of [secretId, imageId, fileId]) await expectDeletedBubble(messageById(who.page, id));
      await expect(messageEl(who.page, reply).getByText(DELETED, { exact: true })).toBeVisible();
      await expect(who.page.getByText(secret)).toHaveCount(0);
      await expect(image(who.page)).toHaveCount(0);
      await expect(download(who.page)).toHaveCount(0);
      await shot(who.page, `ac4-ac5-05-${name}-after-reload`);
    }
    writeRecord();

    // ---- the newest message deleted while the receiver has the chat closed ----
    const keep = `keep this ${m}`;
    const oops = `oops last ${m}`;
    await sendRaw(sender, room, keep);
    const oopsId = await sendRaw(sender, room, oops);
    await readConversation(receiver, senderName, oops); // receiver's list now shows no badge for the walked row
    await sendRaw(receiver, newerRoom, `newer ${STAMP}`); // a newer conversation, so the walked row sits below it
    await openThread(sender.page, m, oops);
    await expect(watcher.page.locator('button.fixed[aria-expanded="false"]')).toBeVisible();
    await sleep(QUIET_MS);

    const before = await listRows(receiver.page);
    const index = rowOf(before, senderName);
    expect(index, JSON.stringify(before)).toBeGreaterThan(0);
    expect(before[index].preview).toBe(oops);
    expect(before[index].badge).toBeNull();
    const baseline = {
      rows: before,
      launcherBadge: await launcherBadge(watcher.page),
      plays: { list: await chatPlays(receiver), launcher: await chatPlays(watcher) },
      effects: sideEffects(),
      mail: await mailTotal(),
      notificationsButton: await receiver.page.getByRole('button', { name: /^Notifications/ }).first().textContent(),
    };
    await shot(receiver.page, 'ac6-01-receiver-list-before');

    const ac7Writes = await deleteInUi(sender, messageById(sender.page, oopsId));
    // one redaction, nothing else.
    expect(ac7Writes.filter(w => w.startsWith('PUT') && w.includes('/redact/'))).toHaveLength(1);
    expect(ac7Writes.filter(w => !w.includes('/redact/') && !w.includes('/receipt/') && !w.includes('/read_markers'))).toEqual(
      []
    );

    // the receiver's preview drops the deleted text; the row keeps its place and gets no badge.
    await expect
      .poll(async () => (await listRows(receiver.page))[index]?.preview, { timeout: 20000 })
      .not.toBe(oops);
    await sleep(4000); // time for any sound, badge or reorder the delete could cause
    const after = await listRows(receiver.page);
    await shot(receiver.page, 'ac6-02-receiver-list-after');
    await shot(watcher.page, 'ac7-01-launcher-after');
    const afterIndex = rowOf(after, senderName);
    expect(afterIndex).toBeGreaterThanOrEqual(index); // never moves up for a delete
    expect(after[afterIndex].preview).not.toContain('oops last');
    expect(after[afterIndex].badge).toBeNull();
    // no badge, sound, notification, delivery, outbox row or mail.
    expect(await launcherBadge(watcher.page)).toBe(baseline.launcherBadge);
    expect(await chatPlays(receiver)).toBe(baseline.plays.list);
    expect(await chatPlays(watcher)).toBe(baseline.plays.launcher);
    // The server records the removal (operation "removed", which retracts notifications of that message); a delete
    // creates no notification or delivery for the receiver.
    const effectsAfter = sideEffects();
    const roomOutbox = baseline.effects ? roomOutboxSince(room, baseline.effects.outbox) : undefined;
    if (baseline.effects && effectsAfter) {
      expect(roomOutbox).toEqual([`chat.message.changed.v1/removed/${uuidOf(oopsId)}`]);
      expect({ n: effectsAfter.notifications, d: effectsAfter.deliveries }).toEqual({
        n: baseline.effects.notifications,
        d: baseline.effects.deliveries,
      });
    }
    const mailAfter = await mailTotal();
    if (baseline.mail !== undefined) expect(mailAfter).toBe(baseline.mail);
    expect(await receiver.page.getByRole('button', { name: /^Notifications/ }).first().textContent()).toBe(
      baseline.notificationsButton
    );

    // in the sender's list too, and for the receiver after a reload.
    await openList(sender.page);
    const senderRows = await listRows(sender.page);
    const senderRow = senderRows[rowOf(senderRows, receiverName)];
    expect(senderRow?.preview, JSON.stringify(senderRows)).not.toContain('oops last');
    await shot(sender.page, 'ac6-03-sender-list-after');
    await receiver.page.reload();
    await openList(receiver.page);
    await expect
      .poll(async () => (await listRows(receiver.page)).find(row => row.name === senderName)?.preview, {
        timeout: 20000,
      })
      .not.toContain('oops last');
    const reloaded = await listRows(receiver.page);
    await shot(receiver.page, 'ac6-04-receiver-list-after-reload');
    record.ac6 = { before, after, senderRows, reloaded };
    record.ac7 = { writes: ac7Writes, baseline, effectsAfter, roomOutbox, mailAfter };
    writeRecord();

    // Control: a real new message does move, mark and sound the same observers.
    const control = `control ${m}`;
    await openThread(sender.page, m, keep);
    const box = sender.page.getByRole('textbox', { name: 'Write a message…' });
    await box.fill(control);
    await box.press('Enter');
    await expect.poll(async () => (await listRows(receiver.page))[0]?.preview, { timeout: 20000 }).toBe(control);
    await expect.poll(async () => (await listRows(receiver.page))[0]?.badge, { timeout: 20000 }).toBe('1');
    await expect.poll(() => chatPlays(receiver), { timeout: 20000 }).toBeGreaterThan(0);
    if (baseline.effects) {
      await expect
        .poll(() => roomOutboxSince(room, baseline.effects!.outbox).some(row => row.includes('/sent/')), {
          timeout: 20000,
        })
        .toBe(true);
    }
    await shot(receiver.page, 'ac7-02-receiver-after-control');
    record.control = {
      rows: await listRows(receiver.page),
      effects: sideEffects(),
      roomOutbox: baseline.effects ? roomOutboxSince(room, baseline.effects.outbox) : undefined,
    };
    writeRecord();

    // ---- in a group: the newest message deleted, the preview drops its text ----
    const groupCreated = await matrix(sender, 'POST', '/createRoom', {
      is_direct: false,
      name: `Delete walk ${m}`,
      invite: [receiver.userId, newer.userId],
    });
    expect(groupCreated.status, JSON.stringify(groupCreated.json)).toBe(200);
    const group = groupCreated.json.room_id as string;
    const gm = `g2-${STAMP}`;
    await sendRaw(sender, group, `group keep ${gm}`);
    const groupOopsId = await sendRaw(sender, group, `group oops ${gm}`);
    await openList(receiver.page);
    await expect
      .poll(async () => (await listRows(receiver.page)).some(row => row.preview.includes(`group oops ${gm}`)), {
        timeout: 30000,
      })
      .toBe(true);
    await openThread(sender.page, gm, `group oops ${gm}`);
    record.groupWrites = await deleteInUi(sender, messageById(sender.page, groupOopsId));
    await expect
      .poll(async () => (await listRows(receiver.page)).some(row => row.preview.includes(`group oops ${gm}`)), {
        timeout: 20000,
      })
      .toBe(false);
    record.groupRows = await listRows(receiver.page);
    await shot(receiver.page, 'ac6-05-receiver-group-list-after');
    await openList(sender.page);
    expect((await listRows(sender.page)).some(row => row.preview.includes(`group oops ${gm}`))).toBe(false);
    await shot(sender.page, 'ac6-06-sender-group-list-after');
    writeRecord();

    for (const who of [sender, receiver, watcher, newer]) await who.context.close();
  });
});
