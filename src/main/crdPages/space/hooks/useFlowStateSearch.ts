import { useEffect, useLayoutEffect, useRef, useState } from 'react';
import { useInView } from 'react-intersection-observer';
import { useFlowStateSearchQuery } from '@/core/apollo/generated-v2/apollo-hooks';
import type { FlowStateSearchQuery } from '@/core/apollo/generated-v2/graphql-schema';
import type { FlowStateSearchStatus } from '@/crd/components/search/FlowStateSearchResults';
import { isSearchRefused } from '@/main/crdPages/search/isSearchRefused';

/** Page size of the scoped search, per bucket. */
const PAGE_SIZE = 10;
/** The content buckets a stage restricts: callouts, their framings, and their responses. */
const CATEGORIES = ['COLLABORATION_TOOLS', 'FRAMINGS', 'CONTRIBUTIONS'];

type Buckets = FlowStateSearchQuery['search'];

export type UseFlowStateSearchParams = {
  /** The viewed flow state (stage); nothing is asked without one. */
  flowStateId: string | undefined;
  /** The terms to search: `[]` or the one term the widget builds. */
  terms: string[];
  skip?: boolean;
};

export type UseFlowStateSearchResult = {
  status: FlowStateSearchStatus;
  /** The callouts the hits belong to, once each, in rank order. */
  calloutIds: string[];
  /** True while a next page is appended; the loaded callouts stay visible. */
  appending: boolean;
  /** True while a bucket has a cursor, i.e. more pages exist. */
  hasMore: boolean;
  /** Attach to the end-of-list marker: the next page loads when it comes into view. */
  sentinelRef: (node?: Element | null) => void;
  /** Asks the first page again after it failed. */
  retry: () => void;
};

/**
 * Folds the hits to the callouts they belong to: a callout hit is the callout itself, a framing or a response names it
 * as its parentPost (a hit without one is skipped). Buckets are read in answer order, page after page, and a callout
 * keeps its first place.
 */
export function foldToCalloutIds(buckets: Buckets): string[] {
  const ids = new Set<string>();
  for (const bucket of buckets) {
    for (const hit of bucket.hits) {
      const id = bucket.category === 'COLLABORATION_TOOLS' ? hit.node?.id : hit.parentPost?.id;
      if (id) ids.add(id);
    }
  }
  return [...ids];
}

/** The cursor of every bucket that still has one: the last answer of each category decides. */
function nextCursors(buckets: Buckets): Record<string, string> {
  const cursors: Record<string, string | null | undefined> = {};
  for (const bucket of buckets) cursors[bucket.category] = bucket.cursor;
  return Object.fromEntries(
    Object.entries(cursors).filter((entry): entry is [string, string] => typeof entry[1] === 'string' && !!entry[1])
  );
}

const searchInput = (stage: string | undefined, terms: string[], cursors?: Record<string, string>) => ({
  input: {
    terms,
    stage,
    categories: cursors ? Object.keys(cursors) : CATEGORIES,
    size: PAGE_SIZE,
    cursors,
  },
});

/**
 * The search of one flow state, folded to callouts on the client. Pages continue the buckets that still have a
 * cursor; a page asked for an earlier term set is dropped, and a page that failed is not asked again until the terms
 * or the flow state change.
 */
export function useFlowStateSearch({ flowStateId, terms, skip }: UseFlowStateSearchParams): UseFlowStateSearchResult {
  const shouldSkip = skip || !flowStateId || terms.length === 0;
  const requestKey = JSON.stringify([flowStateId ?? null, terms]);
  const currentRequestKey = useRef(requestKey);
  useLayoutEffect(() => {
    currentRequestKey.current = requestKey;
  }, [requestKey]);
  // The page last asked, per term set: never asked twice, so a failed page is not retried in a loop.
  const lastRequestedPage = useRef<string | undefined>(undefined);
  const [appending, setAppending] = useState(false);

  const { data, loading, error, fetchMore, refetch } = useFlowStateSearchQuery({
    variables: searchInput(flowStateId, terms),
    fetchPolicy: 'no-cache',
    notifyOnNetworkStatusChange: true,
    skip: shouldSkip,
  });

  useEffect(() => {
    setAppending(false);
  }, [requestKey]);

  const buckets = data?.search ?? [];
  const calloutIds = foldToCalloutIds(buckets);
  const hasMore = Object.keys(nextCursors(buckets)).length > 0;
  const { ref: sentinelRef, inView } = useInView({ rootMargin: '200px', delay: 100 });

  useEffect(() => {
    if (shouldSkip || !inView || appending || !data) return;
    const cursors = nextCursors(data.search);
    const page = JSON.stringify([requestKey, cursors]);
    if (Object.keys(cursors).length === 0 || lastRequestedPage.current === page) return;
    lastRequestedPage.current = page;
    const requestedFor = requestKey;
    setAppending(true);
    fetchMore({
      variables: searchInput(flowStateId, terms, cursors),
      updateQuery: (previous, { fetchMoreResult }) =>
        requestedFor === currentRequestKey.current
          ? { search: [...previous.search, ...fetchMoreResult.search] }
          : previous,
    })
      .catch(() => {
        // The loaded callouts stay; the failed page is not asked again for this term set.
      })
      .finally(() => {
        if (requestedFor === currentRequestKey.current) setAppending(false);
      });
  }, [shouldSkip, inView, appending, data, requestKey, flowStateId, terms, fetchMore]);

  let status: FlowStateSearchStatus = 'results';
  if (error && isSearchRefused(error)) {
    status = 'notAvailable';
  } else if (error && calloutIds.length === 0) {
    status = 'error';
  } else if (loading && calloutIds.length === 0) {
    status = 'loading';
  } else if (calloutIds.length === 0) {
    status = 'empty';
  }

  return {
    status,
    calloutIds,
    appending,
    hasMore,
    sentinelRef,
    retry: () => {
      void refetch();
    },
  };
}
