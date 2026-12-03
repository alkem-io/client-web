import { useEffect, useRef, useState } from 'react';
import { useTranslation } from 'react-i18next';
import { useNativeAdminVirtualContributorsQuery } from '@/core/apollo/generated-v2/apollo-hooks';
import { SearchVisibility } from '@/core/apollo/generated-v2/graphql-schema';
import { OWN_ERROR_HANDLING } from '@/core/apollo/graphqlLinks/ownErrorHandling';
import { useNotification } from '@/core/ui/notifications/useNotification';
import { StoreEntityList } from '../_shared/StoreEntityList';
import type { AdminStoreEntityRow } from '../_shared/storeEntityRow';
import { usePendingRows } from '../_shared/usePendingRows';
import { usePromotion } from '../_shared/usePromotion';

const CrdAdminVirtualContributorsPage = () => {
  const { t } = useTranslation();
  const notify = useNotification();
  const unavailable = t('apollo.errors.userMessages.operations.notAvailableYet');
  const { data, loading, error, fetchMore } = useNativeAdminVirtualContributorsQuery({
    variables: { first: 100 },
    notifyOnNetworkStatusChange: true,
    context: OWN_ERROR_HANDLING,
  });
  const page = data?.actors.pageInfo;
  const cursor = page?.hasNextPage ? page.endCursor : undefined;
  const attemptedCursor = useRef<string | null | undefined>(undefined);
  const [continuationFailed, setContinuationFailed] = useState(false);

  useEffect(() => {
    if (!cursor || attemptedCursor.current === cursor) return;
    attemptedCursor.current = cursor;
    void fetchMore({ variables: { after: cursor } })
      .then(({ data }) => {
        const next = data.actors.pageInfo;
        if (next.hasNextPage && (!next.endCursor || next.endCursor === cursor)) setContinuationFailed(true);
      })
      .catch(() => setContinuationFailed(true));
  }, [cursor, fetchMore]);

  const promoteRows = usePendingRows();
  const [updatePromote] = usePromotion('Agent', OWN_ERROR_HANDLING);
  const rows = (data?.actors.edges ?? []).flatMap<AdminStoreEntityRow>(({ node }) =>
    node.__typename === 'Agent'
      ? [
          {
            id: node.id,
            name: node.about?.displayName ?? '',
            url: node.url ?? '',
            listedInStore: node.listed,
            searchVisibility: node.searchVisibility === SearchVisibility.Public ? 'public' : 'internal',
            accountOwner: node.account?.host?.about?.displayName || unavailable,
            promote: node.promote,
          },
        ]
      : []
  );

  return (
    <>
      {(error || continuationFailed || (page?.hasNextPage && !cursor)) && <p role="alert">{unavailable}</p>}
      <StoreEntityList
        rows={rows}
        loading={loading}
        onPromoteChange={(row, next) => {
          void promoteRows
            .run(row.id, () => updatePromote({ variables: { id: row.id, promote: next } }))
            .catch(() => notify(unavailable, 'error'));
        }}
        isPromoteSaving={row => promoteRows.isPending(row.id)}
      />
    </>
  );
};

export default CrdAdminVirtualContributorsPage;
