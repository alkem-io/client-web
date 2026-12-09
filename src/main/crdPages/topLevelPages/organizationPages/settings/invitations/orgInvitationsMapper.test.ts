import { expect, test } from 'vitest';
import { RequestState, type V2PendingMembershipsQuery } from '@/core/apollo/generated-v2/graphql-schema';
import { mapOrgInvitations } from './orgInvitationsMapper';

type Invitation = V2PendingMembershipsQuery['viewer']['pendingInvitations'][number];

const fixture = (patch: Partial<Invitation> = {}): Invitation => ({
  id: 'invite-1',
  state: RequestState.Invited,
  createdAt: '2026-01-01T10:00:00Z',
  message: 'Welcome!',
  roles: ['member', 'lead'],
  availableEvents: ['accept', 'reject'],
  resource: { __typename: 'Space', id: 'sub', entityType: 'space' },
  actor: { id: 'org-1', actorType: 'organization' },
  createdBy: { id: 'admin', about: { displayName: 'Ada' } },
  wouldJoin: [
    { displayName: 'Green Energy', url: '/space/green-energy' },
    { displayName: 'Research', url: '/space/green-energy/research' },
  ],
  ...patch,
});
const payload = (...pendingInvitations: Invitation[]): V2PendingMembershipsQuery => ({
  viewer: { id: 'viewer', pendingInvitations, pendingApplications: [] },
});

test('only space invitations addressed to this organization are shown', () => {
  expect(
    mapOrgInvitations(
      payload(
        fixture(),
        fixture({ actor: { id: 'other-org', actorType: 'organization' } }),
        fixture({ actor: { id: 'user', actorType: 'user' } }),
        fixture({
          resource: { __typename: 'Organization', id: 'other', entityType: 'organization', about: { avatar: [] } },
        }),
        fixture({ state: RequestState.Accepted })
      ),
      'org-1'
    )
  ).toHaveLength(1);
});

test('uses the server join path and offered roles when the target face is unreadable', () => {
  expect(mapOrgInvitations(payload(fixture({ space: null })), 'org-1')[0]).toMatchObject({
    role: 'memberLead',
    canAccept: true,
    canDecline: true,
    spaceDisplayName: 'Research',
    spaceUrl: '/space/green-energy/research',
    invitedBy: 'Ada',
    spacesToJoin: [{ displayName: 'Green Energy' }, { displayName: 'Research' }],
  });
});

test('only the viewer-specific events allow a response', () => {
  expect(mapOrgInvitations(payload(fixture({ availableEvents: [], roles: ['member'] })), 'org-1')[0]).toMatchObject({
    canAccept: false,
    canDecline: false,
    role: 'member',
  });
});
