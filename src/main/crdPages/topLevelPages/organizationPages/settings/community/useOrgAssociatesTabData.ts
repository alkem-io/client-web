import { useEffect, useState } from 'react';
import { useTranslation } from 'react-i18next';
import { ActorType, AuthorizationPrivilege } from '@/core/apollo/generated/graphql-schema';
import {
  useSetSpaceCommunityRolesMutation,
  useV2OrganizationMembersQuery,
} from '@/core/apollo/generated-v2/apollo-hooks';
import { OWN_ERROR_HANDLING } from '@/core/apollo/graphqlLinks/ownErrorHandling';
import { useServerErrorMessage } from '@/core/apollo/hooks/useApolloErrorHandler';
import { useNotification } from '@/core/ui/notifications/useNotification';
import type {
  PendingMembership,
  PendingMembershipContributorType,
  PendingMembershipState,
} from '@/crd/components/space/settings/PendingMembershipsTable';
import { pickColorFromId } from '@/crd/lib/pickColorFromId';
import { useResendPlatformInvitationAction } from '@/domain/access/ApplicationsAndInvitations/useResendPlatformInvitationAction';
import useRoleSetApplicationsAndInvitations, {
  REQUEST_CANCEL_EVENT,
} from '@/domain/access/ApplicationsAndInvitations/useRoleSetApplicationsAndInvitations';
import useActionPermission from '@/domain/access/permissions/useActionPermission';
import { aboutImage } from '@/domain/common/visual/v2/aboutImage';
import {
  ApplicationEvent,
  ApplicationState,
  InvitationEvent,
  InvitationState,
} from '@/domain/community/invitations/InvitationApplicationConstants';
import { useOrganizationContext } from '@/domain/community/organization/hooks/useOrganizationContext';
import usePermissionReasonText from '@/main/crdPages/permissions/usePermissionReasonText';
import { offeredRoleLabelKey } from '@/main/crdPages/topLevelPages/organizationPages/publicProfile/organizationProfileMapper';
import { mapRoleLimitError, type OrgAssociateRow } from './orgAssociatesMapper';
import { isSelfTargetRefusal, SELF_TARGET_REFUSAL_MESSAGE_KEY } from './selfTargetRefusal';

export type PendingRoleRemoval = { contributorId: string; displayName: string };

/**
 * Everything on this tab that destroys something the admin cannot get back in a
 * click, routed through one confirmation. Golden Rule 9 covers removing a member,
 * a role, an application and an invitation alike, and the Space consumer of this
 * same pending table already confirms all of them.
 */
export type OrgPendingConfirmation =
  | { kind: 'removeAll'; id: string; displayName: string }
  | { kind: 'rejectApplication'; id: string; displayName: string }
  | { kind: 'revokeInvitation'; id: string; displayName: string }
  | { kind: 'revokePlatformInvitation'; id: string; displayName: string };

/**
 * A transient `approving` / `accepting` row stays listed — the admin can see that the
 * answer is being processed — with every action disabled.
 */
const mapApplicationState = (state: string): PendingMembershipState | null => {
  switch (state) {
    case ApplicationState.NEW:
      return 'new';
    case ApplicationState.APPROVING:
      return 'approving';
    case ApplicationState.APPROVED:
      return 'approved';
    case ApplicationState.REJECTED:
      return 'rejected';
    default:
      return null;
  }
};

const mapInvitationState = (state: string): PendingMembershipState | null => {
  switch (state) {
    case InvitationState.INVITED:
      return 'invited';
    case InvitationState.ACCEPTING:
      return 'accepting';
    case InvitationState.ACCEPTED:
      return 'accepted';
    case InvitationState.REJECTED:
      return 'rejected';
    default:
      return null;
  }
};

const mapContributorType = (t: ActorType | undefined): PendingMembershipContributorType =>
  t === ActorType.Organization ? 'organization' : t === ActorType.VirtualContributor ? 'virtualContributor' : 'user';

