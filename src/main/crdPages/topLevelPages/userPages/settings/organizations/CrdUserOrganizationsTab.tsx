import type { ApolloError } from '@apollo/client';
import { useState } from 'react';
import { useTranslation } from 'react-i18next';
import { AuthorizationPrivilege } from '@/core/apollo/generated/graphql-schema';
import {
  useV2DisassociateMutation,
  useV2LeaveMutation,
  useV2UserOrganizationsTabQuery,
} from '@/core/apollo/generated-v2/apollo-hooks';
import { useApolloErrorHandler } from '@/core/apollo/hooks/useApolloErrorHandler';
import { useNotification } from '@/core/ui/notifications/useNotification';
import { ContentUnavailable } from '@/crd/components/common/ContentUnavailable';
import { membershipRoleLabel } from '@/crd/components/contributor/settings/MembershipRoleMenu';
import { ConfirmationDialog } from '@/crd/components/dialogs/ConfirmationDialog';
import { type OrgRowData, UserOrganizationsTabView } from '@/crd/components/user/settings/UserOrganizationsTabView';
import { useCurrentUserContext } from '@/domain/community/userCurrent/useCurrentUserContext';
import CreateOrganizationDialog from '@/main/crdPages/topLevelPages/organizationPages/form/CreateOrganizationDialog';
import useUserPageRouteContext from '../../useUserPageRouteContext';
import { filterOrganizations, mapUserOrganizations, type OrgRow } from './userOrganizationsMapper';

type PendingDisassociate = { id: string; displayName: string; role?: string };

/**
 * Integration page for the User Organizations tab. Wires the native reads and write:
 * - V2UserOrganizationsTab: the page user's organizations with roles, card, verification and associate count
 *   (User.organizations); a refused read shows as unavailable
 * - V2Disassociate removes the Associate role for the viewer or the named page user.
 *
 * Owns the destructive `ConfirmationDialog` for Disassociate (Rule #9).
 */
const CrdUserOrganizationsTab = () => {
  const handleError = useApolloErrorHandler();
  const { t } = useTranslation('crd-contributorSettings');
  const notify = useNotification();
  const { userId } = useUserPageRouteContext();
  const { platformPrivilegeWrapper, userModel: viewer } = useCurrentUserContext();
  const showCreateButton =
    platformPrivilegeWrapper?.hasPlatformPrivilege(AuthorizationPrivilege.CreateOrganization) ?? false;
  const [createOpen, setCreateOpen] = useState(false);

  const { data, loading, error, refetch } = useV2UserOrganizationsTabQuery({
    variables: { id: userId ?? '' },
    skip: !userId,
  });
  const user = data?.node && 'organizations' in data.node ? data.node : undefined;

  const [search, setSearch] = useState('');
  const [pendingDisassociate, setPendingDisassociate] = useState<PendingDisassociate | null>(null);
  // The named-user route reuses this tab across page users: a confirmation chosen for another user is dropped when the
  // user changes, so it can neither run for the wrong user nor reopen when the route returns to the first one.
  const [pendingFor, setPendingFor] = useState(userId);
  if (pendingFor !== userId) {
    setPendingFor(userId);
    setPendingDisassociate(null);
  }
  const [disassociate, { loading: disassociating }] = useV2DisassociateMutation();
  const [leave, { loading: steppingDown }] = useV2LeaveMutation();
  const own = Boolean(userId) && userId === viewer?.id;
  const isDisassociating = disassociating || steppingDown;

  const allRows: OrgRow[] = mapUserOrganizations(user?.organizations);
  const visible = filterOrganizations(allRows, search);

  const onClearFilters = () => setSearch('');

  const onDisassociate = (row: OrgRowData, role?: string) => {
    setPendingDisassociate({ id: row.id, displayName: row.displayName, role });
  };

  const handleConfirmDisassociate = async () => {
    if (!pendingDisassociate || !userId) return;
    try {
      const { id: resource, role } = pendingDisassociate;
      if (role && own) await leave({ variables: { resource, role } });
      else await disassociate({ variables: { resource, actor: own ? undefined : userId } });
      await refetch();
      notify(t(role ? 'user.membership.leave.roleSuccess' : 'user.organizations.disassociate.success'), 'success');
    } catch (error) {
      // One message with the server's reason, as upstream's global error link shows it (#10654); the native client has no global error link.
      handleError(error as ApolloError);
    } finally {
      setPendingDisassociate(null);
    }
  };

  if (error || (userId && !loading && !user)) return <ContentUnavailable />;

  return (
    <>
      <UserOrganizationsTabView
        loading={loading && !user}
        rows={visible}
        totalShown={visible.length}
        totalUnfiltered={allRows.length}
        search={search}
        onSearchChange={setSearch}
        onClearFilters={onClearFilters}
        showCreateButton={showCreateButton}
        onCreateOrganization={() => setCreateOpen(true)}
        canStepDown={own}
        onDisassociate={onDisassociate}
      />
      <CreateOrganizationDialog open={createOpen} onOpenChange={setCreateOpen} />
      <ConfirmationDialog
        open={Boolean(pendingDisassociate)}
        onOpenChange={open => {
          if (!open && !isDisassociating) setPendingDisassociate(null);
        }}
        variant="destructive"
        title={t(
          pendingDisassociate?.role ? 'user.membership.leave.stepDown' : 'user.organizations.disassociate.dialogTitle'
        )}
        description={
          pendingDisassociate?.role
            ? t('user.membership.leave.roleDescription', {
                role: membershipRoleLabel(t, pendingDisassociate.role, 'organizations'),
                spaceName: pendingDisassociate.displayName,
              })
            : t('user.organizations.disassociate.dialogDescription', { name: pendingDisassociate?.displayName ?? '' })
        }
        confirmLabel={t(
          pendingDisassociate?.role ? 'user.membership.leave.stepDown' : 'user.organizations.disassociate.dialogConfirm'
        )}
        onConfirm={handleConfirmDisassociate}
        onCancel={() => setPendingDisassociate(null)}
        loading={isDisassociating}
      />
    </>
  );
};

export default CrdUserOrganizationsTab;
