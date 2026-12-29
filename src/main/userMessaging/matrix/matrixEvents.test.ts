import { describe, expect, it } from 'vitest';
import {
  callOf,
  endsRing,
  lastMessageOf,
  newestEntryId,
  projectMessages,
  type RawEvent,
  ringingRingOf,
  ringingUntil,
  voiceKeys,
} from './matrixEvents';

const HS = 'matrix.alkem.io';
const ALICE = `@alice-id:${HS}`;
const BOB = `@bob-id:${HS}`;

let ts = 0;
const event = (type: string, content: Record<string, unknown>, overrides: Partial<RawEvent> = {}): RawEvent => ({
  eventId: `$e${++ts}`,
  type,
  sender: ALICE,
  timestamp: ts,
  content,
  ...overrides,
});

describe('projectMessages', () => {
  it('preserves a plain rich reply target in the same message sequence', () => {
    const original = event('m.room.message', { msgtype: 'm.text', body: 'first' });
    const reply = event('m.room.message', {
      msgtype: 'm.text',
      body: 'answer',
      'm.relates_to': { 'm.in_reply_to': { event_id: original.eventId } },
    });
    expect(projectMessages([original, reply], HS).map(message => [message.eventId, message.replyToEventId])).toEqual([
      [original.eventId, undefined],
      [reply.eventId, original.eventId],
    ]);
  });

  it('projects a live edit on the original event and removes it when the edit is redacted', () => {
    const original = event('m.room.message', { msgtype: 'm.text', body: 'before' });
    const edit = event('m.room.message', {
      msgtype: 'm.text',
      body: '* after',
      'm.new_content': { msgtype: 'm.text', body: 'after' },
      'm.relates_to': { rel_type: 'm.replace', event_id: original.eventId },
    });
    const redact = event('m.room.redaction', {}, { redacts: edit.eventId });
    expect(projectMessages([original, edit], HS).map(message => [message.eventId, message.body])).toEqual([
      [original.eventId, 'after'],
    ]);
    expect(projectMessages([original, edit, redact], HS).map(message => [message.eventId, message.body])).toEqual([
      [original.eventId, 'before'],
    ]);
  });

  it('an applied edit records the time of the newest edit', () => {
    const original = event('m.room.message', { msgtype: 'm.text', body: 'before' }, { timestamp: 1000 });
    const editOf = (body: string, timestamp: number, sender = ALICE) =>
      event(
        'm.room.message',
        {
          msgtype: 'm.text',
          body: `* ${body}`,
          'm.new_content': { msgtype: 'm.text', body },
          'm.relates_to': { rel_type: 'm.replace', event_id: original.eventId },
        },
        { timestamp, sender }
      );
    const first = editOf('first', 2000);
    const second = editOf('second', 3000);
    const foreign = editOf('foreign', 4000, BOB);
    const project = (events: RawEvent[]) =>
      projectMessages(events, HS).map(({ body, timestamp, editedAt }) => ({ body, timestamp, editedAt }));

    expect(project([original, first, second])).toEqual([{ body: 'second', timestamp: 1000, editedAt: 3000 }]);
    expect(project([original, first, second, foreign])).toEqual([{ body: 'second', timestamp: 1000, editedAt: 3000 }]);
    expect(project([original, first, second, event('m.room.redaction', {}, { redacts: second.eventId })])).toEqual([
      { body: 'first', timestamp: 1000, editedAt: 2000 },
    ]);
  });

  it('keeps text messages verbatim and skips blank ones (e.g. redacted)', () => {
    const messages = projectMessages(
      [
        event('m.room.message', { msgtype: 'm.text', body: '**hi**' }),
        event('m.room.message', {}),
        event('m.room.member', { membership: 'join' }),
      ],
      HS
    );
    expect(messages.map(message => message.body)).toEqual(['**hi**']);
  });

  it('projects native media metadata and ignores an old document hint', () => {
    const [message] = projectMessages(
      [
        event('m.room.message', {
          msgtype: 'm.image',
          body: 'look at this',
          filename: 'photo.png',
          url: `mxc://${HS}/media-1`,
          info: { w: 40, h: 30, mimetype: 'image/png', size: 123 },
          'io.alkemio.document_id': '0b4f1c2e-7a3d-4e5f-8a9b-1c2d3e4f5a6b',
        }),
      ],
      HS
    );
    expect(message.body).toBe('look at this');
    expect(message.media).toEqual({
      externalReference: 'media-1',
      displayName: 'photo.png',
      mimeType: 'image/png',
      size: 123,
      width: 40,
      height: 30,
    });
  });

  it('drops out-of-range event dimensions without a document lookup', () => {
    const [message] = projectMessages(
      [
        event('m.room.message', {
          msgtype: 'm.image',
          body: 'x.png',
          url: `mxc://${HS}/media-1`,
          info: { w: 3_000_000_000, h: -1 },
          'io.alkemio.document_id': 'not-a-uuid',
        }),
      ],
      HS
    );
    expect(message.media).toEqual({
      externalReference: 'media-1',
      displayName: 'x.png',
      mimeType: undefined,
      size: undefined,
      width: undefined,
      height: undefined,
    });
  });

  it('a document hint cannot turn a foreign or missing media URI into an attachment', () => {
    const messages = projectMessages(
      [
        event('m.room.message', {
          msgtype: 'm.file',
          body: 'foreign.pdf',
          url: 'mxc://foreign.example/media',
          'io.alkemio.document_id': '0b4f1c2e-7a3d-4e5f-8a9b-1c2d3e4f5a6b',
        }),
        event('m.room.message', {
          msgtype: 'm.file',
          body: 'missing.pdf',
          'io.alkemio.document_id': '0b4f1c2e-7a3d-4e5f-8a9b-1c2d3e4f5a6b',
        }),
      ],
      HS
    );
    expect(messages.map(message => message.media)).toEqual([undefined, undefined]);
  });

  it('uses the body as filename only when no filename is declared', () => {
    const [legacy, captioned] = projectMessages(
      [
        event('m.room.message', { msgtype: 'm.file', body: 'report.pdf', url: `mxc://${HS}/m1` }),
        event('m.room.message', { msgtype: 'm.file', body: 'caption', filename: '', url: `mxc://${HS}/m2` }),
      ],
      HS
    );
    expect(legacy.media?.displayName).toBe('report.pdf');
    expect(captioned.media?.displayName).toBe('');
  });

  it('never surfaces a foreign-homeserver media reference', () => {
    const [foreign] = projectMessages(
      [event('m.room.message', { msgtype: 'm.image', body: 'x.png', url: 'mxc://evil.org/media-1' })],
      HS
    );
    expect(foreign.media).toBeUndefined();
    expect(foreign.body).toBe('x.png');
  });

  it('treats stickers as media without a msgtype', () => {
    const [sticker] = projectMessages([event('m.sticker', { body: 'wave', url: `mxc://${HS}/s1` })], HS);
    expect(sticker.media?.externalReference).toBe('s1');
  });

  it('never shows a sticker alt-text as message text, and drops a sticker without a usable url', () => {
    const withUrl = event('m.sticker', { body: 'wave', url: `mxc://${HS}/s1` });
    const withoutUrl = event('m.sticker', { body: 'wave' });
    const messages = projectMessages([withUrl, withoutUrl], HS);
    expect(messages).toHaveLength(1);
    expect(messages[0].body).toBe('');
    expect(messages[0].media?.externalReference).toBe('s1');
    expect(lastMessageOf([withUrl, withoutUrl], HS)?.eventId).toBe(withUrl.eventId);
    expect(lastMessageOf([withoutUrl], HS)).toBeUndefined();
  });

  it('attaches reactions to their message; reactions without a target are dropped', () => {
    const message = event('m.room.message', { msgtype: 'm.text', body: 'hi' });
    const [projected] = projectMessages(
      [
        message,
        event(
          'm.reaction',
          { 'm.relates_to': { rel_type: 'm.annotation', event_id: message.eventId, key: '👍' } },
          { sender: BOB }
        ),
        event('m.reaction', {}),
      ],
      HS
    );
    expect(projected.reactions).toEqual([expect.objectContaining({ emoji: '👍', sender: BOB })]);
  });

  it('reads the replied-to event id and ignores a malformed relation', () => {
    const [reply, malformed, plain] = projectMessages(
      [
        event('m.room.message', { body: 'yes', 'm.relates_to': { 'm.in_reply_to': { event_id: '$parent' } } }),
        event('m.room.message', { body: 'odd', 'm.relates_to': { 'm.in_reply_to': { event_id: 42 } } }),
        event('m.room.message', { body: 'hi', 'm.relates_to': 'nope' }),
      ],
      HS
    );
    expect(reply.replyToEventId).toBe('$parent');
    expect(reply.body).toBe('yes');
    expect(malformed.replyToEventId).toBeUndefined();
    expect(plain.replyToEventId).toBeUndefined();
  });

  it('strips the legacy quoted fallback from a reply, and only from a reply', () => {
    const fallback = '> <@bob-id:matrix.alkem.io> the question\n> second line\n\nthe answer\n> kept';
    const [reply, notReply] = projectMessages(
      [
        event('m.room.message', { body: fallback, 'm.relates_to': { 'm.in_reply_to': { event_id: '$parent' } } }),
        event('m.room.message', { body: '> a quote\n\ntext' }),
      ],
      HS
    );
    expect(reply.body).toBe('the answer\n> kept');
    expect(notReply.body).toBe('> a quote\n\ntext');
  });

  it('keeps a quote the author typed in a reply, and a reply that is nothing but its fallback', () => {
    const inReplyTo = { 'm.relates_to': { 'm.in_reply_to': { event_id: '$parent' } } };
    const typed = '> you said X\n\nI disagree';
    // Names a sender like a fallback does, but no blank line follows: the author wrote it.
    const typedMention = '> <@bob-id:matrix.alkem.io> keep this quote\nthis is my explanation';
    const onlyFallback = '> <@bob-id:matrix.alkem.io> the question\n\n';
    const messages = projectMessages(
      [
        event('m.room.message', { body: typed, ...inReplyTo }),
        event('m.room.message', { body: typedMention, ...inReplyTo }),
        event('m.room.message', { body: onlyFallback, ...inReplyTo }),
      ],
      HS
    );
    expect(messages.map(message => message.body)).toEqual([typed, typedMention, onlyFallback]);
  });
});