export type UseOrgAssociatesTabDataResult = {
  associates: OrgAssociateRow[];
  loading: boolean;
  unavailable: boolean;

  canManage: boolean;
  canInvite: boolean;
  inviteDisabledReason?: string;
  updating: boolean;
  onSaveRoles: (id: string, next: { isAssociate: boolean; isAdmin: boolean; isOwner: boolean }) => Promise<void>;
  roleLimitError?: 'limitAdmin' | 'limitOwner' | 'minOwner';
  clearRoleLimitError: () => void;
  pendingConfirmation: OrgPendingConfirmation | null;
  onRequestRemoveAll: (contributorId: string, displayName: string) => void;
  onConfirm: () => Promise<void>;
  onCancelConfirmation: () => void;

  pendingMemberships: PendingMembership[];
  onPendingApprove: (id: string) => void;
  onPendingReject: (id: string) => void;
  onPendingRevoke: (id: string) => void;
  onPendingResend: (id: string) => void;
  /** Ids of the email invitations whose resend request is in flight. */
  resendingIds: ReadonlySet<string>;
  refetchPending: () => void;

  inviteOpen: boolean;
  openInvite: () => void;
  closeInvite: () => void;
};

export const useOrgAssociatesTabData = (organizationId: string): UseOrgAssociatesTabDataResult => {
  const { t } = useTranslation('crd-contributorSettings');
  const { t: tCommon } = useTranslation('crd-common');
  const notifySelfTargetRefusal = () => notify(tCommon(SELF_TARGET_REFUSAL_MESSAGE_KEY), 'error');
  const notify = useNotification();
  const serverErrorMessage = useServerErrorMessage();

  const { native } = useOrganizationContext();
  const members = useV2OrganizationMembersQuery({
    variables: { id: organizationId, first: 100 },
    skip: !organizationId,
  });
  const page = members.data?.members;
  const cursor = page?.pageInfo.endCursor;
  const hasNext = page?.pageInfo.hasNextPage ?? false;
  const [failedCursor, setFailedCursor] = useState<{ id: string; cursor: string | null | undefined }>();
  useEffect(() => {
    if (!organizationId || !hasNext) return;
    if (!cursor) {
      setFailedCursor({ id: organizationId, cursor });
      return;
    }
    void members
      .fetchMore({ variables: { after: cursor } })
      .then(({ data }) => {
        if (
          data.members.pageInfo.hasNextPage &&
          (!data.members.pageInfo.endCursor || data.members.pageInfo.endCursor === cursor)
        ) {
          setFailedCursor({ id: organizationId, cursor });
        }
      })
      .catch(() => setFailedCursor({ id: organizationId, cursor }));
  }, [organizationId, hasNext, cursor]);
  const rosterUnavailable = Boolean(
    members.error || (failedCursor?.id === organizationId && failedCursor.cursor === cursor)
  );
  const subjects = (page?.edges ?? []).map(edge => edge.node).filter(({ actor }) => actor.actorType === 'user');
  const associates: OrgAssociateRow[] = subjects.map(({ actor, roles }) => {
    const location = actor.about?.location as { city?: string; country?: string } | null | undefined;
    return {
      id: actor.id,
      displayName: actor.about?.displayName ?? actor.id,
      avatarUrl: aboutImage(actor.about, 'avatar')?.uri,
      subtitle:
        [location?.city, location?.country].filter(Boolean).join(', ') ||
        ('email' in actor ? (actor.email ?? undefined) : undefined),
      color: pickColorFromId(actor.id),
      isAssociate: roles.includes('associate'),
      isAdmin: roles.includes('admin'),
      isOwner: roles.includes('owner'),
    };
  });

  const reasonText = usePermissionReasonText();
  const privileges = native?.can.privileges;
  const canManage = Boolean(
    privileges?.includes(AuthorizationPrivilege.Grant) ||
      privileges?.includes(AuthorizationPrivilege.PlatformSupportOrgMembership)
  );
  const canInvite = native?.can.invite === true;
  const inviteDisabledReason = reasonText(
    useActionPermission(
      canInvite ? [AuthorizationPrivilege.RolesetEntryRoleInvite] : [],
      [AuthorizationPrivilege.RolesetEntryRoleInvite],
      members.loading
    )
  );
  // Every refusal of a role change is reported here, once: a role limit by its own copy, anything else by one toast.
  const [setRoles, { loading: updating }] = useSetSpaceCommunityRolesMutation({ context: OWN_ERROR_HANDLING });
  const [roleLimitError, setRoleLimitError] = useState<'limitAdmin' | 'limitOwner' | 'minOwner' | undefined>(undefined);
  const [pendingConfirmation, setPendingConfirmation] = useState<OrgPendingConfirmation | null>(null);
  const [inviteOpen, setInviteOpen] = useState(false);

  const saveRoles = async (id: string, roles: string[], removing = false) => {
    try {
      await setRoles({ variables: { space: organizationId, actor: id, roles } });
      await members.refetch().catch(() => undefined);
    } catch (error) {
      const limit = mapRoleLimitError(error);
      if (limit) {
        if (removing) notify(t(`org.associates.errors.${limit}`), 'error');
        else setRoleLimitError(limit);
      } else if (isSelfTargetRefusal(error)) {
        notifySelfTargetRefusal();
      } else {
        notify(
          serverErrorMessage(
            error,
            t(removing ? 'org.associates.editor.removeError' : 'org.associates.errors.generic')
          ),
          'error'
        );
      }
      throw error;
    }
  };

  const onSaveRoles = async (id: string, next: { isAssociate: boolean; isAdmin: boolean; isOwner: boolean }) => {
    const held = subjects.find(({ actor }) => actor.id === id)?.roles;
    if (!held) return;
    const roles = held.filter(role => !['associate', 'admin', 'owner'].includes(role));
    if (next.isAssociate) roles.push('associate');
    if (next.isAdmin) roles.push('admin');
    if (next.isOwner) roles.push('owner');
    await saveRoles(id, roles);
  };

  const onRequestRemoveAll = (contributorId: string, displayName: string) =>
    setPendingConfirmation({ kind: 'removeAll', id: contributorId, displayName });
  const onCancelConfirmation = () => setPendingConfirmation(null);

  const confirmRemoveAll = async (id: string, displayName: string) => {
    try {
      await saveRoles(id, [], true);
      notify(t('org.associates.editor.removeSuccess', { name: displayName }), 'success');
    } catch {
      // The exact-role write already reported the server refusal.
    }
  };

  // ---------- pending applications & invitations ----------
  const {
    applications,
    invitations,
    platformInvitations,
    applicationStateChange,
    deleteInvitation,
    deletePlatformInvitation,
    invitationStateChange,
    resendPlatformInvitation,
    refetch: refetchApplicationsAndInvitations,
    loading: requestsLoading,
    errored: requestsUnavailable,
  } = useRoleSetApplicationsAndInvitations({
    roleSetId: organizationId,
    includeApplications: canManage,
    mutationContext: OWN_ERROR_HANDLING,
  });

  const applicationRows: PendingMembership[] = applications
    .map<PendingMembership | null>(app => {
      const state = mapApplicationState(app.state);
      if (!state) return null;
      return {
        id: app.id,
        type: 'application',
        state,
        contributorType: mapContributorType(app.contributorType),
        displayName: app.actor.profile?.displayName ?? '',
        avatarUrl: app.actor.profile?.avatar?.uri,
        email: app.actor.profile?.email,
        url: app.actor.profile?.url,
        createdDate: app.createdDate ? new Date(app.createdDate).toISOString() : '',
        canApprove: app.nextEvents.includes(ApplicationEvent.APPROVE),
        canReject: app.nextEvents.includes(ApplicationEvent.REJECT),
        // Revoke deletes an INVITATION. An application is dismissed by rejecting
        // it, which is the adjacent control; offering the trash here only fired
        // the invitation mutation with an application id.
        canDelete: false,
        canResend: false,
      };
    })
    .filter((x): x is PendingMembership => x !== null);

  const invitationRows: PendingMembership[] = invitations
    .map<PendingMembership | null>(inv => {
      const state = mapInvitationState(inv.state);
      if (!state) return null;
      return {
        id: inv.id,
        type: 'invitation',
        state,
        contributorType: mapContributorType(inv.contributorType),
        displayName: inv.actor.profile?.displayName ?? '',
        avatarUrl: inv.actor.profile?.avatar?.uri,
        email: inv.actor.profile?.email,
        url: inv.actor.profile?.url,
        createdDate: inv.createdDate ? new Date(inv.createdDate).toISOString() : '',
        canApprove: false,
        canReject: false,
        canDelete: inv.nextEvents.includes(REQUEST_CANCEL_EVENT) || inv.nextEvents.includes(InvitationEvent.ARCHIVE),
        canResend: false,
        offeredRoleLabel: t(`org.associates.pending.offeredRole.${offeredRoleLabelKey(inv.extraRoles)}`),
      };
    })
    .filter((x): x is PendingMembership => x !== null);

  // Invitations sent to an email address that is not yet on the platform. The server lists only
  // the open ones (an address that has since registered is converted to a regular invitation),
  // so there is nothing to filter here.
  const platformInvitationRows: PendingMembership[] = platformInvitations.map(inv => ({
    id: inv.id,
    type: 'platformInvitation',
    state: 'invited',
    contributorType: 'user',
    displayName: inv.email,
    email: inv.email,
    url: undefined,
    createdDate: inv.createdDate ? new Date(inv.createdDate).toISOString() : '',
    canApprove: false,
    canReject: false,
    canDelete: inv.nextEvents?.includes(REQUEST_CANCEL_EVENT) === true,
    canResend: canInvite,
    offeredRoleLabel: t(`org.associates.pending.offeredRole.${offeredRoleLabelKey(inv.roleSetExtraRoles)}`),
  }));

  const pendingMemberships: PendingMembership[] = [...applicationRows, ...invitationRows, ...platformInvitationRows];

  const onPendingApprove = (id: string) => {
    void applicationStateChange(id, ApplicationEvent.APPROVE)
      .then(() => Promise.all([refetchApplicationsAndInvitations(), members.refetch()]))
      .catch(error =>
        isSelfTargetRefusal(error)
          ? notifySelfTargetRefusal()
          : notify(serverErrorMessage(error, t('org.associates.pending.actionError')), 'error')
      );
  };
  const nameOfPendingRow = (id: string) => pendingMemberships.find(m => m.id === id)?.displayName ?? '';

  const onPendingReject = (id: string) =>
    setPendingConfirmation({ kind: 'rejectApplication', id, displayName: nameOfPendingRow(id) });
  const onPendingRevoke = (id: string) => {
    // The row's type decides the mutation: an email invitation is a different record than an
    // invitation to an existing user, and deleting one through the other's mutation fails.
    const kind =
      pendingMemberships.find(m => m.id === id)?.type === 'platformInvitation'
        ? 'revokePlatformInvitation'
        : 'revokeInvitation';
    if (pendingMemberships.find(row => row.id === id)?.canDelete) {
      setPendingConfirmation({ kind, id, displayName: nameOfPendingRow(id) });
    }
  };

  const { onResend: onPendingResend, resendingIds } = useResendPlatformInvitationAction(resendPlatformInvitation);

  const onConfirm = async () => {
    const confirmation = pendingConfirmation;
    if (!confirmation) return;
    setPendingConfirmation(null);
    if (confirmation.kind === 'removeAll') {
      await confirmRemoveAll(confirmation.id, confirmation.displayName);
      return;
    }
    try {
      // Dispatch on what the row IS. `deleteInvitation` on an application id
      // fails server-side, and an unhandled rejection means the admin clicks
      // again and again with nothing on screen changing.
      if (confirmation.kind === 'rejectApplication') {
        await applicationStateChange(confirmation.id, ApplicationEvent.REJECT);
      } else if (confirmation.kind === 'revokePlatformInvitation') {
        await deletePlatformInvitation(confirmation.id);
      } else {
        const invitation = invitations.find(item => item.id === confirmation.id);
        if (invitation?.nextEvents.includes(REQUEST_CANCEL_EVENT)) await deleteInvitation(confirmation.id);
        else if (invitation?.nextEvents.includes(InvitationEvent.ARCHIVE)) {
          await invitationStateChange(confirmation.id, InvitationEvent.ARCHIVE);
        }
      }
      await refetchApplicationsAndInvitations();
    } catch (error) {
      if (isSelfTargetRefusal(error)) notifySelfTargetRefusal();
      else notify(serverErrorMessage(error, t('org.associates.pending.actionError')), 'error');
    }
  };

  return {
    associates,
    loading: members.loading || (hasNext && !rosterUnavailable) || requestsLoading,
    unavailable: rosterUnavailable || requestsUnavailable,
    canManage,
    canInvite,
    inviteDisabledReason,
    updating,
    onSaveRoles,
    roleLimitError,
    clearRoleLimitError: () => setRoleLimitError(undefined),
    pendingConfirmation,
    onRequestRemoveAll,
    onConfirm,
    onCancelConfirmation,
    pendingMemberships,
    onPendingApprove,
    onPendingReject,
    onPendingRevoke,
    onPendingResend,
    resendingIds,
    refetchPending: () =>
      void refetchApplicationsAndInvitations().catch(error =>
        notify(serverErrorMessage(error, t('org.associates.pending.actionError')), 'error')
      ),
    inviteOpen,
    openInvite: () => setInviteOpen(true),
    closeInvite: () => setInviteOpen(false),
  };
};

export default useOrgAssociatesTabData;
