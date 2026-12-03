import { useTranslation } from 'react-i18next';
import { LibraryItemType } from '@/core/apollo/generated-v2/graphql-schema';
import { OWN_ERROR_HANDLING } from '@/core/apollo/graphqlLinks/ownErrorHandling';
import { useApolloErrorHandler, useServerErrorMessage } from '@/core/apollo/hooks/useApolloErrorHandler';
import { useNotification } from '@/core/ui/notifications/useNotification';
import { StoreEntityList } from '../_shared/StoreEntityList';
import { useAdminCatalogues } from '../_shared/useAdminCatalogues';
import { usePendingRows } from '../_shared/usePendingRows';
import { usePromotion } from '../_shared/usePromotion';

const CrdAdminInnovationPacksPage = () => {
  const { t } = useTranslation();
  const notify = useNotification();
  const serverErrorMessage = useServerErrorMessage();
  const promoteRows = usePendingRows();
  const { rows, loading, error, deleteCatalogue } = useAdminCatalogues(LibraryItemType.InnovationPack);

  const handleError = useApolloErrorHandler();

  const [updatePromote] = usePromotion('InnovationPack', OWN_ERROR_HANDLING);

  if (error)
    return (
      <p role="alert" className="text-body text-destructive">
        {error}
      </p>
    );

  return (
    <StoreEntityList
      rows={rows}
      loading={loading}
      onDelete={row => {
        void deleteCatalogue({
          variables: { id: row.id },
          onCompleted: () => notify(t('pages.admin.innovationPack.notifications.packRemoved'), 'success'),
          onError: handleError,
        });
      }}
      onPromoteChange={(row, next) => {
        void promoteRows
          .run(row.id, () => updatePromote({ variables: { id: row.id, promote: next } }))
          .catch(error =>
            notify(serverErrorMessage(error, t('apollo.errors.userMessages.operations.notAvailableYet')), 'error')
          );
      }}
      isPromoteSaving={row => promoteRows.isPending(row.id)}
    />
  );
};

export default CrdAdminInnovationPacksPage;
