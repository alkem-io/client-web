import type { MatrixClient } from 'matrix-js-sdk';
import { Method } from 'matrix-js-sdk/lib/http-api/method';
import { useEffect, useState } from 'react';
import { useMatrixClient } from '@/core/matrix/activeClient';
import type { MessageAttachment } from '@/crd/components/comment/types';
import { homeserverOf } from './matrixRooms';

const uploadPrefix = '/_matrix/media/v3';

export type UploadedRoomAttachment = {
  externalReference: string;
  displayName: string;
  mimeType: string;
  /** Set for a recorded voice message. */
  voice?: MessageAttachment['voice'];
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

export const nativeRoomScreenThumbnail = { width: '2560', height: '1440', method: 'scale' };

export const nativeRoomMediaPath = (server: string, id: string, rendition?: 'screen') =>
  `/media/${rendition ? 'thumbnail' : 'download'}/${encodeURIComponent(server)}/${encodeURIComponent(id)}`;

export function downloadNativeRoomMedia(client: MatrixClient, id: string, signal: AbortSignal, rendition?: 'screen') {
  return client.http.authedRequest<Blob>(
    Method.Get,
    nativeRoomMediaPath(homeserverOf(client), id, rendition),
    rendition ? nativeRoomScreenThumbnail : undefined,
    undefined,
    { prefix: '/_matrix/client/v1', rawResponseBody: true, abortSignal: signal }
  );
}

/** Avatar images as object URLs: Core serves media only to the authenticated v1 request, which an img cannot send. */
export function useNativeAvatarUrls(client: MatrixClient | null, mxcs: string[]) {
  const [urls, setUrls] = useState<Map<string, string>>(new Map());
  const key = [...new Set(mxcs)].sort().join(' ');
  useEffect(() => {
    if (!client || !key) return;
    const base = `mxc://${homeserverOf(client)}/`;
    const controller = new AbortController();
    const created: string[] = [];
    void Promise.allSettled(
      key
        .split(' ')
        .filter(mxc => mxc.startsWith(base))
        .map(async mxc => {
          const url = URL.createObjectURL(
            await downloadNativeRoomMedia(client, mxc.slice(base.length), controller.signal)
          );
          created.push(url);
          return [mxc, url] as const;
        })
    ).then(results => {
      if (!controller.signal.aborted)
        setUrls(new Map(results.flatMap(result => (result.status === 'fulfilled' ? [result.value] : []))));
    });
    return () => {
      controller.abort();
      for (const url of created) URL.revokeObjectURL(url);
    };
  }, [client, key]);
  return urls;
}
