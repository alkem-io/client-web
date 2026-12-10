import type { SpaceLevel } from '@/core/apollo/generated/graphql-schema';
import { useV2PendingMembershipsQuery } from '@/core/apollo/generated-v2/apollo-hooks';
import type { V2PendingMembershipRequestFragment } from '@/core/apollo/generated-v2/graphql-schema';
import { useReportedQueryError } from '@/core/apollo/hooks/useReportedQueryError';
import { useCurrentUserContext } from '@/domain/community/userCurrent/useCurrentUserContext';
import type { SpaceAboutLightModel } from '@/domain/space/about/model/spaceAboutLight.model';
import type { PendingInvitationItem } from '../user/models/PendingInvitationItem';

export interface SpaceDetails {
  id: string;
  about: SpaceAboutLightModel;
  level: SpaceLevel;
}

export interface InvitationWithMeta extends Omit<PendingInvitationItem, 'space'> {
  userDisplayName: string | undefined;
  space: SpaceDetails;
}

export type PendingMembershipRequest = V2PendingMembershipRequestFragment;

interface UsePendingMembershipsProvided {
  /** Space invitations this viewer may act on: their own and those addressed to their organizations and VCs. */
  invitations: PendingMembershipRequest[] | undefined;
  /** The viewer's own pending Space applications. */
  applications: PendingMembershipRequest[] | undefined;
  /** The user's own pending organization invitations (062) — never mixed into `invitations`, which stays Space-only. */
  orgInvitations: PendingMembershipRequest[] | undefined;
  /** The user's own pending organization applications (062) — never mixed into `applications`, which stays Space-only. */
  orgApplications: PendingMembershipRequest[] | undefined;
  loading: boolean;
}

type PendingMembershipsProps = {
  skip: boolean;
  fetchPolicy?: 'cache-and-network';
};

const ofResource = (requests: PendingMembershipRequest[] | undefined, entityType: string) =>
  requests?.filter(request => request.resource.entityType === entityType);

/**
 * Viewer.pendingInvitations / Viewer.pendingApplications (screens-dispositions.tsv:10985-10986, :17683): one
 * MembershipRequest list each, split by the requested resource's entity type into the Space and organization sections.
 */
export const usePendingMemberships = ({
  skip = false,
  fetchPolicy,
}: PendingMembershipsProps): UsePendingMembershipsProvided => {
  const { isAuthenticated } = useCurrentUserContext();
  const { data, loading, error } = useV2PendingMembershipsQuery({
    skip: !isAuthenticated || skip,
    fetchPolicy,
  });
  useReportedQueryError(error);

  return {
    invitations: ofResource(data?.viewer.pendingInvitations, 'space'),
    applications: ofResource(data?.viewer.pendingApplications, 'space'),
    orgInvitations: ofResource(data?.viewer.pendingInvitations, 'organization'),
    orgApplications: ofResource(data?.viewer.pendingApplications, 'organization'),
    loading,
  };
};
