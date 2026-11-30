import { useState } from 'react';
import { ActorType, RoleName } from '@/core/apollo/generated/graphql-schema';
import type {
  PendingMembership,
  PendingMembershipContributorType,
  PendingMembershipState,
  PendingMembershipType,
} from '@/crd/components/space/settings/PendingMembershipsTable';
import type {
  CommunityMember,
  CommunityOrg,
  CommunityVC,
} from '@/crd/components/space/settings/SpaceSettingsCommunityView';
import { useResendPlatformInvitationAction } from '@/domain/access/ApplicationsAndInvitations/useResendPlatformInvitationAction';
import { REQUEST_CANCEL_EVENT } from '@/domain/access/ApplicationsAndInvitations/useRoleSetApplicationsAndInvitations';
import type { ApplicationModel } from '@/domain/access/model/ApplicationModel';
import {
  ApplicationEvent,
  ApplicationState,
  InvitationEvent,
  InvitationState,
} from '@/domain/community/invitations/InvitationApplicationConstants';
import { useCurrentUserContext } from '@/domain/community/userCurrent/useCurrentUserContext';
import useCommunityAdmin, {
  type CommunityGates,
} from '@/domain/spaceAdmin/SpaceAdminCommunity/hooks/useCommunityAdmin';
import useCommunityPolicyChecker from '@/domain/spaceAdmin/SpaceAdminCommunity/hooks/useCommunityPolicyChecker';

export type CommunityPendingRemoval =
  | { kind: 'user'; id: string; name: string }
  | { kind: 'organization'; id: string; name: string }
  | { kind: 'virtualContributor'; id: string; name: string }
  | { kind: 'applicationReject'; id: string; name: string }
  | { kind: 'organizationInvitationRevoke'; id: string; name: string }
  | {
      kind: 'pendingDelete';
      id: string;
      name: string;
      membershipType: PendingMembershipType;
      state: PendingMembershipState;
    };

/** A pending organization invitation shown in the Member Organisations section (T009). */
export type PendingOrganizationInvitationRow = {
  id: string;
  organizationDisplayName: string;
  organizationUrl?: string;
  /** Whether the invitation also offers the Lead role, alongside the always-granted Member role. */
  role: 'member' | 'memberLead';
  createdDate: string;
  canRevoke: boolean;
};

export type UseCommunityTabDataResult = {
  members: CommunityMember[];
  applications: ApplicationModel[];
  pendingMemberships: PendingMembership[];
  organizations: CommunityOrg[];
  virtualContributors: CommunityVC[];
  pendingOrganizationInvitations: PendingOrganizationInvitationRow[];
  onOrgInvitationRevoke: (id: string) => void;
  permissions: {
    canInvite: boolean;
    canInviteOrganizations: boolean;
    canAddVirtualContributors: boolean;
  };
  /**
   * The native verdicts (SpaceCan.invite / SpaceCan.manageMembers / the add-VC picker) plus their
   * loading flag, forwarded so the page can derive per-control gating that distinguishes
   * checking / denied / unverifiable.
   */
  gates: CommunityGates;
  /**
   * Aggregate lead-role policy: derived from `leadRoleDefinition.{user,organization}Policy`
   * and the current count of leads. Per-user disabled state is `(!canAddLead && !row.isLead) ||
   * (!canRemoveLead && row.isLead)` — mirrors the legacy `CommunityMemberSettingsDialog`.
   */
  leadPolicy: {
    canAddLeadUser: boolean;
    canRemoveLeadUser: boolean;
    canAddLeadOrganization: boolean;
    canRemoveLeadOrganization: boolean;
  };
  onUserRemove: (id: string) => void;
  onUserLeadChange: (id: string, isLead: boolean) => Promise<unknown>;
  onUserAdminChange: (id: string, isAdmin: boolean) => Promise<unknown>;
  onOrgRemove: (id: string) => void;
  onOrgLeadChange: (id: string, isLead: boolean) => Promise<unknown>;
  onVCRemove: (id: string) => void;
  /** First name lookup used by the Member settings dialog's removal warning copy. */
  getMemberFirstName: (id: string) => string | undefined;
  /** The current viewer's user id (when authenticated) — used to hide self-remove affordances. */
  viewerId: string | undefined;
  onPendingApprove: (id: string) => void;
  onPendingReject: (id: string) => void;
  onPendingDelete: (id: string) => void;
  onPendingResend: (id: string) => void;
  /** Ids of the email invitations whose resend request is in flight. */
  resendingIds: ReadonlySet<string>;
  loading: boolean;
  errored: boolean;
  pendingRemoval: CommunityPendingRemoval | null;
  confirmRemoval: () => Promise<void>;
  cancelRemoval: () => void;
  _adminRef: ReturnType<typeof useCommunityAdmin>;
};

