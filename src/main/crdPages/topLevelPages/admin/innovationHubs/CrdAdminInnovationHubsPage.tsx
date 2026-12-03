import { useTranslation } from 'react-i18next';
import { LibraryItemType } from '@/core/apollo/generated-v2/graphql-schema';
import { useApolloErrorHandler } from '@/core/apollo/hooks/useApolloErrorHandler';
import { useNotification } from '@/core/ui/notifications/useNotification';
import { StoreEntityList } from '../_shared/StoreEntityList';
import { useAdminCatalogues } from '../_shared/useAdminCatalogues';

const CrdAdminInnovationHubsPage = () => {
  const { t } = useTranslation();
  const notify = useNotification();
  const { rows, loading, error, deleteCatalogue } = useAdminCatalogues(LibraryItemType.InnovationHub);

  const handleError = useApolloErrorHandler();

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
          onCompleted: () => notify(t('pages.admin.innovationHub.notifications.hubRemoved'), 'success'),
          onError: handleError,
        });
      }}
    />
  );
};

export default CrdAdminInnovationHubsPage;
