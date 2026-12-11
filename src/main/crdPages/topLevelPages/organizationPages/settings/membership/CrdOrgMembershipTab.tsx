import type { ApolloError } from '@apollo/client';
import type { MouseEvent } from 'react';
import { useTranslation } from 'react-i18next';
import { useV2OrganizationMembershipsTabQuery } from '@/core/apollo/generated-v2/apollo-hooks';
import { NativeErrorCode } from '@/core/apollo/hooks/nativeErrorWording';
import { isApolloAuthorizationError, useServerErrorMessage } from '@/core/apollo/hooks/useApolloErrorHandler';
import { useNotification } from '@/core/ui/notifications/useNotification';
import { ContentUnavailable } from '@/crd/components/common/ContentUnavailable';
import type { MembershipsSectionLabels } from '@/crd/components/contributor/settings/MembershipsSection.types';
import { ConfirmationDialog } from '@/crd/components/dialogs/ConfirmationDialog';
import { OrgMembershipTabView } from '@/crd/components/organization/settings/OrgMembershipTabView';
import { useOrganizationContext } from '@/domain/community/organization/hooks/useOrganizationContext';
import { filterMemberships } from '../../../userPages/settings/membership/userMembershipMapper';
import { mapOrgMembershipRows } from './orgMembershipMapper';
import useOrgMembershipTabData from './useOrgMembershipTabData';

/**
 * The server refuses a leave with a bare VALIDATION when the organization holds no role in that
 * Space any more (it left, or was removed, since the list loaded). The code carries no reason a
 * person can act on, and its generic wording ("Input validation error.") says nothing about leaving.
 */
const isLeaveNoLongerPossible = (error: ApolloError | undefined) =>
  isApolloAuthorizationError(error) ||
  Boolean(error?.graphQLErrors?.some(graphQLError => graphQLError.extensions?.code === NativeErrorCode.VALIDATION));

/**
 * Integration page for the organization Membership tab: the Spaces and
 * Subspaces the organization is a member of, each leavable by the
 * organization's admins through the native role write.
 */
const CrdOrgMembershipTab = () => {
  const { t } = useTranslation('crd-contributorSettings');
  const notify = useNotification();
  const serverErrorMessage = useServerErrorMessage();
  // Until the organization is resolved, organizationId is '' and the roles
  // query is skipped (loading:false, no data). The context's loading flag can
  // read false during that beat (the URL resolver may hand back a stale settled
  // value while it fetches), so an unresolved organization counts as loading
  // too: the skeleton stays up instead of the "no memberships" caption.
  const { organizationId, loading: resolvingOrganization } = useOrganizationContext();

  const {
    data,
    loading: rolesLoading,
    refetch,
    error,
  } = useV2OrganizationMembershipsTabQuery({
    variables: { id: organizationId },
    skip: !organizationId,
  });

  const rows = mapOrgMembershipRows(data);

  const state = useOrgMembershipTabData(organizationId, () => refetch());
  const visible = filterMemberships(rows, state.search, state.filter);

  const labels: MembershipsSectionLabels = {
    searchPlaceholder: t('org.membership.searchPlaceholder'),
    filterAll: t('org.membership.filter.all'),
    filterSpaces: t('org.membership.filter.spaces'),
    filterSubspaces: t('org.membership.filter.subspaces'),
    summary: (shown, total) => t('org.membership.summary', { shown, total }),
    filteredEmptyTitle: t('org.membership.filteredEmptyTitle'),
    filteredEmptyDescription: t('org.membership.filteredEmptyDescription'),
    clearFilters: t('org.membership.clearFilters'),
    emptyCaption: t('org.membership.empty'),
    roleLabel: role => (role === 'Lead' ? t('org.membership.role.lead') : t('org.membership.role.member')),
    leave: t('org.membership.leave.button'),
    leaveAriaLabel: name => t('org.membership.leave.buttonAria', { name }),
    ledBy: t('org.membership.ledBy'),
    ledByAria: count => t('org.membership.ledByAria', { count }),
    leadsMore: count => t('org.membership.leadsMore', { count }),
  };

  const handleConfirmLeave = async (event: MouseEvent<HTMLButtonElement>) => {
    // Keep the dialog open, busy and non-interactive until the leave settles;
    // the hook clears the pending leave once it does.
    event.preventDefault();
    try {
      await state.onConfirmLeave();
      notify(t('org.membership.leave.success'), 'success');
    } catch (error) {
      // The Space or the membership may be gone, or only the organization's own
      // admins and owners (or the Space's admins) may remove it; retrying fixes
      // none of these, so say so.
      notify(
        isLeaveNoLongerPossible(error as ApolloError)
          ? t('org.membership.leave.forbidden')
          : serverErrorMessage(error, t('org.membership.leave.error')),
        'error'
      );
    }
  };

  if (error) return <ContentUnavailable />;

  return (
    <>
      <OrgMembershipTabView
        loading={resolvingOrganization || rolesLoading || !organizationId}
        title={t('org.membership.title')}
        rows={visible}
        totalShown={visible.length}
        totalUnfiltered={rows.length}
        search={state.search}
        filter={state.filter}
        onSearchChange={state.onSearchChange}
        onFilterChange={state.onFilterChange}
        onClearFilters={state.onClearFilters}
        onLeave={row =>
          state.onRequestLeave({
            membershipId: row.id,
            spaceId: row.id,
            displayName: row.displayName,
          })
        }
        labels={labels}
      />
      <ConfirmationDialog
        open={Boolean(state.pendingLeave)}
        onOpenChange={open => {
          if (!open && !state.isLeaving) state.onCancelLeave();
        }}
        variant="destructive"
        title={t('org.membership.leave.dialogTitle')}
        description={t('org.membership.leave.dialogDescription', {
          spaceName: state.pendingLeave?.displayName ?? '',
        })}
        confirmLabel={t('org.membership.leave.dialogConfirm')}
        onConfirm={handleConfirmLeave}
        onCancel={state.onCancelLeave}
        loading={state.isLeaving}
      />
    </>
  );
};

export default CrdOrgMembershipTab;