// Pass the raw ISO date through to the CRD layer; the table formats the
// display string and the tooltip timestamp itself (locale-aware, via date-fns).
export const toIsoString = (d: Date | string | undefined | null): string => {
  if (!d) return '';
  if (d instanceof Date) return d.toISOString();
  return String(d);
};

const mapActorType = (t: ActorType | undefined): PendingMembershipContributorType => {
  if (t === ActorType.Organization) return 'organization';
  if (t === ActorType.VirtualContributor) return 'virtualContributor';
  return 'user';
};

// A transient `approving` / `accepting` row stays listed — the admin sees the answer is
// being processed — with no action but a (disabled) View (spec 045 FR-012a).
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

// An organization invitation is "open" while it is still awaiting the
// organization's answer — 'invited' (actionable) plus the brief in-flight
// 'accepting'. Only those are moved out of the generic pending-memberships
// table into the dedicated Member Organisations > Pending invitations section.
// A RESOLVED one (accepted / rejected) stays in the generic table: the row is
// never deleted server-side, so excluding every state would leave a declined
// organization invitation invisible AND undeletable, while the identical user
// invitation stays listed and removable.
const isOpenOrganizationInvitation = (invitation: { contributorType: ActorType; state: string }) =>
  invitation.contributorType === ActorType.Organization &&
  (invitation.state === InvitationState.INVITED || invitation.state === InvitationState.ACCEPTING);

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

