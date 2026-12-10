import type { ApolloError } from '@apollo/client';
import { useState, useTransition } from 'react';
import { useTranslation } from 'react-i18next';
import {
  useV2DeleteHostedCatalogueMutation,
  useV2ParkActorMutation,
  useV2UserAccountTabQuery,
} from '@/core/apollo/generated-v2/apollo-hooks';
import { useApolloErrorHandler } from '@/core/apollo/hooks/useApolloErrorHandler';
import useNavigate from '@/core/routing/useNavigate';
import { useNotification } from '@/core/ui/notifications/useNotification';
import { ContentUnavailable } from '@/crd/components/common/ContentUnavailable';
import { ContributorAccountView } from '@/crd/components/contributor/settings/ContributorAccountView';
import type { AccountResourceGroupId } from '@/crd/components/contributor/settings/ContributorAccountView.types';
import { ConfirmationDialog } from '@/crd/components/dialogs/ConfirmationDialog';
import { CrdCreateInnovationHubDialog } from '@/main/crdPages/innovationHub/CrdCreateInnovationHubDialog';
import { CrdCreateInnovationPackDialog } from '@/main/crdPages/innovationPack/CrdCreateInnovationPackDialog';
import { CrdCreateSpaceDialog } from '@/main/crdPages/topLevelPages/createSpace/CrdCreateSpaceDialog';
// TEMP fallback: the VC creation wizard still opens the existing flow until its
// CRD port lands (spec 097-crd-user-settings). Create Space / Innovation Pack /
// Innovation Hub are migrated to CRD dialogs (specs 105 + 109).
import { SpaceDeleteConfirmation } from '@/main/crdPages/topLevelPages/spaceSettings/SpaceDeleteConfirmation';
import { CrdVCCreationWizardDialog } from '@/main/crdPages/topLevelPages/vcPages/creationWizard/CrdVCCreationWizardDialog';
import useCanEditUserSettings from '../../useCanEditUserSettings';
import useUserPageRouteContext from '../../useUserPageRouteContext';
import AccountDangerZone from './AccountDangerZone';
import {
  type AccountResourceKind,
  mapUserAccountToViewProps,
  type UserAccountMapperCallbacks,
} from './userAccountMapper';

type PendingDelete = { kind: AccountResourceKind; id: string; name: string };

const CONTACT_URL = 'https://welcome.alkem.io/contact/';

/**
 * Integration page for the User Account tab. Wires the native account (User.account: canCreate, entitlements,
 * hosted) → mapper → `ContributorAccountView`, followed by the owner-only Danger Zone (Delete Account, spec 054). Owns
 * the `pendingDelete` state and renders the destructive `ConfirmationDialog` at the page level (Rule #9). Spaces and
 * catalogue items use their native deletes; a refusal shows with the server's reason.
 *
 * Create flows use CRD dialogs (Create Space — spec 105; Create Innovation
 * Pack / Hub — spec 109). The Virtual Contributor creation wizard still uses the
 * existing flow until its CRD port lands (spec 097-crd-user-settings).
 */
