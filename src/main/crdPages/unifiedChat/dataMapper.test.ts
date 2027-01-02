import { describe, expect, it } from 'vitest';
import { ActorType } from '@/core/apollo/generated/graphql-schema';
import type { ReplyPreview } from '@/main/userMessaging/matrix/useConversationTimeline';
import type { ConversationMessage, MessageReaction } from '@/main/userMessaging/models';
import {
  GUIDANCE_INTRO_ID,
  injectGuidanceIntro,
  mapConversationToListItem,
  mapMembersToGroupMembers,
  mapMessageToChatMessage,
  mapReactionsToCommentReactions,
  sortUnifiedConversations,
  type UnifiedConversation,
  withActiveCallsFirst,
} from './dataMapper';

const GUIDANCE_VC = 'vc-guidance';
const ME = 'user-me';

const makeConversation = (overrides: Partial<UnifiedConversation> = {}): UnifiedConversation => ({
  id: 'c1',
  roomId: 'r1',
  isGroup: false,
  displayName: 'Conversation',
  avatarUri: undefined,
  unreadCount: 0,
  createdDate: new Date(0),
  lastMessage: undefined,
  members: [],
  isGuidance: false,
  pinned: false,
  userPinned: false,
  userMuted: false,
  ...overrides,
});

describe('sortUnifiedConversations', () => {
  it('places the pinned guidance conversation first, then newly-created, then by recency', () => {
    const guidance = makeConversation({ id: 'g', pinned: true, isGuidance: true, createdDate: new Date(1) });
    const newly = makeConversation({ id: 'new', createdDate: new Date(2) });
    const older = makeConversation({
      id: 'older',
      lastMessage: { id: 'm1', message: 'hi', timestamp: 100, reactions: [], attachments: [] },
    });
    const newer = makeConversation({
      id: 'newer',
      lastMessage: { id: 'm2', message: 'yo', timestamp: 200, reactions: [], attachments: [] },
    });

    const sorted = sortUnifiedConversations([older, newly, newer, guidance], 'new');
    expect(sorted.map(c => c.id)).toEqual(['g', 'new', 'newer', 'older']);
  });

  it('places user-pinned conversations below guidance and above the rest, newest first within each group', () => {
    const message = (timestamp: number) => ({
      id: `m${timestamp}`,
      message: 'x',
      timestamp,
      reactions: [],
      attachments: [],
    });
    const guidance = makeConversation({ id: 'g', pinned: true, isGuidance: true, createdDate: new Date(1) });
    const pinnedOld = makeConversation({ id: 'pinned-old', userPinned: true, lastMessage: message(100) });
    const pinnedNew = makeConversation({ id: 'pinned-new', userPinned: true, lastMessage: message(300) });
    const newly = makeConversation({ id: 'new', createdDate: new Date(2) });
    const recent = makeConversation({ id: 'recent', lastMessage: message(500) });
    const stale = makeConversation({ id: 'stale', lastMessage: message(50) });

    const sorted = sortUnifiedConversations([stale, pinnedOld, recent, newly, pinnedNew, guidance], 'new');
    expect(sorted.map(c => c.id)).toEqual(['g', 'pinned-new', 'pinned-old', 'new', 'recent', 'stale']);
  });

  it('keeps a user-pinned newly-created conversation in the pinned group by recency', () => {
    const pinnedNewly = makeConversation({ id: 'new', userPinned: true, createdDate: new Date(10) });
    const pinnedRecent = makeConversation({
      id: 'pinned-recent',
      userPinned: true,
      lastMessage: { id: 'm', message: 'x', timestamp: 500, reactions: [], attachments: [] },
    });

    const sorted = sortUnifiedConversations([pinnedNewly, pinnedRecent], 'new');
    expect(sorted.map(c => c.id)).toEqual(['pinned-recent', 'new']);
  });
});

describe('mapReactionsToCommentReactions', () => {
  const reaction = (emoji: string, senderId: string): MessageReaction => ({
    id: `${emoji}-${senderId}`,
    emoji,
    timestamp: 0,
    sender: { id: senderId, profile: { displayName: senderId } },
  });

  it('groups by emoji with counts and hasReacted for the current user', () => {
    const result = mapReactionsToCommentReactions([reaction('👍', ME), reaction('👍', 'u2'), reaction('🎉', 'u2')], ME);
    const thumbs = result.find(r => r.emoji === '👍');
    const party = result.find(r => r.emoji === '🎉');
    expect(thumbs).toMatchObject({ count: 2, hasReacted: true });
    expect(party).toMatchObject({ count: 1, hasReacted: false });
  });
});