export function useCommunityTabData(spaceId: string, roleSetId: string): UseCommunityTabDataResult {
  const community = useCommunityAdmin({ spaceId, roleSetId });
  const { userModel } = useCurrentUserContext();
  const [pendingRemoval, setPendingRemoval] = useState<CommunityPendingRemoval | null>(null);

  const members: CommunityMember[] = community.userAdmin.members.map(u => {
    // Show every role the user actually holds — Admin AND Lead together when
    // both apply, instead of the previous Admin-wins-over-Lead picking. Member
    // is the implicit baseline shown only when the user holds no other role.
    const heldRoles: string[] = [];
    if (u.isAdmin) heldRoles.push('Admin');
    if (u.isLead) heldRoles.push('Lead');
    const roleLabel = heldRoles.length > 0 ? heldRoles.join(', ') : 'Member';
    return {
      id: u.id,
      displayName: u.displayName,
      email: u.email,
      avatarUrl: u.avatarUrl,
      url: u.url,
      roleLabel,
      isLead: u.isLead,
      isAdmin: u.isAdmin,
      joinedDate: '',
    };
  });

  const userLeadPolicy = useCommunityPolicyChecker(
    community.membershipAdmin.memberRoleDefinition,
    community.membershipAdmin.leadRoleDefinition,
    community.userAdmin.members
  );
  const orgLeadPolicy = useCommunityPolicyChecker(
    community.membershipAdmin.memberRoleDefinition,
    community.membershipAdmin.leadRoleDefinition,
    community.organizationAdmin.members
  );
  const leadPolicy = {
    canAddLeadUser: userLeadPolicy.canAddLeadUser,
    canRemoveLeadUser: userLeadPolicy.canRemoveLeadUser,
    canAddLeadOrganization: orgLeadPolicy.canAddLeadOrganization,
    canRemoveLeadOrganization: orgLeadPolicy.canRemoveLeadOrganization,
  };

  const applicationMemberships: PendingMembership[] = community.membershipAdmin.applications
    .map<PendingMembership | null>(app => {
      const state = mapApplicationState(app.state);
      if (!state) return null;
      return {
        id: app.id,
        type: 'application' as const,
        state,
        contributorType: mapActorType(app.contributorType),
        displayName: app.actor.profile?.displayName ?? '',
        avatarUrl: app.actor.profile?.avatar?.uri,
        email: app.actor.profile?.email,
        url: app.actor.profile?.url,
        createdDate: toIsoString(app.createdDate),
        // The request's own viewer-specific events (MembershipRequest.availableEvents) gate each action.
        canApprove: state === 'new' && app.nextEvents.includes(ApplicationEvent.APPROVE),
        canReject: state === 'new' && app.nextEvents.includes(ApplicationEvent.REJECT),
        // Deleting a new application rejects then archives it; a rejected one is archived.
        canDelete:
          (state === 'new' && app.nextEvents.includes(ApplicationEvent.REJECT)) ||
          (state === 'rejected' && app.nextEvents.includes(ApplicationEvent.ARCHIVE)),
        canResend: false,
      };
    })
    .filter((x): x is PendingMembership => x !== null);

  // Open organization invitations get their own section (Member Organisations →
  // Pending invitations), not the generic pending-memberships table — excluded
  // here. Resolved ones fall through and are listed (rejected ones deletable) exactly
  // like a resolved user invitation.
  const invitationMemberships: PendingMembership[] = community.membershipAdmin.invitations
    .filter(inv => !isOpenOrganizationInvitation(inv))
    .map<PendingMembership | null>(inv => {
      const state = mapInvitationState(inv.state);
      if (!state) return null;
      return {
        id: inv.id,
        type: 'invitation' as const,
        state,
        contributorType: mapActorType(inv.contributorType),
        displayName: inv.actor.profile?.displayName ?? '',
        avatarUrl: inv.actor.profile?.avatar?.uri,
        email: inv.actor.profile?.email,
        url: inv.actor.profile?.url,
        createdDate: toIsoString(inv.createdDate),
        canApprove: false,
        canReject: false,
        // An open invitation is revoked (CANCEL); a declined one is archived. An accepted one stays.
        canDelete:
          (state === 'invited' && inv.nextEvents.includes(REQUEST_CANCEL_EVENT)) ||
          (state === 'rejected' && inv.nextEvents.includes(InvitationEvent.ARCHIVE)),
        canResend: false,
      };
    })
    .filter((x): x is PendingMembership => x !== null);

  const pendingOrganizationInvitations: PendingOrganizationInvitationRow[] = community.membershipAdmin.invitations
    .filter(isOpenOrganizationInvitation)
    .map(inv => ({
      id: inv.id,
      organizationDisplayName: inv.actor.profile?.displayName ?? '',
      organizationUrl: inv.actor.profile?.url,
      role: inv.extraRoles.includes(RoleName.Lead) ? ('memberLead' as const) : ('member' as const),
      createdDate: toIsoString(inv.createdDate),
      canRevoke: inv.state === InvitationState.INVITED && inv.nextEvents.includes(REQUEST_CANCEL_EVENT),
    }));

  // Revoking a pending organization invitation is destructive — the organization's
  // admins were already emailed about it — so it goes through the same
  // ConfirmationDialog every other removal on this page uses, never straight to the
  // mutation (CRD rule 9, "All Deletions Must Be Confirmed").
  const onOrgInvitationRevoke = (id: string) => {
    const target = pendingOrganizationInvitations.find(invitation => invitation.id === id);
    if (!target?.canRevoke) return;
    setPendingRemoval({
      kind: 'organizationInvitationRevoke',
      id,
      name: target.organizationDisplayName,
    });
  };

  const platformInvitationMemberships: PendingMembership[] = community.membershipAdmin.platformInvitations.map(inv => ({
    id: inv.id,
    type: 'platformInvitation' as const,
    state: 'invited' as const,
    contributorType: 'user' as const,
    displayName: inv.email,
    email: inv.email,
    url: undefined,
    createdDate: toIsoString(inv.createdDate),
    canApprove: false,
    canReject: false,
    canDelete: true,
    canResend: true,
  }));

  const pendingMemberships: PendingMembership[] = [
    ...applicationMemberships,
    ...invitationMemberships,
    ...platformInvitationMemberships,
  ];

  const organizations: CommunityOrg[] = community.organizationAdmin.members.map(o => ({
    id: o.id,
    displayName: o.displayName,
    avatarUrl: o.avatarUrl,
    url: o.url,
    isMember: o.isMember,
    isLead: o.isLead,
  }));

  const virtualContributors: CommunityVC[] = community.virtualContributorAdmin.members.map(vc => ({
    id: vc.id,
    displayName: vc.displayName,
    url: vc.url,
  }));

  const findName = (list: { id: string; displayName: string }[], id: string) =>
    list.find(item => item.id === id)?.displayName ?? '';
  const findPending = (id: string) => pendingMemberships.find(item => item.id === id);

  const onUserRemove = (id: string) => {
    setPendingRemoval({ kind: 'user', id, name: findName(members, id) });
  };
  const onOrgRemove = (id: string) => {
    setPendingRemoval({ kind: 'organization', id, name: findName(organizations, id) });
  };
  const onVCRemove = (id: string) => {
    setPendingRemoval({ kind: 'virtualContributor', id, name: findName(virtualContributors, id) });
  };

  const onPendingApprove = (id: string) => {
    const item = findPending(id);
    if (item?.type === 'application' && item.state === 'new') {
      void community.membershipAdmin.onApplicationStateChange(id, ApplicationEvent.APPROVE);
    }
  };
  const onPendingReject = (id: string) => {
    const item = findPending(id);
    if (item?.type === 'application' && item.state === 'new') {
      setPendingRemoval({ kind: 'applicationReject', id, name: item.displayName });
    }
  };
  const onPendingDelete = (id: string) => {
    const item = findPending(id);
    if (!item || !item.canDelete) return;
    setPendingRemoval({
      kind: 'pendingDelete',
      id,
      name: item.displayName,
      membershipType: item.type,
      state: item.state,
    });
  };

  const { onResend: onPendingResend, resendingIds } = useResendPlatformInvitationAction(
    community.membershipAdmin.onResendPlatformInvitation
  );

  const cancelRemoval = () => setPendingRemoval(null);

  const confirmRemoval = async () => {
    if (!pendingRemoval) return;
    const target = pendingRemoval;
    setPendingRemoval(null);
    switch (target.kind) {
      // Removing a user or organization from the community strips every role it holds on
      // the space: one `setRoles` with the empty set (role-assign-remove,
      // community-roles-screens.tsv:184), replacing the client ADMIN → LEAD → MEMBER cascade.
      case 'user':
        await community.userAdmin.onRemove(target.id);
        return;
      case 'organization':
        await community.organizationAdmin.onRemove(target.id);
        return;
      case 'virtualContributor':
        await community.virtualContributorAdmin.onRemove(target.id);
        return;
      case 'applicationReject':
        await community.membershipAdmin.onApplicationStateChange(target.id, ApplicationEvent.REJECT);
        return;
      case 'organizationInvitationRevoke':
        await community.membershipAdmin.onDeleteInvitation(target.id);
        return;
      case 'pendingDelete':
        if (target.membershipType === 'application') {
          if (target.state === 'new') {
            await community.membershipAdmin.onApplicationStateChange(target.id, ApplicationEvent.REJECT);
            await community.membershipAdmin.onApplicationStateChange(target.id, ApplicationEvent.ARCHIVE);
          } else if (target.state === 'rejected') {
            await community.membershipAdmin.onApplicationStateChange(target.id, ApplicationEvent.ARCHIVE);
          }
        } else if (target.membershipType === 'invitation') {
          if (target.state === 'invited') {
            await community.membershipAdmin.onDeleteInvitation(target.id);
          } else {
            await community.membershipAdmin.onInvitationStateChange(target.id, InvitationEvent.ARCHIVE);
          }
        } else if (target.membershipType === 'platformInvitation') {
          await community.membershipAdmin.onDeletePlatformInvitation(target.id);
        }
        return;
    }
  };

  const onUserLeadChange = (id: string, isLead: boolean) => community.userAdmin.onLeadChange(id, isLead);
  const onUserAdminChange = (id: string, isAdmin: boolean) => community.userAdmin.onAuthorizationChange(id, isAdmin);
  const onOrgLeadChange = (id: string, isLead: boolean) => community.organizationAdmin.onLeadChange(id, isLead);

  const getMemberFirstName = (id: string): string | undefined =>
    community.userAdmin.members.find(u => u.id === id)?.firstName;

  return {
    members,
    applications: community.membershipAdmin.applications,
    pendingMemberships,
    organizations,
    virtualContributors,
    pendingOrganizationInvitations,
    onOrgInvitationRevoke,
    permissions: community.permissions,
    gates: community.gates,
    leadPolicy,
    onUserRemove,
    onUserLeadChange,
    onUserAdminChange,
    onOrgRemove,
    onOrgLeadChange,
    onVCRemove,
    onPendingApprove,
    onPendingReject,
    onPendingDelete,
    onPendingResend,
    resendingIds,
    getMemberFirstName,
    viewerId: userModel?.id,
    loading: community.loading,
    errored: community.errored,
    pendingRemoval,
    confirmRemoval,
    cancelRemoval,
    _adminRef: community,
  };
}
