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

describe('toConversationMessage — mentions written by another Matrix client', () => {
  const profiles = new Map([
    ['bob', { displayName: 'Bob Builder', url: '/user/bob' }],
    ['odd', { displayName: 'Od]d [N](a)*me', url: '/user/odd' }],
    ['nolink', { displayName: 'No Link' }],
  ]);
  const text = (body: string, mentions: ParsedMessage['mentions']) =>
    toConversationMessage(parsed({ body, mentions }), { members: [], otherProfiles: profiles }).message;

  it('writes the mention as Alkemio writes its own, with the name and link Alkemio holds', () => {
    expect(text('Bob: can you look?', [{ userId: '@bob:hs', label: 'Bob' }])).toBe(
      '[@Bob Builder](/user/bob): can you look?'
    );
    // Some clients put the `@` in the body themselves.
    expect(text('hey @Bob', [{ userId: '@bob:hs', label: 'Bob' }])).toBe('hey [@Bob Builder](/user/bob)');
  });

  it('escapes a name with Markdown characters, so it stays one mention', () => {
    expect(text('thanks Odd', [{ userId: '@odd:hs', label: 'Odd' }])).toBe(
      'thanks [@Od\\]d \\[N\\]\\(a\\)\\*me](/user/odd)'
    );
  });

  it('takes each mention in order and only as whole words', () => {
    expect(
      text('Bobby and Bob met Bob', [
        { userId: '@bob:hs', label: 'Bob' },
        { userId: '@bob:hs', label: 'Bob' },
      ])
    ).toBe('Bobby and [@Bob Builder](/user/bob) met [@Bob Builder](/user/bob)');
  });

  it('leaves the body as it was for someone Alkemio cannot link, or a label the body does not carry', () => {
    expect(text('ask No Link and Eve', [{ userId: '@nolink:hs', label: 'No Link' }])).toBe('ask No Link and Eve');
    expect(text('ask Eve', [{ userId: '@eve:hs', label: 'Eve' }])).toBe('ask Eve');
    expect(text('hello there', [{ userId: '@bob:hs', label: 'Bob' }])).toBe('hello there');
    expect(text('hi', undefined)).toBe('hi');
  });

  it('never puts the other client’s label into the link', () => {
    const label = '](javascript:alert(1)) [x';
    expect(text(`see ${label} now`, [{ userId: '@bob:hs', label }])).toBe('see [@Bob Builder](/user/bob) now');
  });
});

describe('mentionedActorIds', () => {
  it('lists the people mentioned outside the body, once each', () => {
    expect(
      mentionedActorIds([
        parsed({ mentions: [{ userId: '@bob:hs', label: 'Bob' }] }),
        parsed({
          mentions: [
            { userId: '@bob:hs', label: 'B' },
            { userId: '@carol:hs', label: 'C' },
          ],
        }),
        parsed(),
      ])
    ).toEqual(['bob', 'carol']);
  });
});
