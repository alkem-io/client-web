import { useEffect, useState, useSyncExternalStore } from 'react';

/**
 * The Markdown a memo editor left on close, per memo id, with the preview file content its cards showed at that moment
 * (`baseline`; null when they had none). The collab service replaces a memo's preview content at its stable file id
 * (S28-COLLAB1-MONOREPO), so the edit bridges the page until a card's read of the preview file returns other content.
 */
type EditedMemo = { markdown: string; baseline: string | null };
let editedMemoMarkdown: ReadonlyMap<string, EditedMemo> = new Map();
const servedMarkdown = new Map<string, string>();
const listeners = new Set<() => void>();
const subscribe = (listener: () => void) => {
  listeners.add(listener);
  return () => listeners.delete(listener);
};

export const rememberEditedMemoMarkdown = (memoId: string, markdown: string) => {
  const baseline = servedMarkdown.get(memoId) ?? null;
  editedMemoMarkdown = new Map(editedMemoMarkdown).set(memoId, { markdown, baseline });
  for (const listener of listeners) listener();
};

export function fetchMemoPreviewMarkdown(previewUrl: string, signal?: AbortSignal): Promise<string | undefined> {
  return fetch(previewUrl, { credentials: 'include', signal })
    .then(response => (response.ok ? response.text() : undefined))
    .catch(() => undefined);
}

/**
 * A memo card's preview Markdown: the just-edited text while the preview file still holds what the card showed before
 * the edit, otherwise the memo's preview file (the collab-written .md behind `preview.url`, read with the session on
 * every mount; the file route revalidates by content ETag), otherwise `fallback`. A missing or failed preview leaves the
 * card's empty state; the failed request is the only trace.
 */
export function useMemoPreviewMarkdown(
  memoId: string | undefined,
  previewUrl: string | undefined,
  fallback?: string
): string | undefined {
  const edited = useSyncExternalStore(subscribe, () => editedMemoMarkdown);
  const [fetched, setFetched] = useState<{ url: string; markdown: string }>();
  useEffect(() => {
    if (!previewUrl) return;
    const controller = new AbortController();
    void fetchMemoPreviewMarkdown(previewUrl, controller.signal).then(markdown => {
      if (markdown === undefined) return;
      if (memoId) servedMarkdown.set(memoId, markdown);
      setFetched({ url: previewUrl, markdown });
    });
    return () => controller.abort();
  }, [memoId, previewUrl]);
  const served = fetched?.url === previewUrl ? fetched?.markdown : undefined;
  const entry = memoId ? edited.get(memoId) : undefined;
  const bridge = entry && (served === undefined || served === entry.baseline) ? entry.markdown : undefined;
  return bridge ?? served ?? fallback;
}