describe('deleted messages', () => {
  const text = (body: string, overrides: Partial<RawEvent> = {}) =>
    event('m.room.message', { msgtype: 'm.text', body }, overrides);
  const redaction = (target: RawEvent) => event('m.room.redaction', {}, { redacts: target.eventId });
  const editOf = (target: RawEvent, body: string) =>
    event('m.room.message', {
      msgtype: 'm.text',
      body: `* ${body}`,
      'm.new_content': { msgtype: 'm.text', body },
      'm.relates_to': { rel_type: 'm.replace', event_id: target.eventId },
    });
  // What the server serves for a deleted message, and for each edit of it.
  const stripped = (overrides: Partial<RawEvent> = {}) =>
    event(
      'm.room.message',
      {},
      { unsigned: { redacted_because: { type: 'm.room.redaction', content: {} } }, ...overrides }
    );

  it('keeps a message redacted in the window as deleted, without its body, edit or reactions', () => {
    const original = text('secret');
    const messages = projectMessages(
      [
        original,
        editOf(original, 'still secret'),
        event('m.reaction', { 'm.relates_to': { rel_type: 'm.annotation', event_id: original.eventId, key: '👍' } }),
        text('after'),
        redaction(original),
      ],
      HS
    );
    expect(messages[0]).toEqual({
      eventId: original.eventId,
      body: '',
      timestamp: original.timestamp,
      sender: ALICE,
      reactions: [],
      deleted: true,
    });
    expect(messages.map(message => message.body)).toEqual(['', 'after']);
  });

  it('keeps a message the server stripped as deleted when its redaction is not loaded', () => {
    const target = stripped();
    expect(projectMessages([target, text('after')], HS).map(({ eventId, deleted }) => ({ eventId, deleted }))).toEqual([
      { eventId: target.eventId, deleted: true },
      { eventId: expect.any(String), deleted: undefined },
    ]);
  });

  it('shows one deleted message for a stripped message and its stripped edits', () => {
    const original = stripped();
    const messages = projectMessages(
      [original, stripped(), text('from bob', { sender: BOB }), stripped(), redaction(original)],
      HS
    );
    expect(messages.map(({ eventId, deleted }) => ({ eventId, deleted }))).toEqual([
      { eventId: original.eventId, deleted: true },
      { eventId: expect.any(String), deleted: undefined },
    ]);
  });

  it('shows no deleted message for a stripped edit until the message it edits is loaded, then one in its place', () => {
    const original = stripped();
    const before = text('before');
    const edit = stripped();
    const newer = [edit, text('after'), redaction(original)];
    const deletedIds = (events: RawEvent[]) =>
      projectMessages(events, HS).flatMap(message => (message.deleted ? [message.eventId] : []));
    expect(deletedIds(newer)).toEqual([]);
    expect(deletedIds([original, before, ...newer])).toEqual([original.eventId]);
  });

  it('keeps a stripped message deleted when its sender later removes a reaction', () => {
    const target = stripped();
    const reaction = event('m.reaction', {
      'm.relates_to': { rel_type: 'm.annotation', event_id: '$elsewhere', key: '👍' },
    });
    const messages = projectMessages([reaction, target, text('after'), redaction(reaction)], HS);
    expect(messages.map(({ eventId, deleted }) => ({ eventId, deleted }))).toEqual([
      { eventId: target.eventId, deleted: true },
      { eventId: expect.any(String), deleted: undefined },
    ]);
  });

  it('keeps a stripped message deleted when its sender later deletes a newer message', () => {
    const target = stripped();
    const newer = text('newer');
    const messages = projectMessages([target, newer, redaction(newer)], HS);
    expect(messages.map(({ eventId, deleted }) => ({ eventId, deleted }))).toEqual([
      { eventId: target.eventId, deleted: true },
      { eventId: newer.eventId, deleted: true },
    ]);
  });

  it('a deleted media message has no attachment', () => {
    const image = event('m.room.message', {
      msgtype: 'm.image',
      body: 'photo.png',
      url: `mxc://${HS}/media-1`,
      info: { mimetype: 'image/png' },
    });
    const [message] = projectMessages([image, redaction(image)], HS);
    expect(message).toMatchObject({ eventId: image.eventId, body: '', deleted: true });
    expect(message.media).toBeUndefined();
  });

  it('a reply to a deleted message keeps its own body and still points at it', () => {
    const original = text('secret');
    const reply = event('m.room.message', {
      msgtype: 'm.text',
      body: 'answer',
      'm.relates_to': { 'm.in_reply_to': { event_id: original.eventId } },
    });
    const [deleted, answer] = projectMessages([original, reply, redaction(original)], HS);
    expect(deleted.deleted).toBe(true);
    expect(answer).toMatchObject({ body: 'answer', replyToEventId: original.eventId });
    expect(answer.deleted).toBeUndefined();
  });

  it('is never the last message: the message before it is', () => {
    const newest = text('secret');
    expect(lastMessageOf([text('older'), newest, redaction(newest)], HS)?.body).toBe('older');
    expect(lastMessageOf([text('older'), stripped()], HS)?.body).toBe('older');
    expect(lastMessageOf([newest, redaction(newest)], HS)).toBeUndefined();
  });
});

