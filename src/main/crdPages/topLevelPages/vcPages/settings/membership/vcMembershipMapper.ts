import type { V2VcMembershipsQuery } from '@/core/apollo/generated-v2/graphql-schema';
import type {
  VcMembershipRow,
  VcPendingInvitationRow,
} from '@/crd/components/virtualContributor/settings/VCMembershipTabView.types';
import { pickColorFromId } from '@/crd/lib/pickColorFromId';
import { aboutImage } from '@/domain/common/visual/v2/aboutImage';

export const mapVcMembershipsToRows = (data: V2VcMembershipsQuery | undefined): VcMembershipRow[] => {
  const node = data?.node;
  if (node?.entityType !== 'virtual_contributor' || !('memberships' in node)) return [];
  return node.memberships.map(({ space }) => ({
    id: space.id,
    spaceId: space.id,
    displayName: space.about.displayName ?? '',
    type: space.depth === 0 ? 'space' : 'subspace',
    tagline: space.about.tagline ?? undefined,
    spaceUrl: space.url ?? undefined,
    bannerUrl: aboutImage(space.about, 'card')?.uri,
    color: pickColorFromId(space.id),
  }));
};

export const mapVcPendingInvitationsToRows = (
  data: V2VcMembershipsQuery | undefined,
  vcId: string | undefined
): VcPendingInvitationRow[] => {
  if (!vcId) return [];
  return (data?.viewer?.pendingInvitations ?? [])
    .filter(invitation => invitation.actor?.id === vcId && invitation.actor.actorType === 'virtual_contributor')
    .map(invitation => ({
      id: invitation.id,
      spaceDisplayName: invitation.space?.about.displayName ?? invitation.wouldJoin?.at(-1)?.displayName ?? '',
      spacesToJoin: invitation.wouldJoin ?? [],
      canAccept: invitation.availableEvents.includes('accept'),
      canDecline: invitation.availableEvents.includes('reject'),
      bannerUrl: aboutImage(invitation.space?.about, 'card')?.uri,
      color: pickColorFromId(invitation.space?.id ?? invitation.resource.id),
      welcomeMessage: invitation.message ?? undefined,
    }));
};
