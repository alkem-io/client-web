import type { ApolloError } from '@apollo/client';
import { useTranslation } from 'react-i18next';
import { useUserContributionsQuery, useUserPendingMembershipsQuery } from '@/core/apollo/generated/apollo-hooks';
import { useApolloErrorHandler } from '@/core/apollo/hooks/useApolloErrorHandler';
import { useNotification } from '@/core/ui/notifications/useNotification';
import { ConfirmationDialog } from '@/crd/components/dialogs/ConfirmationDialog';
import { UserMembershipTabView } from '@/crd/components/user/settings/UserMembershipTabView';
import {
  asSettingsValue,
  useNativeUserSettingsFace,
} from '@/domain/community/userCurrent/native/useNativeUserSettings';
import useUserPageRouteContext from '../../useUserPageRouteContext';
import useMembershipEnrichment from './useMembershipEnrichment';
import { collectMembershipSpaceIds, filterMemberships, mapUserMembershipData } from './userMembershipMapper';
import useUserMembershipTabData from './useUserMembershipTabData';

/**
 * Integration page for the User Membership tab. Wires three Apollo queries
 * (contributions / settings / pending applications) → mapper → state hook
 * → presentational view. Owns the Leave `ConfirmationDialog` (Rule #9).
 */
const CrdUserMembershipTab = () => {
  const handleError = useApolloErrorHandler();
  const { t } = useTranslation('crd-contributorSettings');
  const notify = useNotification();
  const { userId } = useUserPageRouteContext();

  const {
    data: contributionsData,
    loading: contributionsLoading,
    refetch: refetchContributions,
  } = useUserContributionsQuery({
    variables: { userId: userId ?? '' },
    skip: !userId,
  });

  // The home space from the native core/user_settings (the viewer's own from the foundation, another user's read).
  const settingsFace = useNativeUserSettingsFace(userId);
  const homeSpace = asSettingsValue(settingsFace.settings?.home_space);

  const { data: pendingData, loading: pendingLoading } = useUserPendingMembershipsQuery();

  // Enrich each row (banner / tagline / url / role-set) by fanning out
  // `useSpaceContributionDetailsQuery` per space id — same source the MUI
  // `ContributionCard` reads.
  const spaceIds = collectMembershipSpaceIds(contributionsData);
  const enrichment = useMembershipEnrichment(spaceIds);

  const state = useUserMembershipTabData(userId, async () => {
    await refetchContributions();
  });

  const mapped = mapUserMembershipData(contributionsData, homeSpace, pendingData, enrichment, t);

  // The native client has no global error link: a failed home-space save is reported here, with the server's reason.
  const reportFailure = (save: Promise<void>) =>
    save.catch(error => {
      handleError(error as ApolloError);
    });
  const visible = filterMemberships(mapped.rows, state.search, state.filter);

  const handleConfirmLeave = async () => {
    try {
      await state.onConfirmLeave();
      notify(t('user.membership.leave.success'), 'success');
    } catch (error) {
      // One message with the server's reason, as upstream's global error link shows it (#10654); the native client has no global error link.
      handleError(error as ApolloError);
    }
  };

  return (
    <>
      <UserMembershipTabView
        loading={contributionsLoading || settingsFace.loading || pendingLoading}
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
        onLeave={row => {
          // The view passes back the row it owns; recover the original
          // mapper row by id to get the correct `spaceId` (subspaces have
          // their own role-set scoped to the subspace itself, not the L0).
          const originalRow = mapped.rows.find(r => r.id === row.id);
          state.onRequestLeave({
            membershipId: row.id,
            spaceId: originalRow?.spaceId ?? row.id,
            displayName: row.displayName,
          });
        }}
        pendingApplications={mapped.pendingApplications}
      />
      <ConfirmationDialog
        open={Boolean(state.pendingLeave)}
        onOpenChange={open => {
          if (!open && !state.isLeaving) state.onCancelLeave();
        }}
        variant="destructive"
        title={t('user.membership.leave.dialogTitle')}
        description={t('user.membership.leave.dialogDescription', { spaceName: state.pendingLeave?.displayName ?? '' })}
        confirmLabel={t('user.membership.leave.dialogConfirm')}
        onConfirm={handleConfirmLeave}
        onCancel={state.onCancelLeave}
        loading={state.isLeaving}
      />
    </>
  );
};

export default CrdUserMembershipTab;