describe('the html form of a message', () => {
  const pill = `<a href="https://matrix.to/#/${BOB}">Bob</a>`;
  const html = (body: string, formatted: string, mentions?: Record<string, unknown>) => ({
    msgtype: 'm.text',
    body,
    format: 'org.matrix.custom.html',
    formatted_body: formatted,
    ...(mentions && { 'm.mentions': mentions }),
  });
  const richOf = (events: RawEvent[]) =>
    projectMessages(events, HS).map(({ body, formattedBody, mentionedUserIds, mentionsRoom }) => ({
      body,
      formattedBody,
      mentionedUserIds,
      mentionsRoom,
    }));

  it('carries the html, the mentioned people and the room mention', () => {
    const person = event('m.room.message', html('@Bob hi', `${pill} hi`, { user_ids: [BOB, 7] }));
    const room = event('m.room.message', html('@room hi', '@room hi', { room: true }));
    expect(richOf([person, room])).toEqual([
      { body: '@Bob hi', formattedBody: `${pill} hi`, mentionedUserIds: [BOB], mentionsRoom: false },
      { body: '@room hi', formattedBody: '@room hi', mentionedUserIds: [], mentionsRoom: true },
    ]);
  });

  it('carries only the declared people for a message without the html format, so an edit keeps them', () => {
    const plain = event('m.room.message', {
      msgtype: 'm.text',
      body: 'hi [@Bob](https://x/user/bob)',
      formatted_body: `${pill} hi`,
      'm.mentions': { user_ids: [BOB] },
    });
    expect(richOf([plain])).toEqual([
      {
        body: 'hi [@Bob](https://x/user/bob)',
        formattedBody: undefined,
        mentionedUserIds: [BOB],
        mentionsRoom: undefined,
      },
    ]);
  });

  it('an edit replaces all of them with those of its new content', () => {
    const original = event('m.room.message', html('@Bob hi', `${pill} hi`, { user_ids: [BOB] }));
    const toPlain = event('m.room.message', {
      msgtype: 'm.text',
      body: '* hello',
      'm.new_content': { msgtype: 'm.text', body: 'hello' },
      'm.relates_to': { rel_type: 'm.replace', event_id: original.eventId },
    });
    expect(richOf([original, toPlain])).toEqual([
      { body: 'hello', formattedBody: undefined, mentionedUserIds: undefined, mentionsRoom: undefined },
    ]);

    const plain = event('m.room.message', { msgtype: 'm.text', body: 'hello' });
    const toHtml = event('m.room.message', {
      ...html('* @Bob hi', `* ${pill} hi`, { user_ids: [ALICE] }),
      'm.new_content': html('@Bob hi', `${pill} hi`, { user_ids: [BOB] }),
      'm.relates_to': { rel_type: 'm.replace', event_id: plain.eventId },
    });
    expect(richOf([plain, toHtml])).toEqual([
      { body: '@Bob hi', formattedBody: `${pill} hi`, mentionedUserIds: [BOB], mentionsRoom: false },
    ]);
  });
});

