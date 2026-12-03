import { ApolloError, NetworkStatus } from '@apollo/client';
import { useState } from 'react';
import { useInnovationLibraryPageQuery } from '@/core/apollo/generated-v2/apollo-hooks';
import type { LibraryFilter, TemplateKind } from '@/core/apollo/generated-v2/graphql-schema';
import type { TemplateTypeFilterValue } from '@/crd/components/innovationLibrary/TemplateTypeFilter';
import type { TemplateType } from '@/crd/components/templates/types';
import { useDebouncedValue } from '@/main/crdPages/utils/useDebouncedValue';
import { mapLibraryPack, mapLibraryTemplate } from './innovationLibraryMapper';
import { useLibraryTemplatePreview } from './innovationLibraryPreview';

const PAGE_SIZE = 10;
const SEARCH_DEBOUNCE_MS = 300;

// Native kind correspondence: server-go specs/000-domain-model/templates.md:27-30.
const kindsByType: Record<TemplateType, TemplateKind> = {
  space: 'SPACE',
  callout: 'POST',
  whiteboard: 'DOCUMENT',
  post: 'RESPONSE_DEFAULT',
  communityGuidelines: 'GUIDELINES',
  classification: 'CLASSIFICATION',
};

export function useLibraryPage(filter: LibraryFilter, skip = false) {
  const { data, loading, error, networkStatus, fetchMore, refetch } = useInnovationLibraryPageQuery({
    variables: { first: PAGE_SIZE, filter },
    skip,
    notifyOnNetworkStatusChange: true,
  });
  const page = data?.library;
  const cursor = page?.pageInfo.endCursor;
  const loadingMore = networkStatus === NetworkStatus.fetchMore;
  const [continuationError, setContinuationError] = useState<{ cursor: string; error: unknown }>();

  const onLoadMore = async () => {
    if (!cursor || loadingMore) return;
    setContinuationError(undefined);
    try {
      const result = await fetchMore({ variables: { after: cursor } });
      const { hasNextPage, endCursor } = result.data.library.pageInfo;
      if (hasNextPage && (!endCursor || endCursor === cursor)) {
        throw new Error('Template catalogue continuation did not advance its cursor');
      }
    } catch (error) {
      // FR-014: a stale cursor restarts this collection at its first page.
      if (error instanceof ApolloError && error.graphQLErrors.some(e => e.extensions?.code === 'VALIDATION')) {
        try {
          await refetch();
          return;
        } catch (refetchError) {
          setContinuationError({ cursor, error: refetchError });
          return;
        }
      }
      setContinuationError({ cursor, error });
    }
  };

  return {
    edges: page?.edges ?? [],
    total: page?.totalCount ?? 0,
    hasMore: page?.pageInfo.hasNextPage ?? false,
    cursor,
    loading: loading && !page,
    loadingMore,
    error: error ?? (continuationError?.cursor === cursor ? continuationError?.error : undefined),
    onLoadMore,
  };
}

const searchTerms = (search: string) => (search ? [search] : undefined);

export function useInnovationLibrary() {
  const [activeTypeFilter, onChangeTypeFilter] = useState<TemplateTypeFilterValue>('all');
  const [templatesSearch, onChangeTemplatesSearch] = useState('');
  const [packsSearch, onChangePacksSearch] = useState('');
  const templateTerm = useDebouncedValue(templatesSearch.trim(), SEARCH_DEBOUNCE_MS);
  const packTerm = useDebouncedValue(packsSearch.trim(), SEARCH_DEBOUNCE_MS);
  const templatePage = useLibraryPage({
    itemType: 'TEMPLATE',
    kinds: activeTypeFilter === 'all' ? undefined : activeTypeFilter.map(type => kindsByType[type]),
    terms: searchTerms(templateTerm),
  });
  const packPage = useLibraryPage({ itemType: 'INNOVATION_PACK', terms: searchTerms(packTerm) });
  const templates = templatePage.edges.flatMap(({ node }) => ('kind' in node ? [mapLibraryTemplate(node)] : []));
  const packs = packPage.edges.flatMap(({ node }) =>
    node.__typename === 'InnovationPack' ? [mapLibraryPack(node)] : []
  );

  const { preview, openPreview, closePreview } = useLibraryTemplatePreview();

  return {
    templatePage,
    templates,
    packPage,
    packs,
    activeTypeFilter,
    onChangeTypeFilter,
    templatesSearch,
    onChangeTemplatesSearch,
    packsSearch,
    onChangePacksSearch,
    onTemplatePreview: (id: string) => {
      const template = templates.find(card => card.id === id);
      if (template) void openPreview(template);
    },
    preview,
    closePreview,
  };
}
