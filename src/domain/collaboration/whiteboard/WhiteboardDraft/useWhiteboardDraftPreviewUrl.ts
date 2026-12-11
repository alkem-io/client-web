import { useEffect, useRef, useState } from 'react';
import { useWhiteboardDraftDocumentQuery } from '@/core/apollo/generated-v2/apollo-hooks';
import type { WhiteboardDraftDocumentQuery } from '@/core/apollo/generated-v2/graphql-schema';

const previewUrlOf = (data: WhiteboardDraftDocumentQuery | undefined): string | undefined =>
  (data?.node && 'preview' in data.node && data.node.preview?.url) || undefined;

/** How often, and for how long, the draft is re-read after its editor closes. */
export const DRAFT_PREVIEW_POLL_MS = 1000;
export const DRAFT_PREVIEW_POLL_ATTEMPTS = 10;
const NO_PICTURE = 'none';

/**
 * The draft's preview picture (Document.preview), read with the editor's draft read.
 *
 * The collaboration service renders the picture a few seconds after the editor closes, and replaces it at the same
 * address on later edits. So each close (`editorClosures` counts them) re-reads the draft until the picture's content
 * changes, and hands that picture over as an object URL: an `<img>` would not reload an unchanged address.
 */
export const useWhiteboardDraftPreviewUrl = (whiteboardID: string, editorClosures = 0): string | undefined => {
  const { data, refetch } = useWhiteboardDraftDocumentQuery({ variables: { id: whiteboardID } });
  const [renderedUrl, setRenderedUrl] = useState<string>();
  const objectUrl = useRef<string | undefined>(undefined);
  /** Version (ETag) of the picture as it was before the pending render; NO_PICTURE when the draft had none. */
  const knownVersion = useRef<string | undefined>(undefined);

  useEffect(() => {
    if (!editorClosures) return;
    let cancelled = false;
    let timer: ReturnType<typeof setTimeout> | undefined;
    let latest: { version: string; picture: Blob } | undefined;
    const show = (next: { version: string; picture: Blob }) => {
      knownVersion.current = next.version;
      if (objectUrl.current) URL.revokeObjectURL(objectUrl.current);
      objectUrl.current = URL.createObjectURL(next.picture);
      setRenderedUrl(objectUrl.current);
    };
    const read = async (attemptsLeft: number) => {
      let answered = false;
      try {
        const url = previewUrlOf((await refetch()).data);
        const response = url ? await fetch(url, { cache: 'no-cache', credentials: 'include' }) : undefined;
        if (response?.ok) latest = { version: response.headers.get('etag') ?? '', picture: await response.blob() };
        answered = !url || !!response?.ok;
      } catch {
        // A failed read is retried below; the stored address stays as the fallback.
      }
      if (cancelled) return;
      if (answered && knownVersion.current === undefined) knownVersion.current = latest?.version ?? NO_PICTURE;
      else if (latest && knownVersion.current !== undefined && latest.version !== knownVersion.current)
        return show(latest);
      if (attemptsLeft > 0) timer = setTimeout(() => void read(attemptsLeft - 1), DRAFT_PREVIEW_POLL_MS);
      // No change seen in time: the render may have finished before the first read.
      else if (latest) show(latest);
    };
    void read(DRAFT_PREVIEW_POLL_ATTEMPTS);
    return () => {
      cancelled = true;
      clearTimeout(timer);
    };
  }, [editorClosures, refetch]);

  useEffect(
    () => () => {
      if (objectUrl.current) URL.revokeObjectURL(objectUrl.current);
    },
    []
  );

  return renderedUrl ?? previewUrlOf(data);
};
