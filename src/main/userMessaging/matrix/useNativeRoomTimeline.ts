import { useEffect, useRef, useState } from 'react';
import { useNativeConfigurationQuery } from '@/core/apollo/generated-v2/apollo-hooks';
import { useNativeFoundation } from '@/core/foundation/NativeFoundationProvider';
import { useMatrixClient } from '@/core/matrix/activeClient';
import { matrixSessionFetch, sessionEndpoint, withTabInstance } from '@/core/matrix/nativeMatrixSessionFetch';
import { useIsDocumentActive } from '../useIsDocumentActive';
import { type ParsedMessage, projectMessages } from './matrixEvents';
import {
  historyPage,
  type MatrixHistoryResponse,
  nativeMatrixId,
  nativeMatrixIdForServer,
  readRoomHistory,
} from './matrixRooms';
import { downloadNativeRoomMedia, nativeRoomMediaPath, nativeRoomScreenThumbnail } from './nativeRoomMedia';
import { useConversationTimeline } from './useConversationTimeline';

type PublicHistory = { roomId: string; messages: ParsedMessage[]; truncated?: boolean; error?: Error };

function usePublicRoomHistory(
  roomId: string | undefined,
  base: string | undefined,
  server: string | undefined,
  newestOnly: boolean
) {
  const [history, setHistory] = useState<PublicHistory>();
  useEffect(() => {
    if (!roomId || !base || !server) return;
    const matrixRoomId = nativeMatrixIdForServer(roomId, '!', server);
    if (!matrixRoomId) return;
    const lifetime = new AbortController();
    const { signal } = lifetime;
    void withTabInstance(signal, async instance => {
      const request = matrixSessionFetch(base, instance, signal);
      const endpoint = `${sessionEndpoint(base)}/_matrix/client/v3/rooms/${encodeURIComponent(matrixRoomId)}/messages`;
      const { events, truncated } = await readRoomHistory(
        async (from, limit) => {
          const url = new URL(endpoint);
          url.search = new URLSearchParams({ dir: 'b', limit: String(limit), ...(from ? { from } : {}) }).toString();
          const response = await request(url);
          if (!response.ok) throw new Error(`Matrix room history failed with HTTP ${response.status}`);
          return historyPage((await response.json()) as MatrixHistoryResponse);
        },
        () => signal.aborted,
        newestOnly
      );
      if (!signal.aborted) setHistory({ roomId, messages: projectMessages(events, server), truncated });
    }).catch((error: unknown) => {
      if (!signal.aborted) {
        setHistory({
          roomId,
          messages: [],
          error: error instanceof Error ? error : new Error('Matrix history request failed'),
        });
      }
    });
    return () => lifetime.abort();
  }, [base, roomId, server, newestOnly]);

  const current = roomId && history?.roomId === roomId ? history : undefined;
  return {
    messages: current?.messages ?? [],
    truncated: current?.truncated,
    isLoading: Boolean(roomId && base && server && !current),
    error: current?.error,
  };
}

/** A mounted content room joins the tab's existing sync. Guests read its public Matrix history without a device. */
export function useNativeRoomTimeline(roomId: string | undefined, newestOnly = false) {
  const { data, loading } = useNativeFoundation();
  const isAuthenticated = data?.viewer.session.authenticated;
  const signed = useConversationTimeline(isAuthenticated ? (roomId ?? null) : null, false, true, newestOnly);
  const publicRoom = isAuthenticated === false ? roomId : undefined;
  const config = useNativeConfigurationQuery({ skip: !publicRoom });
  const matrix = config.data?.config.matrix;
  const publicHistory = usePublicRoomHistory(publicRoom, matrix?.sessionBaseUrl, matrix?.serverName, newestOnly);
  const timeline = isAuthenticated ? signed : publicHistory;
  const client = useMatrixClient();
  const matrixRoomId = client && roomId ? nativeMatrixId(roomId, '!', client) : undefined;
  const active = useIsDocumentActive();
  const marker = useRef<string | null>(null);
  const newest = signed.readUpToEventId;

  useEffect(() => {
    if (!active) marker.current = null;
    if (!active || !client || !matrixRoomId || !newest) return;
    const key = `${matrixRoomId}:${newest}`;
    if (marker.current === key) return;
    marker.current = key;
    void client.setRoomReadMarkersHttpRequest(matrixRoomId, newest, newest).catch(() => {
      if (marker.current === key) marker.current = null;
    });
  }, [active, client, matrixRoomId, newest]);

  const loadMedia = async (id: string, signal: AbortSignal, rendition?: 'screen'): Promise<Blob> => {
    const prefix = '/_matrix/client/v1';
    if (client && isAuthenticated) {
      return downloadNativeRoomMedia(client, id, signal, rendition);
    }
    const base = matrix?.sessionBaseUrl;
    const server = matrix?.serverName;
    if (!base || !server) throw new Error('Matrix media is unavailable');
    let blob: Blob | undefined;
    await withTabInstance(signal, async instance => {
      const request = matrixSessionFetch(base, instance, signal);
      const query = rendition ? `?${new URLSearchParams(nativeRoomScreenThumbnail)}` : '';
      const response = await request(
        `${sessionEndpoint(base)}${prefix}${nativeRoomMediaPath(server, id, rendition)}${query}`
      );
      if (!response.ok) throw new Error(`Matrix media failed with HTTP ${response.status}`);
      blob = await response.blob();
    });
    if (!blob) throw new Error('Matrix media response has no body');
    return blob;
  };

  const pending = Boolean(roomId && (loading || timeline.isLoading || (publicRoom && config.loading)));
  const error = timeline.error ?? (publicRoom ? config.error : undefined);
  const missingConnection = isAuthenticated
    ? !matrixRoomId
    : !publicRoom || !matrix?.sessionBaseUrl || !matrix?.serverName;
  return {
    messages: timeline.messages,
    /** The loaded history does not reach the start of the room, so `messages` is not all of them. */
    truncated: Boolean(timeline.truncated),
    loading: pending,
    unavailable: Boolean(roomId && !pending && (error || missingConnection)),
    error,
    acceptSentEvent: signed.acceptSentEvent,
    loadMedia,
  };
}
