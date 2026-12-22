import { renderHook, waitFor } from '@testing-library/react';
import { beforeEach, describe, expect, it, vi } from 'vitest';

const harness = vi.hoisted(() => ({
  signedIn: false,
  prepared: true,
  sessionLoading: false,
  documentActive: true,
  readHistory: vi.fn(),
  mark: vi.fn().mockResolvedValue({}),
  signedTimeline: vi.fn(),
}));
const roomId = '00000000-0000-4000-8000-000000000012';
const matrixRoomId = `!${roomId}:matrix.test`;

vi.mock('@/core/apollo/generated-v2/apollo-hooks', () => ({
  useNativeConfigurationQuery: () => ({
    data: { config: { matrix: { sessionBaseUrl: '/', serverName: 'matrix.test' } } },
  }),
}));
vi.mock('@/core/foundation/NativeFoundationProvider', () => ({
  useNativeFoundation: () => ({
    data: harness.sessionLoading ? undefined : { viewer: { session: { authenticated: harness.signedIn } } },
    loading: harness.sessionLoading,
  }),
}));
vi.mock('@/core/matrix/activeClient', () => {
  const client = {
    getUserId: () => '@viewer:matrix.test',
    setRoomReadMarkersHttpRequest: harness.mark,
  };
  return { useMatrixClient: () => (harness.signedIn && harness.prepared ? client : null) };
});
vi.mock('@/core/matrix/nativeMatrixSessionFetch', () => ({
  sessionEndpoint: () => 'https://app.test',
  matrixSessionFetch: () => harness.readHistory,
}));
vi.mock('../useIsDocumentActive', () => ({ useIsDocumentActive: () => harness.documentActive }));
vi.mock('./useConversationTimeline', () => ({
  useConversationTimeline: (room: string | null, isGroup: boolean, onDemand: boolean, newestOnly: boolean) =>
    harness.signedTimeline(room, isGroup, onDemand, newestOnly),
}));

import { useNativeRoomTimeline } from './useNativeRoomTimeline';

describe('useNativeRoomTimeline', () => {
  beforeEach(() => {
    harness.signedIn = false;
    harness.prepared = true;
    harness.sessionLoading = false;
    harness.documentActive = true;
    harness.readHistory.mockReset();
    harness.mark.mockClear();
    harness.signedTimeline.mockReset().mockReturnValue({ messages: [], readUpToEventId: null, isLoading: false });
  });

  it('waits for the native session verdict before choosing signed-in or public history', () => {
    harness.sessionLoading = true;
    const { result } = renderHook(() => useNativeRoomTimeline(roomId));
    expect(result.current.loading).toBe(true);
    expect(harness.signedTimeline).toHaveBeenCalledWith(null, false, true, false);
    expect(harness.readHistory).not.toHaveBeenCalled();
  });

  it.each([true, false])('tells a signed-in consumer when the SDK is missing (establishing = %s)', establishing => {
    harness.signedIn = true;
    harness.prepared = false;
    harness.signedTimeline.mockReturnValue({ messages: [], readUpToEventId: null, isLoading: establishing });
    const { result } = renderHook(() => useNativeRoomTimeline(roomId));
    expect(result.current.loading).toBe(establishing);
    expect(result.current.unavailable).toBe(!establishing);
    expect(harness.readHistory).not.toHaveBeenCalled();
  });

  it('uses session history and its continuation for a signed-out reader, without opening an SDK room', async () => {
    harness.readHistory
      .mockResolvedValueOnce({
        ok: true,
        json: async () => ({
          chunk: [
            {
              event_id: '$new',
              sender: '@user:matrix.test',
              origin_server_ts: 2,
              type: 'm.room.message',
              content: { msgtype: 'm.text', body: 'New update' },
            },
          ],
          end: 'older-page',
        }),
      })
      .mockResolvedValueOnce({
        ok: true,
        json: async () => ({
          chunk: [
            {
              event_id: '$old',
              sender: '@user:matrix.test',
              origin_server_ts: 1,
              type: 'm.room.message',
              content: { msgtype: 'm.text', body: 'Earlier update' },
            },
          ],
        }),
      });
    const { result } = renderHook(() => useNativeRoomTimeline(roomId));

    await waitFor(() => expect(result.current.loading).toBe(false));
    expect(result.current.messages.map(message => message.eventId)).toEqual(['$old', '$new']);
    expect(result.current.truncated).toBe(false);
    expect(harness.signedTimeline).toHaveBeenCalledWith(null, false, true, false);
    expect(harness.mark).not.toHaveBeenCalled();
    expect(harness.readHistory.mock.calls.map(([url]) => url.href)).toEqual([
      `https://app.test/_matrix/client/v3/rooms/${encodeURIComponent(matrixRoomId)}/messages?dir=b&limit=100`,
      `https://app.test/_matrix/client/v3/rooms/${encodeURIComponent(matrixRoomId)}/messages?dir=b&limit=100&from=older-page`,
    ]);
  });

  it('leaves no placeholder for a deleted comment', () => {
    harness.signedIn = true;
    harness.signedTimeline.mockReturnValue({
      messages: [
        { eventId: '$gone', body: '', timestamp: 1, sender: '@user:matrix.test', reactions: [], deleted: true },
        { eventId: '$kept', body: 'Kept', timestamp: 2, sender: '@user:matrix.test', reactions: [] },
      ],
      readUpToEventId: null,
      isLoading: false,
    });
    const { result } = renderHook(() => useNativeRoomTimeline(roomId));
    expect(result.current.messages.map(message => message.eventId)).toEqual(['$kept']);
  });

  it('reads only the newest page for the sidebar even when the room has a continuation', async () => {
    harness.readHistory.mockResolvedValueOnce({
      ok: true,
      json: async () => ({
        chunk: [
          {
            event_id: '$latest',
            sender: '@user:matrix.test',
            origin_server_ts: 2,
            type: 'm.room.message',
            content: { msgtype: 'm.text', body: 'Newest update' },
          },
        ],
        end: 'older-page',
      }),
    });
    const { result } = renderHook(() => useNativeRoomTimeline(roomId, true));
    await waitFor(() => expect(result.current.loading).toBe(false));
    expect(result.current.messages.map(message => message.eventId)).toEqual(['$latest']);
    expect(result.current.truncated).toBe(true);
    expect(harness.readHistory).toHaveBeenCalledTimes(1);
  });

  it('advances the read marker once when a signed-in viewer sees the open room', async () => {
    harness.signedIn = true;
    harness.documentActive = false;
    harness.signedTimeline.mockReturnValue({ messages: [], readUpToEventId: '$event', isLoading: false });
    const { rerender } = renderHook(() => useNativeRoomTimeline(roomId));
    expect(harness.signedTimeline).toHaveBeenCalledWith(roomId, false, true, false);
    expect(harness.mark).not.toHaveBeenCalled();

    harness.documentActive = true;
    rerender();
    await waitFor(() => expect(harness.mark).toHaveBeenCalledWith(matrixRoomId, '$event', '$event'));
    rerender();
    expect(harness.mark).toHaveBeenCalledTimes(1);
    expect(harness.readHistory).not.toHaveBeenCalled();
  });
});