describe('voice messages', () => {
  // Element Web's `createVoiceMessageContent`, on local media.
  const elementVoice = (overrides: Record<string, unknown> = {}): Record<string, unknown> => ({
    msgtype: 'm.audio',
    body: 'Voice message',
    url: `mxc://${HS}/voice-1`,
    info: { duration: 7300, mimetype: 'audio/ogg', size: 4096 },
    'org.matrix.msc1767.audio': { duration: 7300, waveform: [0, 512, 1024] },
    'org.matrix.msc3245.voice': {},
    ...overrides,
  });
  const voiceOf = (content: Record<string, unknown>) =>
    projectMessages([event('m.room.message', content)], HS)[0].media?.voice;

  it('projects an Element voice message with its duration and waveform', () => {
    const [message] = projectMessages([event('m.room.message', elementVoice())], HS);
    expect(message.body).toBe('Voice message');
    expect(message.media?.externalReference).toBe('voice-1');
    expect(message.media?.voice).toEqual({ durationMs: 7300, waveform: [0, 512, 1024] });
  });

  it('ignores the voice marker without m.audio, and m.audio without the marker', () => {
    const asFile = projectMessages([event('m.room.message', elementVoice({ msgtype: 'm.file' }))], HS)[0];
    expect(asFile.media).toBeDefined();
    expect(asFile.media?.voice).toBeUndefined();

    const unmarked = projectMessages(
      [event('m.room.message', elementVoice({ 'org.matrix.msc3245.voice': undefined }))],
      HS
    )[0];
    expect(unmarked.media).toBeDefined();
    expect(unmarked.media?.voice).toBeUndefined();
  });

  it('drops out-of-range voice metadata but keeps the voice player', () => {
    for (const waveform of [[0, 1025], [0, 1.5], [-1, 3], [0, 'x'], 'not-an-array']) {
      expect(voiceOf(elementVoice({ 'org.matrix.msc1767.audio': { duration: 7300, waveform } }))).toEqual({
        durationMs: 7300,
        waveform: [],
      });
    }

    const long = Array.from({ length: 2000 }, (_, index) => index % 1025);
    expect(voiceOf(elementVoice({ 'org.matrix.msc1767.audio': { duration: 7300, waveform: long } }))).toEqual({
      durationMs: 7300,
      waveform: long,
    });

    for (const duration of [0, -5, 2 ** 31, '7300']) {
      expect(voiceOf(elementVoice({ 'org.matrix.msc1767.audio': { duration, waveform: [1] } }))).toEqual({
        durationMs: undefined,
        waveform: [1],
      });
    }
    // `info.duration` is not a second source.
    expect(voiceOf(elementVoice({ 'org.matrix.msc1767.audio': { waveform: [1] } }))).toEqual({
      durationMs: undefined,
      waveform: [1],
    });

    // A malformed container must not throw out of `projectMessages`.
    for (const container of [null, 'x', 7300, [], undefined]) {
      expect(voiceOf(elementVoice({ 'org.matrix.msc1767.audio': container }))).toEqual({ waveform: [] });
    }
  });

  it('builds an Element voice event that this client reads back as voice', () => {
    const keys = voiceKeys({ durationMs: 3200, waveform: [0, 512, 1024] });
    expect(keys).toEqual({
      info: { duration: 3200 },
      'org.matrix.msc1767.audio': { duration: 3200, waveform: [0, 512, 1024] },
      'org.matrix.msc3245.voice': {},
    });

    // As the server serves it: a blank body becomes the file name, and `info` gains the stored type and size.
    const served = {
      msgtype: 'm.audio',
      body: 'Voice message.webm',
      filename: 'Voice message.webm',
      url: `mxc://${HS}/voice-1`,
      ...keys,
      info: { duration: 3200, mimetype: 'video/webm', size: 1234 },
    };
    const [message] = projectMessages([event('m.room.message', served)], HS);
    expect(message.media?.voice).toEqual({ durationMs: 3200, waveform: [0, 512, 1024] });
    expect(message.media?.displayName).toBe(message.body);
  });
});

