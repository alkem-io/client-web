import { execFileSync } from 'node:child_process';
import { writeFileSync } from 'node:fs';
import { type Browser, type BrowserContext, expect, type Page, test } from '@playwright/test';

/**
 * @forge-acceptance
 * Acceptance walk: workspace#145 US2 — an edit is quiet for everyone else.
 *
 * Three accounts on a local stack: SENDER edits its own messages through the chat popup; RECEIVER is watched in two
 * contexts at once — one with the popup open on the conversation list (no thread selected), one with the popup closed
 * (the launcher badge); NEWER is only a partner for a newer conversation so the walked one sits below it. A 1:1 run and
 * a group run each do: originals sent and read, wait until they are over a minute old, at least 6 s of quiet (the chat
 * sound player drops a second 'chat' sound within 5 s, soundPlayer.ts DEBOUNCE_MS), the sender edits the last message
 * in the UI, the receiver's list, badges and sound counter are compared with the baseline, then a control message
 * proves the same views do react to a real new message.
 *
 *   AS1  the row keeps its position, its unread badge stays absent, the launcher badge does not change;
 *   AS2  the row's preview shows the edited text (no "* "), its time is still the send time (minutes, not seconds, ago);
 *   AS3  no chat sound plays for the edit; the control message plays one;
 *   AS4  (needs E2E_COMPOSE) the outbox gets no chat.message.changed.v1 row for the edit and one for the control;
 *        the room's message_count and last_message_at do not move for the edit; (E2E_MAIL_URL) no mail for the edit.
 *
 * Env: E2E_BASE_URL (default http://localhost:3600), E2E_PASSWORD (required), E2E_SENDER_EMAIL
 * (us2-sender@dev.alkem.io), E2E_RECEIVER_EMAIL (us2-receiver@dev.alkem.io), E2E_NEWER_EMAIL (us2-newer@dev.alkem.io),
 * E2E_THIRD_EMAIL (us2-third@dev.alkem.io, the group's third member), E2E_COMPOSE (the stack's compose wrapper, for
 * the PostgreSQL checks), E2E_MAIL_URL (the stack's mail catcher), E2E_EVIDENCE_DIR (screenshots),
 * E2E_CHROMIUM_EXECUTABLE. The accounts are verified Kratos identities with E2E_PASSWORD on the local stack (made through
 * the Kratos admin API like deploy/local/seed-test-data.sh does), in English, used by no other walk at the same time:
 * the receiver's sound and badges are shared by every conversation it is in. Never runs headed.
 */
const BASE = process.env.E2E_BASE_URL ?? 'http://localhost:3600';
const PASSWORD = process.env.E2E_PASSWORD ?? '';
const SENDER = process.env.E2E_SENDER_EMAIL ?? 'us2-sender@dev.alkem.io';
const RECEIVER = process.env.E2E_RECEIVER_EMAIL ?? 'us2-receiver@dev.alkem.io';
const NEWER = process.env.E2E_NEWER_EMAIL ?? 'us2-newer@dev.alkem.io';
const THIRD = process.env.E2E_THIRD_EMAIL ?? 'us2-third@dev.alkem.io';
const COMPOSE = process.env.E2E_COMPOSE;
const MAIL = process.env.E2E_MAIL_URL;
const EVIDENCE = process.env.E2E_EVIDENCE_DIR;
const STAMP = Date.now().toString(36);
const QUIET_MS = 6500;
const AGE_MS = 70_000;

test.use({
  ...(process.env.E2E_CHROMIUM_EXECUTABLE
    ? { launchOptions: { executablePath: process.env.E2E_CHROMIUM_EXECUTABLE } }
    : {}),
});
test.describe.configure({ mode: 'serial' });

type Who = {
  email: string;
  context: BrowserContext;
  page: Page;
  headers?: Record<string, string>;
  userId?: string;
  lastReceivedAt: number;
};

