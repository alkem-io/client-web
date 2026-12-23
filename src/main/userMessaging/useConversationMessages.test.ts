import { act, renderHook } from '@testing-library/react';
import { afterEach, describe, expect, it, vi } from 'vitest';
import { ActorType } from '@/core/apollo/generated/graphql-schema';
import { projectMessages } from './matrix/matrixEvents';
import { useConversationMessages } from './useConversationMessages';

const fixture = vi.hoisted(() => ({
  messages: [] as ReturnType<typeof projectMessages>,
  seenBy: undefined as { messageId: string; readerIds: string[] } | undefined,
  resolver: vi.fn(),
  authedRequest: vi.fn(),
}));
vi.mock('@/core/matrix/activeClient', () => ({
  useMatrixClient: () => ({ getUserId: () => '@alice:matrix.example', http: { authedRequest: fixture.authedRequest } }),
}));
vi.mock('@apollo/client', () => ({ useApolloClient: () => ({ query: fixture.resolver }) }));
vi.mock('./matrix/useConversationTimeline', () => ({
  useConversationTimeline: () => ({
    messages: fixture.messages,
    readUpToEventId: '$image',
    seenBy: fixture.seenBy,
    isLoading: false,
  }),
}));
vi.mock('./matrix/useActorProfiles', () => ({ useActorProfiles: () => new Map() }));

const conversation = {
  id: 'conversation',
  roomId: 'room',
  isGroup: false,
  attachmentBucketId: 'bucket-A',
  members: [{ id: 'alice', type: ActorType.User, displayName: 'Alice', presence: 'unknown' as const }],
};
const media = () =>
  projectMessages(
    [
      {
        eventId: '$image',
        type: 'm.room.message',
        sender: '@alice:matrix.example',
        timestamp: 1,
        content: {
          msgtype: 'm.image',
          url: 'mxc://matrix.example/media-1',
          body: 'caption',
          filename: 'résumé.png',
          info: { mimetype: 'image/png', size: 123, w: 640, h: 480 },
          'io.alkemio.document_id': '0b4f1c2e-7a3d-4e5f-8a9b-1c2d3e4f5a6b',
        },
      },
    ],
    'matrix.example'
  );

afterEach(() => {
  vi.unstubAllGlobals();
  vi.useRealTimers();
  fixture.seenBy = undefined;
  fixture.resolver.mockReset();
  fixture.authedRequest.mockReset();
});

describe('thread order', () => {
  it("keeps a message being sent after the messages before it when this device's clock is behind", () => {
    const text = (
      eventId: string,
      timestamp: number,
      extra: { txnId?: string; pending?: boolean; unsynced?: boolean } = {}
    ) => ({
      eventId,
      ...extra,
      type: 'm.room.message',
      sender: '@alice:matrix.example',
      timestamp,
      content: { msgtype: 'm.text', body: eventId },
    });
    // The timeline's order: the echo is last, and carries this device's time, two minutes behind the server's.
    fixture.messages = projectMessages(
      [
        text('$first', 1_000_000),
        text('$second', 1_060_000),
        text('~local', 940_000, { txnId: 'txn', pending: true, unsynced: true }),
      ],
      'matrix.example'
    );
    const { result } = renderHook(() => useConversationMessages(conversation));
    expect(result.current.messages.map(message => message.id)).toEqual(['$first', '$second', '~local']);
  });

  it('puts an older message that synced after a sent one before it, by the server time', () => {
    const text = (eventId: string, timestamp: number) => ({
      eventId,
      type: 'm.room.message',
      sender: '@alice:matrix.example',
      timestamp,
      content: { msgtype: 'm.text', body: eventId },
    });
    // The timeline's order: our message stays where it was sent, the other's older one arrived after it.
    fixture.messages = projectMessages([text('$ours', 1_060_000), text('$theirs', 1_000_000)], 'matrix.example');
    const { result } = renderHook(() => useConversationMessages(conversation));
    expect(result.current.messages.map(message => message.id)).toEqual(['$theirs', '$ours']);
  });
});

describe('native conversation attachment integration', () => {
  it('downloads a native room attachment through the Matrix session on demand', async () => {
    fixture.messages = media();
    const blob = new Blob(['image'], { type: 'image/png' });
    fixture.authedRequest.mockResolvedValue(blob);
    const { result } = renderHook(() => useConversationMessages({ ...conversation, attachmentBucketId: undefined }));
    expect(fixture.authedRequest).not.toHaveBeenCalled();
    const signal = new AbortController().signal;
    await expect(result.current.messages[0].attachments[0].load?.('media-1', signal)).resolves.toBe(blob);
    expect(fixture.authedRequest).toHaveBeenCalledExactlyOnceWith(
      'GET',
      '/media/download/matrix.example/media-1',
      undefined,
      undefined,
      { prefix: '/_matrix/client/v1', rawResponseBody: true, abortSignal: signal }
    );
  });
  it('renders event metadata at the direct bucket/reference URL with no resolver or eager probe', () => {
    fixture.messages = media();
    const fetch = vi.fn();
    vi.stubGlobal('fetch', fetch);
    const { result, rerender } = renderHook(
      ({ bucket }) => useConversationMessages({ ...conversation, attachmentBucketId: bucket }),
      {
        initialProps: { bucket: 'bucket-A' },
      }
    );
    expect(result.current.messages[0].attachments[0]).toMatchObject({
      id: 'media-1',
      displayName: 'résumé.png',
      mimeType: 'image/png',
      size: 123,
      width: 640,
      height: 480,
      url: `${window.location.origin}/api/private/rest/storage/file/by-reference?bucketId=bucket-A&ref=media-1`,
    });
    rerender({ bucket: 'bucket-B' });
    expect(result.current.messages[0].attachments[0].url).toContain('bucketId=bucket-B&ref=media-1');
    expect(fixture.resolver).not.toHaveBeenCalled();
    expect(fetch).not.toHaveBeenCalled();
  });

  it('reuses resource readiness only after a native media-load error', async () => {
    vi.useFakeTimers();
    fixture.messages = media();
    const fetch = vi.fn().mockResolvedValue({ ok: true });
    vi.stubGlobal('fetch', fetch);
    const { result } = renderHook(() => useConversationMessages(conversation));
    expect(fetch).not.toHaveBeenCalled();
    act(() => result.current.messages[0].attachments[0].onLoadError?.());
    await act(async () => vi.advanceTimersByTimeAsync(1000));
    expect(fetch).toHaveBeenCalledExactlyOnceWith(
      `${window.location.origin}/api/private/rest/storage/file/by-reference?bucketId=bucket-A&ref=media-1`,
      expect.objectContaining({ method: 'HEAD', credentials: 'include' })
    );
    expect(result.current.messages[0].attachments[0].retryKey).toBe(1);
    expect(fixture.resolver).not.toHaveBeenCalled();
  });
});

describe('who has seen the newest read message', () => {
  const withBob = {
    ...conversation,
    members: [...conversation.members, { id: 'bob', displayName: 'Bob', presence: 'unknown' as const }],
  };

  it('names the readers who are current members', () => {
    fixture.messages = media();
    fixture.seenBy = { messageId: '$image', readerIds: ['@bob:matrix.example', '@gone:matrix.example'] };
    const { result, rerender } = renderHook(() => useConversationMessages(withBob));
    expect(result.current.seenBy).toEqual({ messageId: '$image', readerNames: ['Bob'] });

    fixture.seenBy = { messageId: '$image', readerIds: ['@gone:matrix.example'] };
    rerender();
    expect(result.current.seenBy).toBeUndefined();
  });
});
