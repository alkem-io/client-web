import type { ApolloError } from '@apollo/client';
import { useState, useTransition } from 'react';
import { useTranslation } from 'react-i18next';
import {
  useV2DeleteHostedCatalogueMutation,
  useV2OrganizationAccountTabQuery,
  useV2ParkActorMutation,
} from '@/core/apollo/generated-v2/apollo-hooks';
import { useApolloErrorHandler } from '@/core/apollo/hooks/useApolloErrorHandler';
import useNavigate from '@/core/routing/useNavigate';
import { useNotification } from '@/core/ui/notifications/useNotification';
import { ContentUnavailable } from '@/crd/components/common/ContentUnavailable';
import { ContributorAccountView } from '@/crd/components/contributor/settings/ContributorAccountView';
import type { AccountResourceGroupId } from '@/crd/components/contributor/settings/ContributorAccountView.types';
import { ConfirmationDialog } from '@/crd/components/dialogs/ConfirmationDialog';
import { useOrganizationContext } from '@/domain/community/organization/hooks/useOrganizationContext';
import { CrdCreateInnovationHubDialog } from '@/main/crdPages/innovationHub/CrdCreateInnovationHubDialog';
import { CrdCreateInnovationPackDialog } from '@/main/crdPages/innovationPack/CrdCreateInnovationPackDialog';
import { CrdCreateSpaceDialog } from '@/main/crdPages/topLevelPages/createSpace/CrdCreateSpaceDialog';
// TEMP fallback: the VC creation wizard still opens the existing flow until its
// CRD port lands (spec 097-crd-user-settings). Create Space / Innovation Pack /
// Innovation Hub are migrated to CRD dialogs (specs 105 + 109).
import { SpaceDeleteConfirmation } from '@/main/crdPages/topLevelPages/spaceSettings/SpaceDeleteConfirmation';
import { CrdVCCreationWizardDialog } from '@/main/crdPages/topLevelPages/vcPages/creationWizard/CrdVCCreationWizardDialog';
import { type AccountResourceKind, mapOrgAccountToViewProps, type OrgAccountMapperCallbacks } from './orgAccountMapper';

type PendingDelete = { kind: AccountResourceKind; id: string; name: string };

const CONTACT_URL = 'https://welcome.alkem.io/contact/';