describe('mapMessageToChatMessage', () => {
  it('marks own messages and maps sender to an author', () => {
    const msg: ConversationMessage = {
      id: 'm1',
      message: 'hello',
      timestamp: 500,
      sender: { id: ME, displayName: 'Me', avatarUri: undefined, presence: 'unknown' },
      reactions: [],
      attachments: [],
    };
    const result = mapMessageToChatMessage(msg, { currentUserId: ME, loadedMessages: new Map() });
    expect(result).toMatchObject({ id: 'm1', isOwn: true, timestampMs: 500 });
    expect(result.author).toMatchObject({ id: ME, name: 'Me' });
  });

  it('treats messages from another sender as not own', () => {
    const msg: ConversationMessage = {
      id: 'm2',
      message: 'hi',
      timestamp: 1,
      sender: { id: 'other', displayName: 'Other', presence: 'unknown' },
      reactions: [],
      attachments: [],
    };
    expect(mapMessageToChatMessage(msg, { currentUserId: ME, loadedMessages: new Map() }).isOwn).toBe(false);
  });

  it('carries the sender presence and status message to the author', () => {
    const msg: ConversationMessage = {
      id: 'm3',
      message: 'hi',
      timestamp: 1,
      sender: { id: 'other', displayName: 'Other', presence: 'away', statusMessage: 'In a workshop' },
      reactions: [],
      attachments: [],
    };
    expect(mapMessageToChatMessage(msg, { currentUserId: ME, loadedMessages: new Map() }).author).toMatchObject({
      presence: 'away',
      statusMessage: 'In a workshop',
    });
  });

  it('maps the edit time to editedAtMs', () => {
    const msg: ConversationMessage = {
      id: 'm4',
      message: 'fixed',
      timestamp: 1,
      sender: { id: ME, displayName: 'Me', presence: 'unknown' },
      reactions: [],
      attachments: [],
    };
    const options = { currentUserId: ME, loadedMessages: new Map() };
    expect(mapMessageToChatMessage({ ...msg, editedAt: 7 }, options).editedAtMs).toBe(7);
    expect(mapMessageToChatMessage(msg, options).editedAtMs).toBeUndefined();
  });
});

describe('mapMessageToChatMessage — seen', () => {
  const messages: ConversationMessage[] = ['m1', 'm2', 'm3'].map((id, index) => ({
    id,
    message: id,
    timestamp: index,
    sender: { id: ME, displayName: 'Me', presence: 'unknown' },
    reactions: [],
    attachments: [],
  }));
  const seenOf = (isGroup: boolean, readerNames: string[]) =>
    messages.map(
      message =>
        mapMessageToChatMessage(message, {
          currentUserId: ME,
          loadedMessages: new Map(),
          seenBy: { messageId: 'm2', readerNames },
          isGroup,
        }).seen
    );

  it('marks only the named message, without names in a one-to-one chat', () => {
    expect(seenOf(false, ['Anna'])).toEqual([undefined, {}, undefined]);
  });

  it.each([[['Anna']], [['Anna', 'Bob', 'Carl']], [['Anna', 'Bob', 'Carl', 'Dana', 'Eve']]])(
    'carries every reader name in a group: %j',
    readerNames => {
      expect(seenOf(true, readerNames)).toEqual([undefined, { readerNames }, undefined]);
    }
  );

  it('marks nothing when nobody has read a message', () => {
    const options = { currentUserId: ME, loadedMessages: new Map(), isGroup: true };
    expect(messages.map(message => mapMessageToChatMessage(message, options).seen)).toEqual([
      undefined,
      undefined,
      undefined,
    ]);
  });
});