describe('lastMessageOf', () => {
  it('returns the newest non-blank message, ignoring reactions and blanks after it', () => {
    const text = event('m.room.message', { msgtype: 'm.text', body: 'latest' });
    const last = lastMessageOf(
      [
        event('m.room.message', { msgtype: 'm.text', body: 'older' }),
        text,
        event('m.reaction', { 'm.relates_to': { event_id: text.eventId, key: 'x' } }),
        event('m.room.message', {}),
      ],
      HS
    );
    expect(last?.body).toBe('latest');
  });

  it('the last message is the edited message, not the edit, and keeps its send time', () => {
    const original = event('m.room.message', { msgtype: 'm.text', body: 'hello' }, { timestamp: 1000 });
    const m2 = event('m.room.message', { msgtype: 'm.text', body: 'fixd' }, { timestamp: 1500 });
    const editOf = (target: RawEvent, body: string, timestamp: number) =>
      event(
        'm.room.message',
        {
          msgtype: 'm.text',
          body: `* ${body}`,
          'm.new_content': { msgtype: 'm.text', body },
          'm.relates_to': { rel_type: 'm.replace', event_id: target.eventId },
        },
        { timestamp }
      );
    const editOfM2 = editOf(m2, 'fixed', 5000);
    const editOfOriginal = editOf(original, 'hello there', 6000);

    expect(lastMessageOf([original, m2, editOfM2], HS)).toMatchObject({
      eventId: m2.eventId,
      body: 'fixed',
      timestamp: 1500,
    });
    expect(lastMessageOf([original, editOfOriginal], HS)).toMatchObject({
      eventId: original.eventId,
      body: 'hello there',
      timestamp: 1000,
    });
    expect(lastMessageOf([editOfM2], HS)).toBeUndefined();
  });
});

