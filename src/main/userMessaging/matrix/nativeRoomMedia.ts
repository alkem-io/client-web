import type { MatrixClient } from 'matrix-js-sdk';
import { Method } from 'matrix-js-sdk/lib/http-api/method';
import { useEffect, useState } from 'react';
import { useMatrixClient } from '@/core/matrix/activeClient';
import { homeserverOf } from './matrixRooms';

const uploadPrefix = '/_matrix/media/v3';

export type UploadedRoomAttachment = {
  externalReference: string;
  displayName: string;
  mimeType: string;
};

export function useNativeRoomMediaLimit(enabled: boolean) {
  const client = useMatrixClient();
  const [limit, setLimit] = useState<{ client: MatrixClient; bytes: number }>();
  useEffect(() => {
    if (!client || !enabled) return;
    let cancelled = false;
    void client
      .getMediaConfig(true)
      .then(config => {
        const bytes = config['m.upload.size'];
        if (!cancelled && bytes && bytes > 0) setLimit({ client, bytes });
      })
      .catch(() => undefined);
    return () => {
      cancelled = true;
    };
  }, [client, enabled]);
  return enabled && limit?.client === client ? limit?.bytes : undefined;
}

export async function uploadNativeRoomMedia(client: MatrixClient, file: File, signal: AbortSignal) {
  const result = await client.http.authedRequest<{ content_uri?: string }>(
    Method.Post,
    '/upload',
    { filename: file.name },
    file,
    { prefix: uploadPrefix, headers: { 'Content-Type': file.type }, abortSignal: signal }
  );
  const base = `mxc://${homeserverOf(client)}/`;
  if (!result.content_uri?.startsWith(base) || !/^[A-Za-z0-9_-]+$/.test(result.content_uri.slice(base.length))) {
    throw new Error('Upload returned no Matrix media reference');
  }
  return result.content_uri;
}

export const nativeRoomMediaPath = (server: string, id: string) =>
  `/media/download/${encodeURIComponent(server)}/${encodeURIComponent(id)}`;

export function downloadNativeRoomMedia(client: MatrixClient, id: string, signal: AbortSignal) {
  return client.http.authedRequest<Blob>(
    Method.Get,
    nativeRoomMediaPath(homeserverOf(client), id),
    undefined,
    undefined,
    { prefix: '/_matrix/client/v1', rawResponseBody: true, abortSignal: signal }
  );
}
