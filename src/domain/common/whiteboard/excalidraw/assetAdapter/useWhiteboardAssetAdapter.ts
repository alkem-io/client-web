import type { FileId } from '@excalidraw-yjs/excalidraw/element/types';
import type { AssetAdapter, BinaryFileData } from '@excalidraw-yjs/excalidraw/types';
import { useEffect, useRef, useState } from 'react';
import { validate as isFileId } from 'uuid';
import { blobToDataURL, dataUrlToFile } from '../fileStore/fileConverters';

/**
 * Upload host timeout. A `store` whose upload has not settled within this window
 * is aborted and rejected, so a hung transport can never stall the flush-gated
 * save/close path (an unsettled `store` would block it indefinitely). 60s covers
 * a large image on a slow connection without leaving the editor blocked forever.
 */
export const UPLOAD_TIMEOUT_MS = 60_000;
/** Stable message a timed-out upload rejects with (also surfaced as `uploadError`). */
export const UPLOAD_TIMEOUT_MESSAGE = 'Image upload timed out';

type UseWhiteboardAssetAdapterParams = {
  /** Uploads an image of the board and answers its file id (the board's inline upload, useNativeMarkdownUpload). */
  upload: (file: File, signal: AbortSignal) => Promise<string>;
};

/**
 * A single asset-operation failure, as an EVENT: a fresh object is emitted per failure, so
 * a host effect keyed on it re-fires on EVERY failure — even two identical messages in a row.
 * Plain string state would bail out (React `Object.is`) on a repeat identical message and the
 * host would silently drop the second (and later) notification. Hosts translate their own
 * user-facing copy; `message` is a diagnostic carried alongside the event.
 */
export type AssetOperationError = { message: string };

export type WhiteboardAssetAdapter = {
  /** Stable adapter handed straight to `<Excalidraw assetAdapter>` (identity never changes). */
  assetAdapter: AssetAdapter;
  /** The most recent upload (store) failure — a fresh object per failure, or `undefined`. */
  uploadError: AssetOperationError | undefined;
  /** The most recent resolve failure — a fresh object per failure, or `undefined`. */
  resolveError: AssetOperationError | undefined;
};

/**
 * The single asset boundary for whiteboard images. The editor's shared Yjs doc
 * holds only `fileId -> opaque locator` (never bytes, never a URL); this hook
 * moves the bytes:
 *   - `store` uploads bytes for this board and returns its file UUID as the locator.
 *   - `resolve` fetches those bytes from File (`/api/files/<id>`, the URL the server gives every File).
 *
 * A failed `store` throws so the editor's publish flow can never treat an
 * unpersisted image as saved; a failed `resolve` throws so a missing image is
 * surfaced rather than silently rendered blank.
 *
 * The returned `assetAdapter` has a **stable identity** across renders — a fresh
 * object would retrigger the editor's asset effects. This repo forbids manual
 * `useMemo`/`useCallback` (React Compiler), so a ref-held adapter reads its latest
 * dependencies from `depsRef` instead of being rebuilt.
 */
export function useWhiteboardAssetAdapter({ upload }: UseWhiteboardAssetAdapterParams): WhiteboardAssetAdapter {
  const [uploadError, setUploadError] = useState<AssetOperationError | undefined>(undefined);
  const [resolveError, setResolveError] = useState<AssetOperationError | undefined>(undefined);

  // Latest committed dependencies, read by the stable operations below.
  const depsRef = useRef({ upload });
  useEffect(() => {
    depsRef.current = { upload };
  }, [upload]);

  const adapterRef = useRef<AssetAdapter | null>(null);
  if (!adapterRef.current) {
    adapterRef.current = {
      store: async (file: BinaryFileData): Promise<string> => {
        const deps = depsRef.current;
        // Bound the upload so a hung transport can never leave `store` pending
        // forever — an unsettled `store` would stall the flush-gated save/close
        // indefinitely. Two independent mechanisms cover it: an AbortController
        // cancels the browser fetch, and a timer race rejects even if a transport
        // ignores the signal. Whichever settles first wins; a late upload
        // resolution after the deadline is dropped by the race, so a timed-out
        // store can never turn into a success or publish a locator.
        const controller = new AbortController();
        let timer: ReturnType<typeof setTimeout> | undefined;
        const clearUploadTimer = () => {
          if (timer !== undefined) {
            clearTimeout(timer);
            timer = undefined;
          }
        };
        try {
          const image = await dataUrlToFile(file.dataURL, file.id, file.mimeType);
          const deadline = new Promise<never>((_, reject) => {
            timer = setTimeout(() => {
              controller.abort();
              reject(new Error(UPLOAD_TIMEOUT_MESSAGE));
            }, UPLOAD_TIMEOUT_MS);
          });
          const documentId = await Promise.race([deps.upload(image, controller.signal), deadline]);
          if (!documentId) {
            throw new Error('Upload returned no document id');
          }
          setUploadError(undefined);
          return documentId;
        } catch (e) {
          controller.abort();
          setUploadError({ message: e instanceof Error ? e.message : 'Image upload failed' });
          throw e;
        } finally {
          clearUploadTimer();
        }
      },
      resolve: async (fileId: FileId, locator: string): Promise<BinaryFileData> => {
        try {
          if (!isFileId(locator)) throw new Error('Invalid whiteboard image file id');
          // A stored image is a File: its bytes and type are served at the File's URL (server resolver/files.go).
          const response = await fetch(`/api/files/${locator}`, { credentials: 'include' });
          if (!response.ok) throw new Error(`Failed to fetch whiteboard image ${locator}`);
          const blob = await response.blob();
          const dataURL = await blobToDataURL(blob);
          setResolveError(undefined);
          return { id: fileId, dataURL, mimeType: blob.type as BinaryFileData['mimeType'], created: Date.now() };
        } catch (e) {
          setResolveError({ message: e instanceof Error ? e.message : 'Image load failed' });
          throw e;
        }
      },
    };
  }

  return { assetAdapter: adapterRef.current, uploadError, resolveError };
}