describe('calls', () => {
  const RING = 'org.matrix.msc4075.rtc.notification';
  const at = (timestamp: number, type: string, content: Record<string, unknown>, sender = ALICE): RawEvent =>
    event(type, content, { timestamp, sender });
  const ring = (timestamp: number, content: Record<string, unknown> = {}) =>
    at(timestamp, RING, { notification_type: 'ring', lifetime: 30_000, ...content });
  // The older membership is a state event, empty once the device has left.
  const callMember = (timestamp: number, sender: string, joined: boolean) =>
    at(timestamp, 'org.matrix.msc3401.call.member', joined ? { application: 'm.call', device_id: 'D' } : {}, sender);
  // The newer one says whether its member joined or left.
  const rtcMember = (timestamp: number, sender: string, membership: 'join' | 'leave') =>
    at(timestamp, 'org.matrix.msc4143.rtc.member', { slot_id: 's', member: { id: 'm', membership } }, sender);
  const text = (timestamp: number, body: string) => at(timestamp, 'm.room.message', { msgtype: 'm.text', body });
  // What became of the first event, a ring, judged by the events after it.
  const judged = ([first, ...newer]: RawEvent[], now = 1_000_000) => callOf(first, newer, now);

  it('places a ring at its time between the messages around it, without a body', () => {
    const before = text(1_000, 'before');
    const call = ring(2_000);
    const after = text(100_000, 'after');
    const messages = projectMessages([before, call, after], HS, { withCalls: true, now: 200_000 });
    expect(messages.map(message => message.eventId)).toEqual([before.eventId, call.eventId, after.eventId]);
    expect(messages[1]).toMatchObject({ body: '', timestamp: 2_000, sender: ALICE, call: { outcome: 'unanswered' } });
    expect(messages[0].call).toBeUndefined();
  });

  it('is answered when the other person joins while it rings, lasting until either leaves', () => {
    expect(judged([ring(1_000), callMember(5_000, BOB, true), callMember(725_000, ALICE, false)])).toEqual({
      outcome: 'answered',
      durationMs: 720_000,
    });
    expect(judged([ring(1_000), rtcMember(5_000, BOB, 'join'), rtcMember(65_000, BOB, 'leave')])).toEqual({
      outcome: 'answered',
      durationMs: 60_000,
    });
  });

  it('has no length while the leave that ended an answered call is not loaded', () => {
    expect(judged([ring(1_000), rtcMember(5_000, BOB, 'join')])).toEqual({ outcome: 'answered' });
  });

  it('is declined when the person rung turns it down', () => {
    const call = ring(1_000);
    const decline = at(3_000, 'org.matrix.msc4310.rtc.decline', { 'm.relates_to': { event_id: call.eventId } }, BOB);
    expect(judged([call, decline, callMember(4_000, ALICE, false)])).toEqual({ outcome: 'declined' });
  });

  it('is not declined by a decline of another ring', () => {
    const decline = at(3_000, 'org.matrix.msc4310.rtc.decline', { 'm.relates_to': { event_id: '$other' } }, BOB);
    expect(judged([ring(1_000), decline], 20_000)).toEqual({ outcome: 'ringing' });
  });

  it('is unanswered once the ringer leaves or the ring lifetime passes, and not answered by a join after the ringer left', () => {
    expect(judged([ring(1_000), rtcMember(3_000, ALICE, 'leave')], 4_000)).toEqual({ outcome: 'unanswered' });
    expect(judged([ring(1_000)], 31_000)).toEqual({ outcome: 'unanswered' });
    expect(judged([ring(1_000), rtcMember(35_000, ALICE, 'leave'), callMember(40_000, BOB, true)])).toEqual({
      outcome: 'unanswered',
    });
    expect(judged([ring(1_000), callMember(2_000, ALICE, true)])).toEqual({ outcome: 'unanswered' });
  });

  it('is answered by a join after the ring stopped while the ringer is still in the call', () => {
    expect(judged([ring(1_000), callMember(40_000, BOB, true), callMember(640_000, BOB, false)])).toEqual({
      outcome: 'answered',
      durationMs: 600_000,
    });
  });

  it('is ringing while the lifetime runs and nobody joined or left', () => {
    expect(judged([ring(1_000)], 20_000)).toEqual({ outcome: 'ringing' });
  });

  it('caps the lifetime at 90 seconds and defaults it to 30 seconds', () => {
    expect(judged([ring(0, { lifetime: 600_000 })], 89_000)?.outcome).toBe('ringing');
    expect(judged([ring(0, { lifetime: 600_000 })], 90_000)?.outcome).toBe('unanswered');
    expect(judged([ring(0, { lifetime: undefined })], 29_000)?.outcome).toBe('ringing');
    expect(judged([ring(0, { lifetime: undefined })], 30_000)?.outcome).toBe('unanswered');
  });

  it('takes the older call notify ring too, and no group notification or withdrawn ring', () => {
    const notify = at(3_000, 'org.matrix.msc4075.call.notify', { notify_type: 'ring', application: 'm.call' });
    const messages = projectMessages(
      [
        at(1_000, RING, { notification_type: 'notification', lifetime: 30_000 }),
        at(2_000, RING, { msc4354_sticky_key: 's' }),
        notify,
        at(4_000, 'org.matrix.msc4075.call.notify', { notify_type: 'notify', application: 'm.call' }),
      ],
      HS,
      { withCalls: true, now: 100_000 }
    );
    expect(messages.map(message => message.eventId)).toEqual([notify.eventId]);
  });

  it('makes a ring newer than the last message the preview, and moves the read marker to it', () => {
    const call = ring(5_000);
    const events = [text(1_000, 'hello'), call, rtcMember(6_000, BOB, 'join')];
    expect(lastMessageOf(events, HS, { withCalls: true, now: 100_000 })).toMatchObject({
      eventId: call.eventId,
      call: { outcome: 'answered' },
    });
    expect(newestEntryId(events, BOB, { withCalls: true, now: 100_000 })).toBe(call.eventId);
  });

  it('makes no entry, preview or read marker from a ring still ringing, and says when it stops', () => {
    const hello = text(1_000, 'hello');
    const call = ring(2_000);
    const events = [hello, call];
    const at = { withCalls: true, now: 20_000 };
    expect(projectMessages(events, HS, at).map(message => message.eventId)).toEqual([hello.eventId]);
    expect(lastMessageOf(events, HS, at)?.eventId).toBe(hello.eventId);
    expect(newestEntryId(events, BOB, at)).toBe(hello.eventId);
    expect(ringingUntil(events, 20_000)).toBe(32_000);

    const later = { withCalls: true, now: 32_000 };
    expect(lastMessageOf(events, HS, later)).toMatchObject({ eventId: call.eventId, call: { outcome: 'unanswered' } });
    expect(newestEntryId(events, BOB, later)).toBe(call.eventId);
    expect(ringingUntil(events, 32_000)).toBeUndefined();
  });

  it('names the ring from someone else still ringing, never the user’s own', () => {
    const call = ring(2_000);
    expect(ringingRingOf([text(1_000, 'hello'), call], BOB, 20_000)).toEqual({ eventId: call.eventId, media: 'video' });
    expect(ringingRingOf([call], ALICE, 20_000)).toBeUndefined();
    expect(ringingRingOf([call], BOB, 32_000)).toBeUndefined();
    expect(ringingRingOf([call, rtcMember(5_000, BOB, 'join')], BOB, 20_000)).toBeUndefined();
  });

  it('says a ring is for a voice call only when its caller started an audio call', () => {
    expect(ringingRingOf([ring(2_000, { 'm.call.intent': 'audio' })], BOB, 20_000)?.media).toBe('voice');
    expect(ringingRingOf([ring(2_000, { 'm.call.intent': 'video' })], BOB, 20_000)?.media).toBe('video');
  });

  it('makes no entry, preview or read marker from a ring where calls are not shown', () => {
    const hello = text(1_000, 'hello');
    const events = [hello, ring(2_000), rtcMember(6_000, BOB, 'join')];
    expect(projectMessages(events, HS, { now: 100_000 }).map(message => message.eventId)).toEqual([hello.eventId]);
    expect(lastMessageOf(events, HS, { now: 100_000 })?.eventId).toBe(hello.eventId);
    expect(newestEntryId(events, BOB)).toBe(hello.eventId);
  });
});