describe('mapMessageToChatMessage — replies', () => {
  const message = (id: string, overrides: Partial<ConversationMessage> = {}): ConversationMessage => ({
    id,
    message: '',
    timestamp: 1,
    sender: { id: 'other', displayName: 'Other', presence: 'unknown' },
    reactions: [],
    attachments: [],
    ...overrides,
  });

  it('quotes a loaded parent by its author and text, or by its file name when it has no text', () => {
    const parent = message('$parent', { message: 'the question' });
    const photo = message('$photo', { attachments: [{ displayName: 'photo.png' }] });
    const loadedMessages = new Map([
      [parent.id, parent],
      [photo.id, photo],
    ]);
    const options = { currentUserId: ME, loadedMessages };

    expect(mapMessageToChatMessage(message('r1', { replyTo: { eventId: '$parent' } }), options).replyTo).toEqual({
      id: '$parent',
      authorName: 'Other',
      excerpt: 'the question',
      isVoice: false,
    });
    expect(mapMessageToChatMessage(message('r2', { replyTo: { eventId: '$photo' } }), options).replyTo).toMatchObject({
      excerpt: 'photo.png',
    });
  });

  it('marks a parent that is not loaded as missing, and leaves a plain message without a quote', () => {
    const options = { currentUserId: ME, loadedMessages: new Map() };
    expect(mapMessageToChatMessage(message('r1', { replyTo: { eventId: '$gone' } }), options).replyTo).toEqual({
      id: '$gone',
      isMissing: true,
    });
    expect(mapMessageToChatMessage(message('m1'), options).replyTo).toBeUndefined();
  });

  it('marks a parent that is still being looked up as loading, and as missing once the lookup found nothing', () => {
    const reply = message('r1', { replyTo: { eventId: '$far' } });
    const pending = { currentUserId: ME, loadedMessages: new Map(), replyPreviews: new Map([['$far', null]]) };
    expect(mapMessageToChatMessage(reply, pending).replyTo).toEqual({ id: '$far', isLoading: true });
    const answered = {
      currentUserId: ME,
      loadedMessages: new Map(),
      replyPreviews: new Map<string, ReplyPreview | null>(),
    };
    expect(mapMessageToChatMessage(reply, answered).replyTo).toEqual({ id: '$far', isMissing: true });
  });

  it('quotes an unloaded parent from the admitted room context', () => {
    const options = {
      currentUserId: ME,
      loadedMessages: new Map(),
      replyPreviews: new Map([['$parent', { excerpt: 'edited context' }]]),
    };
    expect(mapMessageToChatMessage(message('r1', { replyTo: { eventId: '$parent' } }), options).replyTo).toEqual({
      id: '$parent',
      excerpt: 'edited context',
    });
  });

  it('quotes a deleted parent as deleted, without its author or text, loaded or not', () => {
    const reply = message('r1', { replyTo: { eventId: '$parent' } });
    const loaded = {
      currentUserId: ME,
      loadedMessages: new Map([['$parent', message('$parent', { deleted: true })]]),
    };
    expect(mapMessageToChatMessage(reply, loaded).replyTo).toEqual({ id: '$parent', isDeleted: true });
    const fromContext = {
      currentUserId: ME,
      loadedMessages: new Map(),
      replyPreviews: new Map([['$parent', { deleted: true }]]),
    };
    expect(mapMessageToChatMessage(reply, fromContext).replyTo).toEqual({ id: '$parent', isDeleted: true });
  });
});

describe('the html form of a message', () => {
  const html = {
    message: '@Ann hi',
    formattedBody: '<a href="https://matrix.to/#/@ann:hs">Ann</a> hi',
    mentions: { '@ann:hs': { name: 'Ann Now', href: '/user/ann' } },
  };
  const message = (id: string, overrides: Partial<ConversationMessage> = {}): ConversationMessage => ({
    id,
    message: '',
    timestamp: 1,
    reactions: [],
    attachments: [],
    ...overrides,
  });

  it('reaches the bubble and the quote of a reply to it', () => {
    const parent = message('$parent', html);
    const options = { currentUserId: ME, loadedMessages: new Map([[parent.id, parent]]) };

    expect(mapMessageToChatMessage(parent, options)).toMatchObject({
      content: '@Ann hi',
      formattedBody: html.formattedBody,
      mentions: html.mentions,
    });
    expect(mapMessageToChatMessage(message('r1', { replyTo: { eventId: '$parent' } }), options).replyTo).toMatchObject({
      excerpt: '@Ann hi',
      formattedBody: html.formattedBody,
      mentions: html.mentions,
    });
  });

  it('the conversation list and a quote know a voice message from other files and from a caption', () => {
    const file = { id: 'a1', displayName: 'Voice message.ogg', mimeType: 'audio/ogg' };
    const voice = { ...file, voice: { waveform: [] } };
    const isVoice = (body: string, attachment: typeof file) => {
      const parent = message('$parent', { message: body, attachments: [attachment] });
      const listed = mapConversationToListItem(makeConversation({ lastMessage: parent }), {
        currentUserId: ME,
        formatTimestamp: String,
      }).lastMessageIsVoice;
      const quoted = mapMessageToChatMessage(message('r1', { replyTo: { eventId: '$parent' } }), {
        currentUserId: ME,
        loadedMessages: new Map([['$parent', parent]]),
      }).replyTo?.isVoice;
      return [listed, quoted];
    };

    expect(isVoice('Voice message.ogg', voice)).toEqual([true, true]);
    expect(isVoice('', voice)).toEqual([true, true]);
    expect(isVoice('listen to this', voice)).toEqual([false, false]);
    expect(isVoice('Voice message.ogg', file)).toEqual([false, false]);
  });

  it('the conversation list preview shows its body unchanged, and a legacy body as the name', () => {
    const options = { currentUserId: ME, formatTimestamp: String };
    const preview = (body: string) =>
      mapConversationToListItem(makeConversation({ lastMessage: message('m1', { ...html, message: body }) }), options)
        .lastMessagePreview;

    expect(preview('@Ann Lee, see [docs](https://x/docs)')).toBe('@Ann Lee, see [docs](https://x/docs)');
    expect(preview('hi [@Ann Lee](https://x/user/ann)')).toBe('hi @Ann Lee');
  });
});

