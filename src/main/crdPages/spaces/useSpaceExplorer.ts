import { ApolloError } from '@apollo/client';
import { useLayoutEffect, useRef, useState } from 'react';
import {
  useExplorerMemberSpacesQuery,
  useExplorerRootSpacesQuery,
  useExplorerSpaceTreeQuery,
  useNativeConfigurationQuery,
  useNativeSpaceExplorerSearchQuery,
} from '@/core/apollo/generated-v2/apollo-hooks';
import {
  MembershipStatus,
  type NativeSpaceCardFragment,
  SearchResultType,
} from '@/core/apollo/generated-v2/graphql-schema';
import { isNotServedYet, useNotServed, useWasNotServed } from '@/core/apollo/v2/readAvailability';
import { useNativeFoundation } from '@/core/foundation/NativeFoundationProvider';
import type { SpaceCardData } from '@/crd/components/space/SpaceCard';
import type { SpacesFilterValue, SpaceTypeFilter } from '@/crd/components/space/SpaceExplorer';
import { isSearchRefused } from '@/main/crdPages/search/isSearchRefused';
import { nativeSpaceCard } from '@/main/crdPages/space/dataMappers/subspaceCardDataMapper';

/** Legacy's page size when subspaces are shown, for the member view and for search (S:src/main/crdPages/spaces/
 *  useSpaceExplorer.ts:24,66,88,103 at 71f8ddcf7; user 2026-12-03 "all paging goes to original limits legacy had"). */
export const ITEMS_LIMIT = 10;
/** Spaces only requests whole rows: the multiple of the grid's columns closest to 24 cards (legacy 16f797efe
 *  useSpaceExplorer.ts:24,75,194; S03-LEGACY-PAGE-SIZES; user 2026-12-03 "depends on windows size and how many fits single row"). */
const BATCH_SIZE = 24;
/** Assumed until the grid reports how many cards fit per row. */
const DEFAULT_COLUMNS = 4;

// Upstream's search (#10515/#10547): spaces and subspaces matching the terms, with the server's total. The search
// filters by Type on the server, so its total counts the shown Type only (upstream useSpaceExplorer); Privacy and
// membership still filter on the client.
const searchTypesFor = (typeFilter: SpaceTypeFilter) =>
  typeFilter === 'spaces'
    ? [SearchResultType.Space]
    : typeFilter === 'subspaces'
      ? [SearchResultType.Subspace]
      : undefined;

const searchVariables = (terms: string[], types: SearchResultType[] | undefined, cursor?: string) => ({
  input: {
    terms,
    categories: ['SPACES'],
    types,
    size: ITEMS_LIMIT,
    cursors: cursor ? { SPACES: cursor } : undefined,
  },
});

// The legacy explorer card (71f8ddcf spaceCardDataMapper.ts): banner, tags, privacy, leads for signed-in viewers; a root
// shows no avatar, a subspace its avatar and its root as parent; no lock or member mark.
const explorerCard = (
  space: NativeSpaceCardFragment & { depth: number },
  authenticated: boolean,
  parent?: SpaceCardData
): SpaceCardData => {
  const card = nativeSpaceCard(space);
  const isRoot = space.depth === 0;
  return {
    ...card,
    avatarUrl: isRoot ? undefined : card.avatarUrl,
    hideAvatar: isRoot,
    depth: space.depth,
    visibility: parent ? undefined : card.visibility,
    leads: authenticated ? card.leads : [],
    parent,
  };
};