describe('group calls', () => {
  const at = (timestamp: number, type: string, content: Record<string, unknown>, sender = ALICE): RawEvent =>
    event(type, content, { timestamp, sender });
  // Sent once by whoever joins an empty group call.
  const started = (timestamp: number, sender = ALICE) =>
    at(timestamp, 'org.matrix.msc4075.rtc.notification', { notification_type: 'notification' }, sender);
  const member = (timestamp: number, sender: string, joined: boolean) =>
    at(timestamp, 'org.matrix.msc3401.call.member', joined ? { application: 'm.call', device_id: 'D' } : {}, sender);
  const text = (timestamp: number, body: string) => at(timestamp, 'm.room.message', { msgtype: 'm.text', body });
  const group = { withCalls: true, inGroup: true, now: 10_000_000 };

  it('is an entry from its start, with its length once the last person in it has left', () => {
    const call = started(1_000);
    const running = [text(500, 'before'), call, member(5_000, BOB, true), member(300_000, ALICE, false)];
    // Bob is still in it: the call runs on, so it has no length yet.
    expect(projectMessages(running, HS, group)[1]).toMatchObject({
      eventId: call.eventId,
      timestamp: 1_000,
      call: { outcome: 'answered' },
    });
    expect(projectMessages(running, HS, group)[1].call?.durationMs).toBeUndefined();

    const over = [...running, member(721_000, BOB, false)];
    expect(projectMessages(over, HS, group)[1].call).toEqual({ outcome: 'answered', durationMs: 720_000 });
    expect(lastMessageOf(over, HS, group)?.eventId).toBe(call.eventId);
    expect(newestEntryId(over, BOB, group)).toBe(call.eventId);
  });

  it('ends when its starter leaves a call nobody else joined', () => {
    const events = [started(1_000), member(61_000, ALICE, false)];
    expect(projectMessages(events, HS, group)[0].call).toEqual({ outcome: 'answered', durationMs: 60_000 });
  });

  it('never makes a ring an entry in a group, nor a group call an entry in a 1:1', () => {
    const ring = at(1_000, 'org.matrix.msc4075.rtc.notification', { notification_type: 'ring', lifetime: 30_000 });
    expect(projectMessages([ring], HS, group)).toEqual([]);
    expect(newestEntryId([ring], BOB, group)).toBeNull();
    expect(projectMessages([started(1_000)], HS, { withCalls: true, now: 10_000_000 })).toEqual([]);
  });

  it('is no entry where calls do not show', () => {
    expect(projectMessages([started(1_000)], HS, { inGroup: true })).toEqual([]);
  });
});