describe('mapConversationToListItem presence', () => {
  const member = (id: string, presence: 'online' | 'offline') => ({
    id,
    type: ActorType.User,
    displayName: id,
    presence,
  });
  const options = { currentUserId: ME, formatTimestamp: String };

  it('a 1:1 row carries the counterpart presence', () => {
    const conversation = makeConversation({ members: [member(ME, 'offline'), member('ann', 'online')] });
    expect(mapConversationToListItem(conversation, options).presence).toBe('online');
  });

  it.each([
    ['a group', { isGroup: true }],
    ['the guidance conversation', { isGuidance: true }],
  ])('%s row carries no presence', (_name, overrides) => {
    const conversation = makeConversation({ ...overrides, members: [member(ME, 'online'), member('ann', 'online')] });
    expect(mapConversationToListItem(conversation, options).presence).toBeUndefined();
  });
});

describe('mapConversationToListItem mute', () => {
  it('carries the user mute to the row', () => {
    const options = { currentUserId: ME, formatTimestamp: String };
    expect(mapConversationToListItem(makeConversation({ userMuted: true }), options).userMuted).toBe(true);
    expect(mapConversationToListItem(makeConversation(), options).userMuted).toBe(false);
  });
});

describe('mapMembersToGroupMembers', () => {
  it("carries each member's presence and status message, the current user's included", () => {
    const members = [
      { id: ME, type: ActorType.User, displayName: 'Me', presence: 'online' as const, statusMessage: 'Focusing' },
      { id: 'ann', type: ActorType.User, displayName: 'Ann', presence: 'busy' as const },
    ];
    expect(mapMembersToGroupMembers(members, ME, new Map())).toEqual([
      { id: ME, name: 'Me', avatarUrl: undefined, isCurrentUser: true, presence: 'online', statusMessage: 'Focusing' },
      {
        id: 'ann',
        name: 'Ann',
        avatarUrl: undefined,
        isCurrentUser: false,
        presence: 'busy',
        statusMessage: undefined,
      },
    ]);
  });

  it('takes only the profile address from the looked-up profiles, and leaves it unset when there is none', () => {
    const members = [
      { id: 'ann', type: ActorType.User, displayName: 'Ann', avatarUri: 'matrix.png', presence: 'online' as const },
      { id: 'bob', type: ActorType.User, displayName: 'Bob', presence: 'online' as const },
      { id: 'cas', type: ActorType.User, displayName: 'Cas', presence: 'online' as const },
    ];
    const profiles = new Map([
      ['ann', { displayName: 'Ann Directory', avatarUri: 'directory.png', url: 'https://alkem.io/user/ann' }],
      ['bob', { displayName: 'Bob' }],
    ]);
    const [ann, bob, cas] = mapMembersToGroupMembers(members, ME, profiles);
    expect(ann).toMatchObject({ name: 'Ann', avatarUrl: 'matrix.png', profileUrl: 'https://alkem.io/user/ann' });
    expect(bob.profileUrl).toBeUndefined();
    expect(cas.profileUrl).toBeUndefined();
  });
});

describe('injectGuidanceIntro', () => {
  const author = { id: GUIDANCE_VC, name: 'Guidance', isVirtualContributor: true };

  it('returns only the intro when there is no history', () => {
    const result = injectGuidanceIntro([], { text: 'Welcome', author });
    expect(result).toHaveLength(1);
    expect(result[0]).toMatchObject({ id: GUIDANCE_INTRO_ID, content: 'Welcome', timestampMs: 0, isOwn: false });
  });

  it('prepends the intro before existing messages', () => {
    const existing = [{ id: 'm1', content: 'hi', timestampMs: 1, reactions: [], isOwn: false }];
    const result = injectGuidanceIntro(existing, { text: 'Welcome', author });
    expect(result.map(m => m.id)).toEqual([GUIDANCE_INTRO_ID, 'm1']);
  });
});

