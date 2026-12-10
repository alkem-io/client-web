import type { ApolloError } from '@apollo/client';
import { Trash2 } from 'lucide-react';
import { useState } from 'react';
import { useTranslation } from 'react-i18next';
import { useNativeAdminParkOrganizationMutation } from '@/core/apollo/generated-v2/apollo-hooks';
import { ParkMode } from '@/core/apollo/generated-v2/graphql-schema';
import { OWN_ERROR_HANDLING } from '@/core/apollo/graphqlLinks/ownErrorHandling';
import { useApolloErrorHandler } from '@/core/apollo/hooks/useApolloErrorHandler';
import useNavigate from '@/core/routing/useNavigate';
import { ActorParkingDialog } from '@/crd/components/dialogs/ActorParkingDialog';
import { Button } from '@/crd/primitives/button';
import { ROUTE_HOME } from '@/domain/platform/routes/constants';

type OrganizationParkingActionProps = {
  id: string;
  name: string;
  canKeepData: boolean;
};

export function OrganizationParkingAction({ id, name, canKeepData }: OrganizationParkingActionProps) {
  const { t } = useTranslation('crd-admin');
  const navigate = useNavigate();
  const reportError = useApolloErrorHandler();
  const [open, setOpen] = useState(false);
  const [removeData, setRemoveData] = useState(false);
  const [park, { loading }] = useNativeAdminParkOrganizationMutation({
    context: OWN_ERROR_HANDLING,
    update: (cache, { data }) => {
      if (!data?.parkActor) return;
      const cacheId = cache.identify({ __typename: 'Organization', id: data.parkActor.id });
      if (cacheId) cache.evict({ id: cacheId });
    },
  });

  const confirm = async () => {
    const mode = canKeepData && !removeData ? ParkMode.Kept : ParkMode.Scrub;
    try {
      await park({ variables: { id, mode } });
      setOpen(false);
      navigate(ROUTE_HOME, { replace: true });
    } catch (error) {
      reportError(error as ApolloError);
    }
  };

  return (
    <ActorParkingDialog
      open={open}
      name={name}
      canKeepData={canKeepData}
      removeData={removeData}
      loading={loading}
      trigger={
        <Button
          variant="secondary"
          size="icon"
          className="text-destructive hover:text-destructive"
          aria-label={t('table.deleteTitle', { name })}
        >
          <Trash2 aria-hidden="true" className="size-4" />
        </Button>
      }
      onOpenChange={nextOpen => {
        if (loading) return;
        if (nextOpen) setRemoveData(false);
        setOpen(nextOpen);
      }}
      onRemoveDataChange={event => setRemoveData(event.target.checked)}
      onConfirm={event => {
        event.preventDefault();
        void confirm();
      }}
    />
  );
}
