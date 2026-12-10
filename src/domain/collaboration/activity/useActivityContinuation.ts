import { ApolloError } from '@apollo/client';
import { useEffect, useRef, useState } from 'react';
import { useApolloErrorHandler } from '@/core/apollo/hooks/useApolloErrorHandler';

type ActivityPageInfo = { hasNextPage: boolean; endCursor?: string | null };

/** A masked page can still have a cursor. Keep paging tied to that cursor and the open dialog. */
export function useActivityContinuation(
  page: ActivityPageInfo | undefined,
  scope: string,
  open: boolean,
  fetchPage: (cursor: string) => Promise<unknown>
) {
  const report = useApolloErrorHandler();
  const pending = useRef(false);
  const [loadingMore, setLoadingMore] = useState(false);
  const [failed, setFailed] = useState<string>();
  const cursor = page?.hasNextPage ? page.endCursor : undefined;
  const key = JSON.stringify([scope, cursor]);

  useEffect(() => {
    if (!open) setFailed(undefined);
  }, [open]);

  const hasMore = open && Boolean(cursor) && failed !== key;
  const loadMore = async () => {
    // A failed cursor drops `hasMore`, which stops scroll-driven loading; an explicit call may still retry it.
    if (!open || !cursor || pending.current) return;
    pending.current = true;
    setLoadingMore(true);
    try {
      await fetchPage(cursor);
    } catch (error) {
      setFailed(key);
      report(
        error instanceof ApolloError
          ? error
          : new ApolloError({ networkError: error instanceof Error ? error : new Error(String(error)) })
      );
    } finally {
      pending.current = false;
      setLoadingMore(false);
    }
  };

  return { hasMore, loadingMore, loadMore };
}