describe('mapMemberToCommentAuthor virtual contributor flag', () => {
  it('is derived from ActorType, not __typename', async () => {
    const { mapMemberToCommentAuthor } = await import('./dataMapper');
    const author = mapMemberToCommentAuthor({
      id: GUIDANCE_VC,
      type: ActorType.VirtualContributor,
      presence: 'unknown',
      displayName: 'Guidance',
    });
    expect(author.isVirtualContributor).toBe(true);
  });
});

describe('withActiveCallsFirst', () => {
  it('moves conversations with a running call to the top, below the pinned one, keeping the order otherwise', () => {
    const items = [
      { id: 'pinned', pinned: true },
      { id: 'recent' },
      { id: 'older-call', hasActiveCall: true },
      { id: 'older' },
      { id: 'oldest-call', hasActiveCall: true },
    ];
    expect(withActiveCallsFirst(items, null).map(item => item.id)).toEqual([
      'pinned',
      'older-call',
      'oldest-call',
      'recent',
      'older',
    ]);
  });

  it('keeps the newly-created conversation directly below the pinned one', () => {
    const items = [{ id: 'pinned', pinned: true }, { id: 'new' }, { id: 'call', hasActiveCall: true }];
    expect(withActiveCallsFirst(items, 'new').map(item => item.id)).toEqual(['pinned', 'new', 'call']);
  });

  it('keeps user-pinned conversations above the newly-created one and running calls', () => {
    const items = [
      { id: 'guidance', pinned: true },
      { id: 'new' },
      { id: 'call', hasActiveCall: true },
      { id: 'user-pinned', userPinned: true },
    ];
    expect(withActiveCallsFirst(items, 'new').map(item => item.id)).toEqual(['guidance', 'user-pinned', 'new', 'call']);
  });
});

describe('calls', () => {
  const ring = (call: ConversationMessage['call'], senderId = 'other'): ConversationMessage => ({
    id: 'ring',
    message: '',
    timestamp: 2_000,
    sender: { id: senderId, displayName: 'Ringer', presence: 'unknown' },
    reactions: [],
    attachments: [],
    call,
  });
  const callFor = (message: ConversationMessage) =>
    mapMessageToChatMessage(message, { currentUserId: ME, loadedMessages: new Map() }).call;

  it('reads an unanswered ring as missed by the person rung and as no answer for the ringer', () => {
    expect(callFor(ring({ outcome: 'unanswered' }))).toEqual({ kind: 'missed' });
    expect(callFor(ring({ outcome: 'unanswered' }, ME))).toEqual({ kind: 'noAnswer' });
  });

  it('reads a declined ring as declined for both', () => {
    expect(callFor(ring({ outcome: 'declined' }))).toEqual({ kind: 'declined' });
    expect(callFor(ring({ outcome: 'declined' }, ME))).toEqual({ kind: 'declined' });
  });

  it('reads an answered call with its length in whole minutes, at least one, and without it when unknown', () => {
    expect(callFor(ring({ outcome: 'answered', durationMs: 12 * 60_000 + 20_000 }))).toEqual({
      kind: 'call',
      minutes: 12,
    });
    expect(callFor(ring({ outcome: 'answered', durationMs: 15_000 }))).toEqual({ kind: 'call', minutes: 1 });
    expect(callFor(ring({ outcome: 'answered' }))).toEqual({ kind: 'call', minutes: undefined });
  });

  it('gives a call no author, so it stands alone in the thread', () => {
    expect(
      mapMessageToChatMessage(ring({ outcome: 'unanswered' }), { currentUserId: ME, loadedMessages: new Map() }).author
    ).toBeUndefined();
  });

  it('makes a call the last message of the list row, which sorts the conversation by it', () => {
    const options = { currentUserId: ME, formatTimestamp: String };
    const called = makeConversation({ id: 'called', lastMessage: ring({ outcome: 'unanswered' }) });
    const older = makeConversation({ id: 'older', lastMessage: { ...ring(undefined), id: 'm', timestamp: 1_000 } });
    expect(mapConversationToListItem(called, options).lastMessageCall).toBe('missed');
    expect(mapConversationToListItem(older, options).lastMessageCall).toBeUndefined();
    expect(sortUnifiedConversations([older, called], null).map(conversation => conversation.id)).toEqual([
      'called',
      'older',
    ]);
  });
});
