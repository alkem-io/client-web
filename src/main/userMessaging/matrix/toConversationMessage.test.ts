import { describe, expect, it } from 'vitest';
import type { ConversationMember } from '../models';
import type { ParsedMessage } from './matrixEvents';
import { mentionedActorIds, nonMemberActorIds, toConversationMessage } from './toConversationMessage';

const member = (id: string, displayName: string): ConversationMember =>
  ({
    id,
    displayName,
    avatarUri: `https://avatar/${id}`,
    presence: 'away',
    statusMessage: `${displayName} is busy`,
    type: 'USER',
  }) as ConversationMember;

const parsed = (overrides: Partial<ParsedMessage> = {}): ParsedMessage => ({
  eventId: '$e1',
  body: 'hi',
  timestamp: 5,
  sender: '@alice:hs',
  reactions: [],
  ...overrides,
});

describe('toConversationMessage', () => {
  it('maps the sender to the member whose actor id is the Matrix localpart, with its presence and status message', () => {
    const message = toConversationMessage(parsed(), {
      members: [member('alice', 'Alice')],
      otherProfiles: new Map(),
      attachmentBucketId: undefined,
    });
    expect(message).toEqual({
      id: '$e1',
      message: 'hi',
      timestamp: 5,
      sender: {
        id: 'alice',
        displayName: 'Alice',
        avatarUri: 'https://avatar/alice',
        presence: 'away',
        statusMessage: 'Alice is busy',
      },
      reactions: [],
      attachments: [],
    });
  });

  it('uses a looked-up profile for a former member, and no profile when the lookup gave none', () => {
    const context = {
      members: [],
      otherProfiles: new Map([['alice', { displayName: 'Alice (left)' }]]),
      attachmentBucketId: undefined,
    };
    expect(toConversationMessage(parsed(), context).sender).toEqual({
      id: 'alice',
      displayName: 'Alice (left)',
      avatarUri: undefined,
      presence: 'unknown',
    });
    expect(toConversationMessage(parsed({ sender: '@ghost:hs' }), context).sender).toEqual({
      id: 'ghost',
      displayName: '',
      avatarUri: undefined,
      presence: 'unknown',
    });
  });

  it('uses the room bucket and Matrix reference directly for every media event', () => {
    const media = parsed({
      media: { externalReference: 'm1', displayName: 'résumé.mp4', mimeType: 'video/mp4', size: 123 },
    });
    const context = { members: [], otherProfiles: new Map(), attachmentBucketId: 'bucket-A' };
    const [attachment] = toConversationMessage(media, context).attachments;
    expect(attachment).toEqual({
      id: 'm1',
      displayName: 'résumé.mp4',
      mimeType: 'video/mp4',
      size: 123,
      width: undefined,
      height: undefined,
      url: `${window.location.origin}/api/private/rest/storage/file/by-reference?bucketId=bucket-A&ref=m1`,
    });
    const forwarded = toConversationMessage(media, { ...context, attachmentBucketId: 'bucket-B' });
    expect(forwarded.attachments[0].url).toContain('bucketId=bucket-B&ref=m1');
    expect(toConversationMessage(media, { ...context, attachmentBucketId: null }).attachments[0].url).toBeUndefined();
  });

  it('keeps voice metadata on the chat attachment', () => {
    const voice = { durationMs: 7300, waveform: [0, 512, 1024] };
    const message = parsed({
      body: 'Voice message',
      media: { externalReference: 'v1', displayName: 'Voice message', mimeType: 'audio/ogg', voice },
    });
    const context = { members: [], otherProfiles: new Map(), attachmentBucketId: 'bucket-A' };
    expect(toConversationMessage(message, context).attachments[0].voice).toEqual(voice);
  });

  it('maps reactions with their senders', () => {
    const message = toConversationMessage(
      parsed({ reactions: [{ eventId: '$r', emoji: '👍', timestamp: 6, sender: '@bob:hs' }] }),
      { members: [member('bob', 'Bob')], otherProfiles: new Map(), attachmentBucketId: undefined }
    );
    expect(message.reactions).toEqual([
      { id: '$r', emoji: '👍', timestamp: 6, sender: { id: 'bob', profile: { displayName: 'Bob' } } },
    ]);
  });
});

describe('toConversationMessage — replies', () => {
  it('carries the replied-to event id, and none for a plain message', () => {
    const context = { members: [], otherProfiles: new Map(), attachmentBucketId: undefined };
    expect(toConversationMessage(parsed({ replyToEventId: '$parent' }), context).replyTo).toEqual({
      eventId: '$parent',
    });
    expect(toConversationMessage(parsed(), context).replyTo).toBeUndefined();
  });
});

describe('toConversationMessage — edits', () => {
  it('carries the edit time', () => {
    const context = { members: [], otherProfiles: new Map(), attachmentBucketId: undefined };
    expect(toConversationMessage(parsed({ editedAt: 9 }), context).editedAt).toBe(9);
    expect(toConversationMessage(parsed(), context).editedAt).toBeUndefined();
  });
});

describe('toConversationMessage — deleted', () => {
  it('carries that the message was deleted, with no text or attachments', () => {
    const context = { members: [], otherProfiles: new Map(), attachmentBucketId: undefined };
    expect(toConversationMessage(parsed({ body: '', deleted: true }), context)).toMatchObject({
      message: '',
      attachments: [],
      reactions: [],
      deleted: true,
    });
    expect(toConversationMessage(parsed(), context).deleted).toBeUndefined();
  });
});

describe('nonMemberActorIds', () => {
  it('lists senders and reactors who are not members, once each', () => {
    expect(
      nonMemberActorIds(
        [
          parsed({
            sender: '@alice:hs',
            reactions: [{ eventId: '$r', emoji: 'x', timestamp: 1, sender: '@carol:hs' }],
          }),
          parsed({ sender: '@bob:hs' }),
          parsed({ sender: '@bob:hs' }),
        ],
        [member('alice', 'Alice')]
      ).sort()
    ).toEqual(['bob', 'carol']);
  });
});

describe('the html form', () => {
  const html = parsed({
    body: '@Ann @Gone',
    formattedBody: '<a href="https://matrix.to/#/@ann:hs">Ann</a> <a href="https://matrix.to/#/@gone:hs">Gone</a>',
    mentionedUserIds: ['@ann:hs', '@gone:hs'],
  });

  it('lists the mentioned actors of the messages, once each', () => {
    expect(mentionedActorIds([html, html, parsed()])).toEqual(['ann', 'gone']);
  });

  it('carries the html and each declared person, resolved to the current name and profile where known', () => {
    const message = toConversationMessage(html, {
      members: [],
      otherProfiles: new Map(),
      mentionProfiles: new Map([['ann', { displayName: 'Ann Now', url: '/user/ann' }]]),
    });
    expect(message.formattedBody).toBe(html.formattedBody);
    expect(message.mentions).toEqual({ '@ann:hs': { name: 'Ann Now', href: '/user/ann' }, '@gone:hs': undefined });
    expect(Object.keys(message.mentions ?? {})).toEqual(['@ann:hs', '@gone:hs']);
  });

  it('carries neither for a message without it', () => {
    const message = toConversationMessage(parsed(), { members: [], otherProfiles: new Map() });
    expect(message.formattedBody).toBeUndefined();
    expect(message.mentions).toBeUndefined();
  });
});
