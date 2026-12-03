import { expect, test } from 'vitest';
import { SpaceStatus, type V2OrganizationMembershipsTabQuery } from '@/core/apollo/generated-v2/graphql-schema';
import { filterMemberships } from '../../../../userPages/settings/membership/userMembershipMapper';
import { mapOrgMembershipRows } from '../orgMembershipMapper';

const space = (id: string, displayName: string, depth = 0, parent?: { id: string }) => ({
  id,
  status: SpaceStatus.Active,
  depth,
  isContentPublic: true,
  url: `/space/${id}`,
  parent,
  about: { displayName, avatar: [{ namespace: 'profile', name: 'avatar', value: { file_id: id } }] },
  leads: [{ id: 'lead', about: { displayName: 'Ada' }, url: '/user/ada' }],
});

test('maps the native lead and member lists, including subspace faces and their own IDs', () => {
  const data = {
    node: {
      __typename: 'Organization',
      id: 'org-1',
      spacesLed: [space('root', 'Garden Space')],
      spacesMemberOf: [
        space('sub', 'Garden Patch', 1, { id: 'root' }),
        { ...space('archive', 'Archived'), status: SpaceStatus.Archived },
      ],
    },
  } as V2OrganizationMembershipsTabQuery;
  const rows = mapOrgMembershipRows(data);
  expect(rows.map(row => [row.spaceId, row.type, row.role])).toEqual([
    ['root', 'Space', 'Lead'],
    ['sub', 'Subspace', 'Member'],
  ]);
  expect(rows[1]).toMatchObject({
    avatarUrl: '/api/files/sub',
    leadUsers: [{ id: 'lead', displayName: 'Ada', profileUrl: '/user/ada' }],
  });
  expect(filterMemberships(rows, 'GARDEN', 'subspaces')).toEqual([rows[1]]);
  expect(mapOrgMembershipRows(undefined)).toEqual([]);
});