const sleep = (ms: number) => new Promise(resolve => setTimeout(resolve, ms));
const record: Record<string, unknown>[] = [];
const writeRecord = () => {
  if (EVIDENCE) writeFileSync(`${EVIDENCE}/us2-walk-log.json`, JSON.stringify({ stamp: STAMP, record }, null, 1));
};
const shot = async (page: Page, name: string) => {
  if (EVIDENCE) await page.screenshot({ path: `${EVIDENCE}/${name}.png` });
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
  who.page.evaluate(() => (window as unknown as { __plays: string[] }).__plays.filter(src => src.includes('/sounds/chat')).length);

const signIn = async (browser: Browser, email: string): Promise<Who> => {
  const context = await browser.newContext({ locale: 'en-US', viewport: { width: 1400, height: 900 } });
  await context.addInitScript(countPlays);
  const page = await context.newPage();
  const who: Who = { email, context, page, lastReceivedAt: 0 };
  page.on('request', request => {
    const headers = request.headers();
    if (!who.headers && request.url().includes('/_matrix/') && headers['x-alkemio-client'] && headers['x-alkemio-client-instance']) {
      who.headers = {
        'X-Alkemio-Client': headers['x-alkemio-client'],
        'X-Alkemio-Client-Instance': headers['x-alkemio-client-instance'],
      };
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

/** A raw Matrix request from the signed-in page, with the session headers the client itself sent. */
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
  const answer = await matrix(who, 'PUT', `/rooms/${encodeURIComponent(roomId)}/send/m.room.message/${crypto.randomUUID()}`, {
    msgtype: 'm.text',
    body: text,
  });
  expect(answer.status, JSON.stringify(answer.json)).toBe(200);
  return answer.json.event_id as string;
};

/** The direct room between `who` and `peer`, created when there is none. */
const directRoom = async (who: Who, peer: Who | string) => {
  const peerId = typeof peer === 'string' ? peer : peer.userId!;
  const created = await matrix(who, 'POST', '/createRoom', { is_direct: true, invite: [peerId] });
  if (created.status === 200) return created.json.room_id as string;
  const direct = await matrix(who, 'GET', `/user/${encodeURIComponent(who.userId!)}/account_data/m.direct`);
  const room = direct.json?.[peerId]?.[0];
  expect(room, `no direct room with ${peerId}: ${JSON.stringify(created.json)}`).toBeTruthy();
  return room as string;
};

const psql = (sql: string) =>
  COMPOSE
    ? execFileSync(COMPOSE, ['exec', '-T', 'postgres', 'psql', '-U', 'alkemio', '-d', 'alkemio', '-XAt', '-c', sql], {
        encoding: 'utf8',
      }).trim()
    : undefined;
const roomFacts = (roomId: string) => {
  const id = roomId.replace(/^!/, '').split(':')[0];
  const out = psql(
    `SELECT (SELECT count(*) FROM outbox WHERE kind = 'chat.message.changed.v1' AND aggregate_id = '${id}') || '|' || message_count || '|' || coalesce(last_message_at::text, '') FROM room WHERE id = '${id}'`
  );
  if (out === undefined) return undefined;
  const [outbox, messageCount, lastMessageAt] = out.split('|');
  return { outbox: Number(outbox), messageCount: Number(messageCount), lastMessageAt };
};
const mailTotal = async () => (MAIL ? ((await (await fetch(`${MAIL}/api/v1/messages?limit=1`)).json()).total as number) : undefined);

const panel = (page: Page) => page.getByRole('dialog').filter({ has: page.locator('ul[role="list"]') }).first();
const openList = async (page: Page) => {
  const launcher = page.getByRole('button', { name: 'Open chat' });
  await launcher.click({ timeout: 30000 });
  await panel(page).locator('ul[role="list"] > li').first().waitFor({ timeout: 30000 });
};

type Row = { name: string; time: string; preview: string; badge: string | null };
const listRows = (page: Page): Promise<Row[]> =>
  panel(page)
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
const rowIndex = (rows: Row[], marker: string) => rows.findIndex(row => row.preview.includes(marker));
// The floating launcher (its name follows the display language; the class does not).
const launcherBadge = (page: Page) =>
  page
    .locator('button.fixed[aria-expanded="false"]')
    .locator('span > span[aria-hidden="true"]')
    .textContent({ timeout: 1000 })
    .catch(() => null);

/** Waits until no message reached the receiver for QUIET_MS, so the sound player's 5 s debounce is not in play. */
const quiet = async (receiver: Who) => {
  const wait = receiver.lastReceivedAt + QUIET_MS - Date.now();
  if (wait > 0) await sleep(wait);
};

/** Opens a conversation (found by a text in its row) in the sender's popup and edits its message `from` to `to`. */
const editInUi = async (sender: Who, rowMarker: string, from: string, to: string) => {
  const page = sender.page;
  const thread = panel(page);
  if (await page.getByRole('button', { name: 'Open chat' }).isVisible().catch(() => false)) await openList(page);
  const back = page.getByRole('button', { name: 'Back to conversations' });
  if (await back.isVisible().catch(() => false)) await back.click();
  await thread.locator('ul[role="list"] > li').filter({ hasText: rowMarker }).getByRole('button').first().click();
  const message = page.locator('[data-chat-message]').filter({ hasText: from }).last();
  await message.hover();
  await message.getByRole('button', { name: 'Edit', exact: true }).click();
  await expect(page.getByText('Editing message')).toBeVisible();
  const composer = page.locator('textarea').first();
  await expect(composer).toHaveValue(from);
  await composer.fill(to);
  await composer.press('Enter');
  await expect(page.getByText('Editing message')).toHaveCount(0);
  const edited = page.locator('[data-chat-message]').filter({ hasText: to }).last();
  await expect(edited.getByText('Edited', { exact: true })).toBeVisible({ timeout: 15000 });
};

const sendInUi = async (sender: Who, text: string) => {
  const composer = sender.page.locator('textarea').first();
  await composer.fill(text);
  await composer.press('Enter');
  await expect(sender.page.locator('[data-chat-message]').filter({ hasText: text }).last()).toBeVisible({ timeout: 15000 });
};

/** The receiver reads a conversation (opens its thread in the focused tab), then goes back to the list. */
const readConversation = async (receiver: Who, marker: string) => {
  const page = receiver.page;
  await page.bringToFront();
  await panel(page).locator('ul[role="list"] > li').filter({ hasText: marker }).getByRole('button').first().click();
  await expect(page.locator('[data-chat-message]').filter({ hasText: marker }).last()).toBeVisible({ timeout: 15000 });
  await sleep(2500);
  await page.getByRole('button', { name: 'Back to conversations' }).click();
  await expect
    .poll(
      async () => {
        const rows = await listRows(page);
        const row = rows[rowIndex(rows, marker)];
        return row ? row.badge : 'row not found';
      },
      { timeout: 15000 }
    )
    .toBeNull();
};

test.describe('145 US2 — an edit is quiet for everyone else', () => {
  test.skip(!PASSWORD, 'Set E2E_PASSWORD (the stack accounts’ password) and run the local stack.');
  test.setTimeout(12 * 60_000);

  test('1:1 and group: an edit keeps list position, badges and silence; a control message does not', async ({ browser }) => {
    const sender = await signIn(browser, SENDER);
    const receiver = await signIn(browser, RECEIVER);
    const watcher = await signIn(browser, RECEIVER); // second receiver tab: popup closed, launcher badge visible
    const newer = await signIn(browser, NEWER);
    const third = await signIn(browser, THIRD);

    const markDirect = `d-${STAMP}`;
    const markGroup = `g-${STAMP}`;
    const directOriginal = `typo mesage ${markDirect}`;
    const directEdited = `typo message fixed ${markDirect}`;
    const groupOriginal = `grup typo ${markGroup}`;
    const groupEdited = `group typo fixed ${markGroup}`;

    // Rooms: sender↔receiver 1:1, a group with the receiver and a third member, receiver↔newer 1:1.
    const direct = await directRoom(sender, receiver);
    const groupCreated = await matrix(sender, 'POST', '/createRoom', { is_direct: false, invite: [receiver.userId, third.userId] });
    expect(groupCreated.status, JSON.stringify(groupCreated.json)).toBe(200);
    const group = groupCreated.json.room_id as string;
    const newerRoom = await directRoom(receiver, newer);

    // Originals, sent before the receiver's list is open; the receiver then reads both.
    await sendRaw(sender, direct, `older ${markDirect}`);
    await sendRaw(sender, direct, directOriginal);
    await sendRaw(sender, group, `older ${markGroup}`);
    const originalsSentAt = Date.now();
    await sendRaw(sender, group, groupOriginal);
    await openList(receiver.page);
    await expect(panel(receiver.page).getByText(groupOriginal)).toBeVisible({ timeout: 30000 });
    await readConversation(receiver, markDirect);
    await readConversation(receiver, markGroup);
    await expect(receiver.page.getByRole('button', { name: 'Mute chat sound' })).toBeVisible(); // chat sound is on
    // The newer conversation: the receiver writes to someone else, so both walked rows sit below it.
    await sendRaw(receiver, newerRoom, `newer ${STAMP}`);
    receiver.lastReceivedAt = Date.now();
    await shot(receiver.page, 'us2-00-receiver-list-setup');

    const runs = [
      { kind: 'direct', room: direct, marker: markDirect, from: directOriginal, to: directEdited },
      { kind: 'group', room: group, marker: markGroup, from: groupOriginal, to: groupEdited },
    ];
    for (const run of runs) {
      // The originals must be over a minute old, so a row time of the send reads "minute(s) ago" and of the edit "seconds".
      const age = originalsSentAt + AGE_MS - Date.now();
      if (age > 0) await sleep(age);
      await quiet(receiver);

      const before = await listRows(receiver.page);
      const index = rowIndex(before, run.marker);
      expect(index, JSON.stringify(before)).toBeGreaterThan(0); // below a more recent conversation
      expect(before[index].badge).toBeNull();
      expect(before[index].preview).toBe(run.from);
      await expect(watcher.page.locator('button.fixed[aria-expanded="false"]')).toBeVisible();
      const badgeBefore = await launcherBadge(watcher.page);
      const playsBefore = { list: await chatPlays(receiver), launcher: await chatPlays(watcher) };
      const factsBefore = roomFacts(run.room);
      const mailBefore = await mailTotal();
      await shot(receiver.page, `us2-${run.kind}-01-before-edit`);

      // The edit, through the sender's UI.
      await editInUi(sender, run.marker, run.from, run.to);
      await shot(sender.page, `us2-${run.kind}-02-sender-edited`);

      // AS2: the preview follows the edit, without the fallback "* ".
      await expect.poll(async () => (await listRows(receiver.page))[index]?.preview, { timeout: 20000 }).toBe(run.to);
      await sleep(4000); // time for any sound, badge or reorder the edit could cause
      const after = await listRows(receiver.page);
      await shot(receiver.page, `us2-${run.kind}-03-receiver-after-edit`);
      await shot(watcher.page, `us2-${run.kind}-04-launcher-after-edit`);
      // AS1: position, row badge and launcher badge unchanged.
      expect(after.map(row => row.name)).toEqual(before.map(row => row.name));
      expect(rowIndex(after, run.marker)).toBe(index);
      expect(after[index].badge).toBeNull();
      expect(await launcherBadge(watcher.page)).toBe(badgeBefore);
      // AS2: the time is still the send's, over a minute ago — never the edit's few seconds.
      expect(after[index].preview).not.toMatch(/^\*/);
      expect(after[index].time).toMatch(/minute/);
      expect(after[index].time).not.toMatch(/second/);
      // AS3: no chat sound in either receiver tab.
      expect(await chatPlays(receiver)).toBe(playsBefore.list);
      expect(await chatPlays(watcher)).toBe(playsBefore.launcher);
      // AS4: no new-message event, counters untouched, no mail.
      const factsAfterEdit = roomFacts(run.room);
      if (factsBefore && factsAfterEdit) {
        expect(factsAfterEdit).toEqual(factsBefore);
      }
      if (mailBefore !== undefined) expect(await mailTotal()).toBe(mailBefore);

      // Control: a real new message, after the same quiet, does move, mark and sound.
      receiver.lastReceivedAt = Date.now();
      await quiet(receiver);
      const control = `control ${run.marker}`;
      await sendInUi(sender, control);
      receiver.lastReceivedAt = Date.now();
      await expect.poll(async () => (await listRows(receiver.page))[0]?.preview, { timeout: 20000 }).toBe(control);
      await expect.poll(async () => (await listRows(receiver.page))[0]?.badge, { timeout: 20000 }).toBe('1');
      await expect.poll(() => launcherBadge(watcher.page), { timeout: 20000 }).not.toBe(badgeBefore);
      await expect.poll(() => chatPlays(receiver), { timeout: 20000 }).toBe(playsBefore.list + 1);
      // The popup-closed tab is not required to sound: the sound only follows rooms the conversation list has loaded
      // (conversationSummaryStore.alkemioRoomIdFor), which a tab whose popup never opened has not. Its count is recorded.
      await shot(receiver.page, `us2-${run.kind}-05-receiver-after-control`);
      await shot(watcher.page, `us2-${run.kind}-06-launcher-after-control`);
      if (factsBefore) {
        await expect.poll(() => roomFacts(run.room)?.outbox, { timeout: 20000 }).toBe(factsBefore.outbox + 1);
        expect(roomFacts(run.room)?.messageCount).toBe(factsBefore.messageCount + 1);
      }
      record.push({
        run: run.kind,
        room: run.room,
        before: { rows: before, launcherBadge: badgeBefore, plays: playsBefore, facts: factsBefore, mail: mailBefore },
        afterEdit: { rows: after, facts: factsAfterEdit, mail: await mailTotal() },
        afterControl: {
          rows: await listRows(receiver.page),
          launcherBadge: await launcherBadge(watcher.page),
          plays: { list: await chatPlays(receiver), launcher: await chatPlays(watcher) },
          facts: roomFacts(run.room),
        },
      });
      writeRecord();

      // Read the control so the next run starts from a read list, then make the next walked row sit below a newer one.
      await readConversation(receiver, run.marker);
      await sleep(500);
    }

    for (const who of [sender, receiver, watcher, newer, third]) await who.context.close();
  });
});
