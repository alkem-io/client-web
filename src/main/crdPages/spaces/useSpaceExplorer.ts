import { ApolloError } from '@apollo/client';
import { useLayoutEffect, useRef, useState } from 'react';
import { useSpaceExplorerSearchQuery } from '@/core/apollo/generated/apollo-hooks';
import {
  CommunityMembershipStatus,
  SearchCategory,
  SearchResultType,
  type SpaceExplorerSearchSpaceFragment,
  SpaceLevel,
} from '@/core/apollo/generated/graphql-schema';
import {
  useExplorerMemberSpacesQuery,
  useExplorerSpaceTreeQuery,
  useNativeConfigurationQuery,
} from '@/core/apollo/generated-v2/apollo-hooks';
import type { NativeSpaceCardFragment } from '@/core/apollo/generated-v2/graphql-schema';
import { isNotServedYet, useNotServed, useWasNotServed } from '@/core/apollo/v2/readAvailability';
import { useNativeFoundation } from '@/core/foundation/NativeFoundationProvider';
import type { SpaceCardData } from '@/crd/components/space/SpaceCard';
import type { SpacesFilterValue, SpaceTypeFilter } from '@/crd/components/space/SpaceExplorer';
import { nativeSpaceCard } from '@/main/crdPages/space/dataMappers/subspaceCardDataMapper';
import type { TypedSearchResult } from '@/main/search/searchTypes';
import { mapSpaceToCardData } from './spaceCardDataMapper';

/** Search results per page (upstream spec 039). */
export const SEARCH_PAGE_SIZE = 24;

const LEVEL_DEPTH: Record<SpaceLevel, number> = { [SpaceLevel.L0]: 0, [SpaceLevel.L1]: 1, [SpaceLevel.L2]: 2 };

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
  searchData: {
    terms,
    tagsetNames: ['skills', 'keywords'],
    filters: [{ category: SearchCategory.Spaces, size: SEARCH_PAGE_SIZE, types, cursor, countTotal: true }],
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
// Both continue at 500 rows (S23-LIST-PAGE-500).
const useSpaceExplorer = () => {
  const [membershipFilter, setMembershipFilter] = useState<SpacesFilterValue>('all');
  const [searchTerms, setSearchTerms] = useState<string[]>([]);
  // The Type the explorer shows (SpaceExplorer owns the choice and reports it); the search asks the server for it.
  const [typeFilter, setTypeFilter] = useState<SpaceTypeFilter>('all');
  const shouldSearch = searchTerms.length > 0;
  const { data: foundation } = useNativeFoundation();
  const authenticated = !!foundation?.viewer.session.authenticated;
  const platform = useNativeConfigurationQuery().data?.config.platformId;
  const memberView = authenticated && membershipFilter === 'member';
  const read = memberView ? 'explorer membership' : 'explorer';
  const subject = memberView ? foundation?.viewer.id : platform;
  const alreadyRefused = useWasNotServed(read, subject);
  const [continuationRefusal, setContinuationRefusal] = useState<{ key: string; error: ApolloError }>();
  const treeQuery = useExplorerSpaceTreeQuery({
    variables: { platform: platform ?? '' },
    skip: memberView || !platform || alreadyRefused,
  });
  const memberQuery = useExplorerMemberSpacesQuery({ skip: !memberView || alreadyRefused });
  const { loading, error } = memberView ? memberQuery : treeQuery;
  const notServed = useNotServed(read, subject, error);
  const result = memberView ? memberQuery.data?.spaces : treeQuery.data?.subtree;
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
    if (!memberView && (node.depth === 0 ? node.status !== 'ACTIVE' : node.depth !== 1 || !parent)) return [];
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
  const searchQuery = useSpaceExplorerSearchQuery({
    variables: searchVariables(searchTerms, searchTypes),
    fetchPolicy: 'no-cache',
    skip: !shouldSearch,
  });
  const searchNotServed = isNotServedYet(searchQuery.error);
  const searchResults = searchQuery.data?.search?.spaceResults;
  const searchCursor = searchResults?.cursor;
  // -1 means the server did not count; a membership filter applied here hides part of the total.
  const serverSearchTotal = searchResults?.total ?? -1;
  const searchSpaces = (searchResults?.results ?? []).flatMap(result => {
    const entry = result as TypedSearchResult<SearchResultType.Space, SpaceExplorerSearchSpaceFragment>;
    if (entry.type !== SearchResultType.Space && entry.type !== SearchResultType.Subspace) return [];
    const space = { ...entry.space, parent: undefined, matchedTerms: entry.terms };
    if (
      membershipFilter === 'member' &&
      space.about.membership?.myMembershipStatus !== CommunityMembershipStatus.Member
    )
      return [];
    return [{ ...mapSpaceToCardData(space, authenticated), depth: LEVEL_DEPTH[space.level] }];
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
      searchTotal: membershipFilter === 'all' && serverSearchTotal >= 0 ? serverSearchTotal : undefined,
      searchTotalType: typeFilter,
      setTypeFilter,
      notServed: searchNotServed,
      hasMore: !!searchCursor && !searchNotServed,
      fetchMore: async () => {
        if (!searchCursor) return;
        const requestedFor = searchKey;
        await searchQuery.fetchMore({
          variables: searchVariables(searchTerms, searchTypes, searchCursor),
          updateQuery: (prev, { fetchMoreResult }) => {
            const prevResults = prev.search.spaceResults;
            const nextResults = fetchMoreResult.search.spaceResults;
            if (!prevResults || !nextResults || requestedFor !== currentSearchKey.current) return prev;
            return {
              ...prev,
              search: {
                ...prev.search,
                spaceResults: { ...nextResults, results: [...prevResults.results, ...nextResults.results] },
              },
            };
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
    notServed: notServed || continuationUnavailable,
    hasMore: result?.pageInfo.hasNextPage && !notServed && !continuationUnavailable,
    fetchMore: async () => {
      if (!after || !continuationKey || notServed || continuationUnavailable) return;
      try {
        if (memberView) {
          await memberQuery.fetchMore({ variables: { after } });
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
