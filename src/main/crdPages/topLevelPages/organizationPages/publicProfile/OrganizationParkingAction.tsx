import type { ApolloError } from '@apollo/client';
import { Trash2 } from 'lucide-react';
import { useState } from 'react';
import { useTranslation } from 'react-i18next';
import { useNativeAdminParkOrganizationMutation } from '@/core/apollo/generated-v2/apollo-hooks';
import type { ParkMode } from '@/core/apollo/generated-v2/graphql-schema';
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
  const [park, { loading }] = useNativeAdminParkOrganizationMutation({ context: OWN_ERROR_HANDLING });

  const confirm = async (mode: ParkMode) => {
    try {
      await park({ variables: { id, mode } });
      setOpen(false);
      navigate(ROUTE_HOME, { replace: true });
    } catch (error) {
      reportError(error as ApolloError);
    }
  };

  return (
    <>
      <Button
        variant="secondary"
        size="icon"
        className="text-destructive hover:text-destructive"
        aria-label={t('table.deleteTitle', { name })}
        onClick={() => setOpen(true)}
      >
        <Trash2 aria-hidden="true" className="size-4" />
      </Button>
      {open && (
        <ActorParkingDialog
          name={name}
          canKeepData={canKeepData}
          loading={loading}
          onClose={() => setOpen(false)}
          onConfirm={(mode, event) => {
            event.preventDefault();
            void confirm(mode);
          }}
        />
      )}
    </>
  );
}
