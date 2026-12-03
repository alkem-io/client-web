import { RequestState, type V2PendingMembershipsQuery } from '@/core/apollo/generated-v2/graphql-schema';
import { InvitationEvent } from '@/domain/community/invitations/InvitationApplicationConstants';

export type OrgPendingInvitationRow = {
  id: string;
  spaceDisplayName: string;
  spaceUrl: string;
  invitedBy: string | null;
  createdDate: string;
  /** Whether the invitation also offers the Lead role, alongside the always-granted Member role. */
  role: 'member' | 'memberLead';
  welcomeMessage?: string;
  /** Root → target, target last (D7) — every Space the organization joins on accept. */
  spacesToJoin: { displayName: string; url: string }[];
  /** Actions are only offered while the invitation is still `invited` (`nextEvents` contains `ACCEPT`). */
  canAct: boolean;
};

export function mapOrgInvitations(
  data: V2PendingMembershipsQuery | undefined,
  organizationId: string | undefined
): OrgPendingInvitationRow[] {
  if (!organizationId) return [];
  return (data?.viewer.pendingInvitations ?? []).flatMap(invitation => {
    if (
      invitation.actor?.id !== organizationId ||
      invitation.actor.actorType !== 'organization' ||
      invitation.resource.entityType !== 'space' ||
      (invitation.state !== RequestState.Invited && invitation.state !== RequestState.Accepting)
    )
      return [];

    const target = invitation.wouldJoin?.at(-1);
    return [
      {
        id: invitation.id,
        spaceDisplayName: invitation.space?.about.displayName ?? target?.displayName ?? '',
        spaceUrl: invitation.space?.url ?? target?.url ?? '',
        invitedBy: invitation.createdBy?.about?.displayName ?? null,
        createdDate: String(invitation.createdAt),
        role: invitation.roles.includes('lead') ? 'memberLead' : 'member',
        welcomeMessage: invitation.message ?? undefined,
        spacesToJoin: invitation.wouldJoin ?? [],
        canAct: invitation.availableEvents.includes(InvitationEvent.ACCEPT),
      },
    ];
  });
}
