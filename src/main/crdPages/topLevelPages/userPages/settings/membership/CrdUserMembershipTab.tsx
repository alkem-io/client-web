import type { ApolloError } from '@apollo/client';
import { useTranslation } from 'react-i18next';
import { useV2PendingMembershipsQuery, useV2UserMembershipsTabQuery } from '@/core/apollo/generated-v2/apollo-hooks';
import { useApolloErrorHandler } from '@/core/apollo/hooks/useApolloErrorHandler';
import { useNotification } from '@/core/ui/notifications/useNotification';
import { ContentUnavailable } from '@/crd/components/common/ContentUnavailable';
import { membershipRoleLabel } from '@/crd/components/contributor/settings/MembershipRoleMenu';
import { ConfirmationDialog } from '@/crd/components/dialogs/ConfirmationDialog';
import { UserMembershipTabView } from '@/crd/components/user/settings/UserMembershipTabView';
import {
  asSettingsValue,
  useNativeUserSettingsFace,
} from '@/domain/community/userCurrent/native/useNativeUserSettings';
import { useCurrentUserContext } from '@/domain/community/userCurrent/useCurrentUserContext';
import { WithdrawApplicationConnector } from '@/main/crdPages/space/about/WithdrawApplicationConnector';
import useUserPageRouteContext from '../../useUserPageRouteContext';
import { filterMemberships, mapUserMembershipData } from './userMembershipMapper';
import useUserMembershipTabData from './useUserMembershipTabData';

/**
 * Integration page for the User Membership tab. Wires the native reads (the page user's memberships with each space's
 * card and leads, the home space of core/user_settings, the viewer's pending applications) → mapper → state hook →
 * presentational view. Owns the Leave `ConfirmationDialog` (Rule #9). A refused memberships read shows as unavailable.
 */
const CrdUserMembershipTab = () => {
  const handleError = useApolloErrorHandler();
  const { t } = useTranslation('crd-contributorSettings');
  const notify = useNotification();
  const { userId } = useUserPageRouteContext();

  const {
    data: membershipsData,
    loading: membershipsLoading,
    error: membershipsError,
    refetch: refetchMemberships,
  } = useV2UserMembershipsTabQuery({
    variables: { id: userId ?? '' },
    skip: !userId,
  });
  const user = membershipsData?.node && 'memberships' in membershipsData.node ? membershipsData.node : undefined;

  // The home space from the native core/user_settings (the viewer's own from the foundation, another user's read).
  const settingsFace = useNativeUserSettingsFace(userId);
  const homeSpace = asSettingsValue(settingsFace.settings?.home_space);

  // Pending applications are the viewer's own (Viewer.pendingApplications), shown on their own page.
  const { userModel: viewer } = useCurrentUserContext();
  const own = Boolean(userId) && viewer?.id === userId;
  const { data: pendingData, loading: pendingLoading } = useV2PendingMembershipsQuery({ skip: !own });

  const state = useUserMembershipTabData(userId, own, async () => {
    await refetchMemberships();
  });

  const mapped = mapUserMembershipData(user?.memberships, homeSpace, own ? pendingData : undefined);

  // The native client has no global error link: a failed home-space save is reported here, with the server's reason.
  const reportFailure = (save: Promise<void>) =>
    save.catch(error => {
      handleError(error as ApolloError);
    });
  const visible = filterMemberships(mapped.rows, state.search, state.filter);
  const applications = new Map(
    own ? pendingData?.viewer.pendingApplications.map(request => [request.id, request]) : []
  );

  const handleConfirmLeave = async () => {
    try {
      await state.onConfirmLeave();
      notify(
        t(state.pendingLeave?.role ? 'user.membership.leave.roleSuccess' : 'user.membership.leave.success'),
        'success'
      );
    } catch (error) {
      // One message with the server's reason, as upstream's global error link shows it (#10654); the native client has no global error link.
      handleError(error as ApolloError);
    }
  };

  if (membershipsError || (userId && !membershipsLoading && !user)) return <ContentUnavailable />;

  return (
    <>
      <UserMembershipTabView
        loading={membershipsLoading || settingsFace.loading || pendingLoading}
        homeSpaceOptions={mapped.homeSpace.options}
        selectedHomeSpaceId={mapped.homeSpace.selectedSpaceId}
        autoRedirect={mapped.homeSpace.autoRedirect}
        homeSpaceSaving={state.homeSpaceSaving}
        onSelectHomeSpace={spaceId => reportFailure(state.onSelectHomeSpace(spaceId, mapped.homeSpace.autoRedirect))}
        onToggleAutoRedirect={next => reportFailure(state.onToggleAutoRedirect(next))}
        memberships={visible}
        totalMemberships={visible.length}
        totalUnfiltered={mapped.rows.length}
        search={state.search}
        filter={state.filter}
        onSearchChange={state.onSearchChange}
        onFilterChange={state.onFilterChange}
        onClearFilters={state.onClearFilters}
        canStepDown={own}
        onLeave={(row, role) => {
          // The view passes back the row it owns; recover the original
          // mapper row by id to get the correct `spaceId` (subspaces have
          // their own role-set scoped to the subspace itself, not the L0).
          const originalRow = mapped.rows.find(r => r.id === row.id);
          state.onRequestLeave({
            membershipId: row.id,
            spaceId: originalRow?.spaceId ?? row.id,
            displayName: row.displayName,
            role,
          });
        }}
        pendingApplications={mapped.pendingApplications.map(row => ({
          ...row,
          action: <WithdrawApplicationConnector application={applications.get(row.id)} />,
        }))}
      />
      <ConfirmationDialog
        open={Boolean(state.pendingLeave)}
        onOpenChange={open => {
          if (!open && !state.isLeaving) state.onCancelLeave();
        }}
        variant="destructive"
        title={t(state.pendingLeave?.role ? 'user.membership.leave.stepDown' : 'user.membership.leave.dialogTitle')}
        description={
          state.pendingLeave?.role
            ? t('user.membership.leave.roleDescription', {
                role: membershipRoleLabel(t, state.pendingLeave.role, 'membership'),
                spaceName: state.pendingLeave.displayName,
              })
            : t('user.membership.leave.dialogDescription', { spaceName: state.pendingLeave?.displayName ?? '' })
        }
        confirmLabel={t(
          state.pendingLeave?.role ? 'user.membership.leave.stepDown' : 'user.membership.leave.dialogConfirm'
        )}
        onConfirm={handleConfirmLeave}
        onCancel={state.onCancelLeave}
        loading={state.isLeaving}
      />
    </>
  );
};

export default CrdUserMembershipTab;