const CrdOrgAccountTab = () => {
  const { t } = useTranslation('crd-contributorSettings');
  const navigate = useNavigate();
  const notify = useNotification();
  const { organizationId } = useOrganizationContext();
  const [, startTransition] = useTransition();
  const [pendingDelete, setPendingDelete] = useState<PendingDelete | null>(null);
  const [noEntitlementResource, setNoEntitlementResource] = useState<AccountResourceGroupId | null>(null);
  const [createSpaceOpen, setCreateSpaceOpen] = useState(false);
  const [createPackOpen, setCreatePackOpen] = useState(false);
  const [createHubOpen, setCreateHubOpen] = useState(false);
  const [createVcOpen, setCreateVcOpen] = useState(false);

  const { data, loading, error } = useV2OrganizationAccountTabQuery({
    variables: { id: organizationId ?? '' },
    skip: !organizationId,
  });
  const organization = data?.node && 'account' in data.node ? data.node : undefined;
  const account = organization?.account ?? undefined;
  const accountHostName = organization?.about?.displayName ?? undefined;
  const refetchAccount = ['V2OrganizationAccountTab'];
  // A failed delete is reported by the global error handler, with the server's reason (such as a
  // Space that still has subspaces). One message with the server's reason, as upstream's global error link
  // shows it (#10654); the native client has no global error link.
  const handleError = useApolloErrorHandler();
  const reportedByGlobalHandler = (error: ApolloError) => handleError(error);

  const [deleteVc, { loading: deletingVc }] = useV2ParkActorMutation({
    refetchQueries: refetchAccount,
    onCompleted: () => notify(t('shared.account.deleteSuccess'), 'success'),
    onError: reportedByGlobalHandler,
  });
  const [deleteCatalogue, { loading: deletingCatalogue }] = useV2DeleteHostedCatalogueMutation({
    refetchQueries: refetchAccount,
    awaitRefetchQueries: true,
    onCompleted: () => notify(t('shared.account.deleteSuccess'), 'success'),
    onError: reportedByGlobalHandler,
  });
  const deletingAny = deletingVc || deletingCatalogue;

  const tryCreate = (resourceKey: AccountResourceGroupId, openDialog: () => void) => () => {
    if (!props.groups.find(group => group.groupId === resourceKey)?.isEntitled) {
      setNoEntitlementResource(resourceKey);
      return;
    }
    openDialog();
  };

  const callbacks: OrgAccountMapperCallbacks = {
    onCreateSpace: tryCreate('spaces', () => setCreateSpaceOpen(true)),
    onCreateVc: tryCreate('virtualContributors', () => setCreateVcOpen(true)),
    onCreateInnovationPack: tryCreate('innovationPacks', () => setCreatePackOpen(true)),
    onCreateInnovationHub: tryCreate('innovationHubs', () => setCreateHubOpen(true)),
    onManage: (_kind, _id, href) => {
      if (href) navigate(href);
    },
    onDelete: (kind, id, name) => setPendingDelete({ kind, id, name }),
  };

  const handleConfirmDelete = () => {
    if (!pendingDelete || pendingDelete.kind === 'space') return;
    const { kind, id } = pendingDelete;
    startTransition(() => {
      switch (kind) {
        case 'virtualContributor':
          void deleteVc({ variables: { id } }).finally(() => setPendingDelete(null));
          return;
        case 'innovationPack':
        case 'innovationHub':
          void deleteCatalogue({ variables: { id } }).finally(() => setPendingDelete(null));
          return;
      }
    });
  };

  // Per-resource description for the no-entitlement dialog. Keys are spelled
  // out per branch so i18next's strict literal-string typing of `t()` is
  // preserved (template-literal lookups don't narrow, and passing `t` as a
  // parameter trips a TypeScript overload-resolution bug).
  const noEntDescription = (() => {
    switch (noEntitlementResource) {
      case 'virtualContributors':
        return t('shared.account.noEntitlement.description.virtualContributors');
      case 'innovationPacks':
        return t('shared.account.noEntitlement.description.innovationPacks');
      case 'innovationHubs':
        return t('shared.account.noEntitlement.description.innovationHubs');
      default:
        return t('shared.account.noEntitlement.description.spaces');
    }
  })();

  const props = mapOrgAccountToViewProps(account, loading, t, callbacks);
  if (error || (organizationId && !loading && !account)) return <ContentUnavailable />;

  return (
    <>
      <ContributorAccountView {...props} />
      {pendingDelete?.kind === 'space' ? (
        <SpaceDeleteConfirmation
          spaceId={pendingDelete.id}
          title={t('org.account.deleteDialog.title')}
          description={t('org.account.deleteDialog.description', { name: pendingDelete.name })}
          confirmLabel={t('org.account.deleteDialog.confirm')}
          refetchQueries={refetchAccount}
          onClose={() => setPendingDelete(null)}
          onDeleted={() => notify(t('shared.account.deleteSuccess'), 'success')}
        />
      ) : (
        <ConfirmationDialog
          open={Boolean(pendingDelete)}
          onOpenChange={open => {
            if (!open && !deletingAny) setPendingDelete(null);
          }}
          variant="destructive"
          title={t('org.account.deleteDialog.title')}
          description={t('org.account.deleteDialog.description', { name: pendingDelete?.name ?? '' })}
          confirmLabel={t('org.account.deleteDialog.confirm')}
          onConfirm={handleConfirmDelete}
          onCancel={() => setPendingDelete(null)}
          loading={deletingAny}
        />
      )}
      <ConfirmationDialog
        open={Boolean(noEntitlementResource)}
        onOpenChange={open => {
          if (!open) setNoEntitlementResource(null);
        }}
        title={t('shared.account.noEntitlement.title')}
        description={noEntDescription}
        confirmLabel={t('shared.account.noEntitlement.contactCta')}
        cancelLabel={t('shared.account.noEntitlement.cancel')}
        onConfirm={() => {
          window.open(CONTACT_URL, '_blank', 'noopener,noreferrer');
          setNoEntitlementResource(null);
        }}
        onCancel={() => setNoEntitlementResource(null)}
      />
      {organizationId && (
        <CrdCreateSpaceDialog
          organizationId={organizationId}
          accountName={accountHostName}
          open={createSpaceOpen}
          onClose={() => setCreateSpaceOpen(false)}
        />
      )}
      {account?.id && (
        <>
          <CrdCreateInnovationPackDialog
            accountId={account.id}
            accountName={accountHostName}
            open={createPackOpen}
            onClose={() => setCreatePackOpen(false)}
          />
          <CrdCreateInnovationHubDialog
            accountId={account.id}
            accountName={accountHostName}
            open={createHubOpen}
            onClose={() => setCreateHubOpen(false)}
          />
          {createVcOpen && (
            <CrdVCCreationWizardDialog
              open={createVcOpen}
              onClose={() => setCreateVcOpen(false)}
              accountId={account.id}
              accountName={accountHostName}
            />
          )}
        </>
      )}
    </>
  );
};

export default CrdOrgAccountTab;
