import { SpaceStatus, type V2OrganizationMembershipsTabQuery } from '@/core/apollo/generated-v2/graphql-schema';
import { mapNativeMembershipRows } from '../../../userPages/settings/membership/userMembershipMapper';

export function mapOrgMembershipRows(data: V2OrganizationMembershipsTabQuery | undefined) {
  const org = data?.node;
  if (org?.__typename !== 'Organization') return [];
  return mapNativeMembershipRows(
    [
      ...org.spacesLed.map(space => ({ space, roles: ['lead'] })),
      ...org.spacesMemberOf.map(space => ({ space, roles: ['member'] })),
    ].filter(({ space }) => space.status !== SpaceStatus.Archived)
  );
}