const CrdUserAccountTab = () => {
  const { t } = useTranslation('crd-contributorSettings');
  const navigate = useNavigate();
  const notify = useNotification();
  const { userId, userModel, profileUrl } = useUserPageRouteContext();
  const { isOwner } = useCanEditUserSettings({ profileUserId: userId });
  const [, startTransition] = useTransition();
  const [pendingDelete, setPendingDelete] = useState<PendingDelete | null>(null);
  const [noEntitlementResource, setNoEntitlementResource] = useState<AccountResourceGroupId | null>(null);
  const [createSpaceOpen, setCreateSpaceOpen] = useState(false);
  const [createPackOpen, setCreatePackOpen] = useState(false);
  const [createHubOpen, setCreateHubOpen] = useState(false);
  const [createVcOpen, setCreateVcOpen] = useState(false);

  const { data, loading, error } = useV2UserAccountTabQuery({ variables: { id: userId ?? '' }, skip: !userId });
  const user = data?.node && 'account' in data.node ? data.node : undefined;
  const account = user?.account ?? undefined;

  // A failed delete shows its reason once; the native client has no global error link (#10654).
  const handleError = useApolloErrorHandler();
  const reportError = (error: ApolloError) => handleError(error);
  const deleted = () => notify(t('shared.account.deleteSuccess'), 'success');
  const [deleteVc, { loading: deletingVc }] = useV2ParkActorMutation({
    refetchQueries: ['V2UserAccountTab'],
    onCompleted: deleted,
    onError: reportError,
  });
  const [deleteCatalogue, { loading: deletingCatalogue }] = useV2DeleteHostedCatalogueMutation({
    refetchQueries: ['V2UserAccountTab'],
    awaitRefetchQueries: true,
    onCompleted: deleted,
    onError: reportError,
  });
  const deletingAny = deletingVc || deletingCatalogue;
  // Create opens its dialog while the account still has an available entitlement, else the contact offer.
  const tryCreate = (resourceKey: AccountResourceGroupId, openDialog: () => void) => () => {
    if (!props.groups.find(group => group.groupId === resourceKey)?.isEntitled) {
      setNoEntitlementResource(resourceKey);
      return;
    }
    openDialog();
  };
  const callbacks: UserAccountMapperCallbacks = {
    onCreateSpace: tryCreate('spaces', () => setCreateSpaceOpen(true)),
    onCreateVc: tryCreate('virtualContributors', () => setCreateVcOpen(true)),
    onCreateInnovationPack: tryCreate('innovationPacks', () => setCreatePackOpen(true)),
    onCreateInnovationHub: tryCreate('innovationHubs', () => setCreateHubOpen(true)),
    onManage: (_kind, _id, href) => {
      if (href) navigate(href);
    },
    onDelete: (kind, id, name) => setPendingDelete({ kind, id, name }),
  };
  const props = mapUserAccountToViewProps(account, loading, t, callbacks);

  const handleConfirmDelete = () => {
    if (!pendingDelete || pendingDelete.kind === 'space') return;
    const { kind, id } = pendingDelete;
    const done = () => setPendingDelete(null);
    startTransition(() => {
      if (kind === 'virtualContributor') {
        void deleteVc({ variables: { id } }).finally(done);
        return;
      }
      void deleteCatalogue({ variables: { id } }).finally(done);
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

  // A refused or missing account read shows its refusal, never an empty account.
  if (error || (userId && !loading && !account)) return <ContentUnavailable />;

  return (
    <>
      <div className="space-y-6">
        <ContributorAccountView {...props} />
        {isOwner && userId && profileUrl && (
          <AccountDangerZone
            userId={userId}
            displayName={userModel?.profile?.displayName ?? ''}
            profileUrl={profileUrl}
          />
        )}
      </div>
      {pendingDelete?.kind === 'space' ? (
        <SpaceDeleteConfirmation
          spaceId={pendingDelete.id}
          title={t('user.account.deleteDialog.title')}
          description={t('user.account.deleteDialog.description', { name: pendingDelete.name })}
          confirmLabel={t('user.account.deleteDialog.confirm')}
          refetchQueries={['V2UserAccountTab']}
          onClose={() => setPendingDelete(null)}
          onDeleted={deleted}
        />
      ) : (
        <ConfirmationDialog
          open={Boolean(pendingDelete)}
          onOpenChange={open => {
            if (!open && !deletingAny) setPendingDelete(null);
          }}
          variant="destructive"
          title={t('user.account.deleteDialog.title')}
          description={t('user.account.deleteDialog.description', { name: pendingDelete?.name ?? '' })}
          confirmLabel={t('user.account.deleteDialog.confirm')}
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
      {/* CRD create dialogs (specs 105 + 109); VC wizard below is the remaining fallback (spec 097). */}
      {/* Reads its own hosting account (viewer.account, 023 FR-020). */}
      <CrdCreateSpaceDialog open={createSpaceOpen} onClose={() => setCreateSpaceOpen(false)} />
      {account?.id && (
        <>
          {/* No accountName on the user's own account → "…in your account" subtitle (matches Create Space). */}
          <CrdCreateInnovationPackDialog
            accountId={account.id}
            open={createPackOpen}
            onClose={() => setCreatePackOpen(false)}
          />
          <CrdCreateInnovationHubDialog
            accountId={account.id}
            open={createHubOpen}
            onClose={() => setCreateHubOpen(false)}
          />
          {createVcOpen && (
            <CrdVCCreationWizardDialog
              open={createVcOpen}
              onClose={() => setCreateVcOpen(false)}
              accountId={account.id}
              accountName={userModel?.profile?.displayName}
            />
          )}
        </>
      )}
    </>
  );
};

export default CrdUserAccountTab;
