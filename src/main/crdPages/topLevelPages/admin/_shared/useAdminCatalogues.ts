import { useEffect, useRef, useState } from 'react';
import { useTranslation } from 'react-i18next';
import {
  useNativeAdminCataloguesQuery,
  useNativeConfigurationQuery,
  useV2DeleteHostedCatalogueMutation,
} from '@/core/apollo/generated-v2/apollo-hooks';
import { type LibraryItemType, SearchVisibility } from '@/core/apollo/generated-v2/graphql-schema';
import { OWN_ERROR_HANDLING } from '@/core/apollo/graphqlLinks/ownErrorHandling';
import { buildInnovationPackSettingsUrl } from '@/main/routing/urlBuilders';
import type { AdminStoreEntityRow } from './storeEntityRow';

export function useAdminCatalogues(
  itemType: typeof LibraryItemType.InnovationPack | typeof LibraryItemType.InnovationHub
) {
  const { t } = useTranslation();
  const unavailable = t('apollo.errors.userMessages.operations.notAvailableYet');
  const config = useNativeConfigurationQuery({ context: { credentials: 'omit' } });
  const scope = config.data?.config.platformId;
  const { data, loading, error, fetchMore } = useNativeAdminCataloguesQuery({
    variables: { filter: { itemType, scope }, first: 100 },
    skip: !scope,
    notifyOnNetworkStatusChange: true,
    context: OWN_ERROR_HANDLING,
  });
  const [deleteCatalogue] = useV2DeleteHostedCatalogueMutation({
    context: OWN_ERROR_HANDLING,
    update: (cache, { data }) => {
      const id = data?.deleteCatalogue.deletedId;
      if (!id) return;
      const __typename = itemType === 'INNOVATION_PACK' ? 'InnovationPack' : 'InnovationHub';
      cache.evict({ id: cache.identify({ __typename, id }) });
    },
  });
  const page = data?.library.pageInfo;
  const cursor = page?.hasNextPage ? page.endCursor : undefined;
  const attempted = useRef(new Set<string>());
  const [continuationFailed, setContinuationFailed] = useState(false);

  useEffect(() => {
    if (!scope || !cursor || attempted.current.has(cursor)) return;
    attempted.current.add(cursor);
    void fetchMore({ variables: { after: cursor } })
      .then(({ data }) => {
        const next = data.library.pageInfo;
        if (next.hasNextPage && (!next.endCursor || attempted.current.has(next.endCursor))) setContinuationFailed(true);
      })
      .catch(() => setContinuationFailed(true));
  }, [scope, cursor, fetchMore]);

  const refused = error || continuationFailed || (page?.hasNextPage && !cursor) || (!config.loading && !scope);
  const rows = refused
    ? []
    : (data?.library.edges ?? []).flatMap<AdminStoreEntityRow>(({ node }) => {
        if (node.__typename !== 'InnovationPack' && node.__typename !== 'InnovationHub') return [];
        return [
          {
            id: node.id,
            name: node.about.displayName || unavailable,
            url:
              node.url && node.__typename === 'InnovationPack'
                ? buildInnovationPackSettingsUrl(node.url)
                : (node.url ?? ''),
            listedInStore: node.listed ?? null,
            searchVisibility:
              node.searchVisibility == null
                ? null
                : node.searchVisibility === SearchVisibility.Public
                  ? 'public'
                  : 'internal',
            accountOwner: node.host?.about?.displayName || unavailable,
            canDelete: node.can.delete,
            promote: node.__typename === 'InnovationPack' ? node.promote : undefined,
          },
        ];
      });
  return { rows, deleteCatalogue, loading: config.loading || loading, error: refused ? unavailable : undefined };
}