// All and Public share the depth-first platform tree. My Spaces uses the server's member order.
// Spaces only pages by whole rows, the other views by legacy's ITEMS_LIMIT; every view continues on scroll.
const useSpaceExplorer = () => {
  const [membershipFilter, setMembershipFilter] = useState<SpacesFilterValue>('all');
  const [searchTerms, updateSearchTerms] = useState<string[]>([]);
  const setSearchTerms = (terms: string[]) => updateSearchTerms(terms.slice(0, 5));
  // The Type the explorer shows (SpaceExplorer owns the choice and reports it); the search asks the server for it.
  const [typeFilter, setTypeFilter] = useState<SpaceTypeFilter>('spaces');
  const [columns, setColumns] = useState(DEFAULT_COLUMNS);
  const batchSize = Math.max(1, Math.round(BATCH_SIZE / columns)) * columns;
  const shouldSearch = searchTerms.length > 0;
  const { data: foundation } = useNativeFoundation();
  const authenticated = !!foundation?.viewer.session.authenticated;
  const platform = useNativeConfigurationQuery().data?.config.platformId;
  const memberView = authenticated && membershipFilter === 'member';
  const rootsView = !memberView && typeFilter === 'spaces';
  const read = memberView ? 'explorer membership' : 'explorer';
  const subject = memberView ? foundation?.viewer.id : platform;
  const alreadyRefused = useWasNotServed(read, subject);
  const [continuationRefusal, setContinuationRefusal] = useState<{ key: string; error: ApolloError }>();
  const treeQuery = useExplorerSpaceTreeQuery({
    variables: { platform: platform ?? '' },
    skip: memberView || rootsView || !platform || alreadyRefused,
  });
  const rootsQuery = useExplorerRootSpacesQuery({
    variables: { first: batchSize },
    skip: !rootsView || alreadyRefused,
  });
  const memberQuery = useExplorerMemberSpacesQuery({ skip: !memberView || alreadyRefused });
  const { loading, error } = memberView ? memberQuery : rootsView ? rootsQuery : treeQuery;
  const notServed = useNotServed(read, subject, error);
  const result = memberView ? memberQuery.data?.spaces : rootsView ? rootsQuery.data?.spaces : treeQuery.data?.subtree;
  const after = result?.pageInfo.hasNextPage ? result.pageInfo.endCursor : undefined;
  const continuationKey = after && subject ? `${read}/${subject}/${after}` : undefined;
  const continuationUnavailable = useNotServed(
    'explorer continuation',
    continuationKey,
    continuationRefusal?.key === continuationKey ? continuationRefusal?.error : undefined
  );
  const parents = new Map<string, SpaceCardData>();
  const spaces = (result?.edges ?? []).flatMap(({ node }) => {
    if (!('depth' in node)) return [];
    const parent = node.parent ? parents.get(node.parent.id) : undefined;
    // The server returns only active roots for Spaces only; subtree has no active-roots argument, so All drops the rest.
    if (!memberView && !rootsView && (node.depth === 0 ? node.status !== 'ACTIVE' : node.depth !== 1 || !parent))
      return [];
    const card = explorerCard(node, authenticated, parent);
    if (memberView || node.depth === 0) parents.set(node.id, card);
    return [card];
  });

  // A page requested for earlier terms or Type can arrive after a new search started; it is not merged into the new one.
  const searchTypes = searchTypesFor(typeFilter);
  const searchKey = JSON.stringify([searchTerms, searchTypes]);
  const currentSearchKey = useRef(searchKey);
  useLayoutEffect(() => {
    currentSearchKey.current = searchKey;
  }, [searchKey]);
  const searchQuery = useNativeSpaceExplorerSearchQuery({
    variables: searchVariables(searchTerms, searchTypes),
    fetchPolicy: 'no-cache',
    skip: !shouldSearch,
  });
  // Search off or its index unreachable answers UNAVAILABLE on the search field: the not-available notice, not a failure.
  const searchNotServed = isSearchRefused(searchQuery.error);
  const searchResults = searchQuery.data?.search.find(bucket => bucket.category === 'SPACES');
  const searchCursor = searchResults?.cursor;
  const searchSpaces = (searchResults?.hits ?? []).flatMap(({ node, matched }) => {
    if (!node || !('depth' in node) || !node.url) return [];
    if (membershipFilter === 'member' && node.membership?.status !== MembershipStatus.Member) return [];
    return [{ ...explorerCard(node, authenticated), matchedTerms: matched.length > 0 }];
  });

  // Upstream keeps browsing and searching apart (16f797efe useSpaceExplorer.ts:88-98,191-205): a failed browse read does
  // not tear down a running search, nor a failed search the browse list.
  if (shouldSearch) {
    if (searchQuery.error && !searchNotServed) throw searchQuery.error;
    return {
      spaces: searchSpaces,
      loading: false,
      authenticated,
      membershipFilter,
      setMembershipFilter,
      searchTerms,
      setSearchTerms,
      loadingSearchResults: searchQuery.loading,
      searchTotal: membershipFilter === 'all' ? (searchResults?.total ?? undefined) : undefined,
      searchTotalType: typeFilter,
      setTypeFilter,
      setColumns,
      notServed: searchNotServed,
      hasMore: !!searchCursor && !searchNotServed,
      fetchMore: async () => {
        if (!searchCursor) return;
        const requestedFor = searchKey;
        await searchQuery.fetchMore({
          variables: searchVariables(searchTerms, searchTypes, searchCursor),
          updateQuery: (prev, { fetchMoreResult }) => {
            const previous = prev.search.find(bucket => bucket.category === 'SPACES');
            const next = fetchMoreResult.search.find(bucket => bucket.category === 'SPACES');
            if (!previous || !next || requestedFor !== currentSearchKey.current) return prev;
            return { search: [{ ...next, hits: [...previous.hits, ...next.hits] }] };
          },
        });
      },
    };
  }

  if (error && !notServed) throw error;
  return {
    spaces,
    loading: loading || (!memberView && !platform),
    authenticated,
    membershipFilter,
    setMembershipFilter,
    searchTerms,
    setSearchTerms,
    loadingSearchResults: false,
    searchTotal: undefined,
    searchTotalType: typeFilter,
    setTypeFilter,
    setColumns,
    notServed: notServed || continuationUnavailable,
    hasMore: result?.pageInfo.hasNextPage && !notServed && !continuationUnavailable,
    fetchMore: async () => {
      if (!after || !continuationKey || notServed || continuationUnavailable) return;
      try {
        if (memberView) {
          await memberQuery.fetchMore({ variables: { after } });
          return;
        }
        if (rootsView) {
          await rootsQuery.fetchMore({ variables: { after, first: batchSize } });
          return;
        }
        await treeQuery.fetchMore({
          variables: { after },
          updateQuery: (previous, { fetchMoreResult: next }) => ({
            subtree: next.subtree && {
              ...next.subtree,
              edges: [...(previous.subtree?.edges ?? []), ...next.subtree.edges],
            },
          }),
        });
      } catch (cause) {
        if (!(cause instanceof ApolloError) || !isNotServedYet(cause)) throw cause;
        setContinuationRefusal({ key: continuationKey, error: cause });
      }
    },
  };
};

export default useSpaceExplorer;