describe('endsRing', () => {
  const member = 'org.matrix.msc3401.call.member';
  const ringer = '@ringer:hs';
  const me = '@me:hs';
  const ends = (type: string, sender: string, content: Record<string, unknown> = {}) =>
    endsRing({ type, sender, content }, ringer, me);

  it('ends the ring when the caller leaves, the user joins on any device, or the call is declined', () => {
    expect(ends(member, ringer)).toBe(true);
    expect(ends(member, me, { application: 'm.call' })).toBe(true);
    expect(ends('org.matrix.msc4143.rtc.member', me, { member: { membership: 'join' } })).toBe(true);
    expect(ends('org.matrix.msc4310.rtc.decline', me)).toBe(true);
  });

  it('keeps ringing for the caller joining, someone else joining or leaving, and anything else', () => {
    expect(ends(member, ringer, { application: 'm.call' })).toBe(false);
    expect(ends(member, '@third:hs', { application: 'm.call' })).toBe(false);
    expect(ends(member, '@third:hs')).toBe(false);
    expect(ends('org.matrix.msc4310.rtc.decline', ringer)).toBe(false);
    expect(ends('m.room.message', ringer, { body: 'hi' })).toBe(false);
  });
});

describe('newestEntryId', () => {
  const text = (sender: string, body: string) => event('m.room.message', { msgtype: 'm.text', body }, { sender });

  it('keeps the read marker off the reader’s own newest message, and moves it to a newer one from someone else', () => {
    const hello = text(ALICE, 'hello');
    const mine = text(BOB, 'mine');
    expect(newestEntryId([hello, mine], BOB)).toBe(hello.eventId);
    expect(newestEntryId([mine], BOB)).toBeNull();
    const reply = text(ALICE, 'reply');
    expect(newestEntryId([hello, mine, reply], BOB)).toBe(reply.eventId);
    expect(newestEntryId([hello, mine, reply], ALICE)).toBe(mine.eventId);
  });

  it('puts the read marker on the reader’s own newest message when the loaded events may not reach the start of the room and hold none from someone else', () => {
    const mine = text(BOB, 'mine');
    const sending = { ...text(BOB, 'sending'), pending: true };
    expect(newestEntryId([mine, sending], BOB, { partial: true })).toBe(mine.eventId);
    expect(newestEntryId([mine, sending], BOB)).toBeNull();
    const hello = text(ALICE, 'hello');
    expect(newestEntryId([hello, mine], BOB, { partial: true })).toBe(hello.eventId);
  });
});
