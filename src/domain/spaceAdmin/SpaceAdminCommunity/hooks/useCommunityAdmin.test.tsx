import { ApolloClient, ApolloError, ApolloLink, ApolloProvider, Observable } from '@apollo/client';
import { act, renderHook, waitFor } from '@testing-library/react';
import { GraphQLError } from 'graphql';
import type { PropsWithChildren } from 'react';
import { beforeEach, describe, expect, it, vi } from 'vitest';
import { createV2Cache } from '@/core/apollo/v2/createV2ApolloClient';
import { downloadCsv } from '@/core/utils/csv/downloadCsv';
import { aboutFacetFixture } from '@/domain/common/visual/v2/aboutFacetFixture';
import { useCommunityCsvExport } from '@/main/crdPages/topLevelPages/spaceSettings/community/useCommunityCsvExport';
import { useCommunityTabData } from '@/main/crdPages/topLevelPages/spaceSettings/community/useCommunityTabData';

vi.mock('@/core/utils/csv/downloadCsv', () => ({ downloadCsv: vi.fn() }));
const { handleError } = vi.hoisted(() => ({ handleError: vi.fn() }));
vi.mock('@/core/apollo/hooks/useApolloErrorHandler', () => ({ useApolloErrorHandler: () => handleError }));
vi.mock('@/domain/community/userCurrent/useCurrentUserContext', () => ({
  useCurrentUserContext: () => ({ userModel: undefined }),
}));
vi.mock('@/domain/access/ApplicationsAndInvitations/useResendPlatformInvitationAction', () => ({
  useResendPlatformInvitationAction: () => ({ onResend: vi.fn(), resendingIds: new Set() }),
}));

import useCommunityAdmin from './useCommunityAdmin';

type Reply = Record<string, unknown> | { errors: GraphQLError[] };
type Request = { operationName: string; variables: Record<string, unknown> };

const about = (displayName: string) => ({
  __typename: 'About',
  displayName,
  ...aboutFacetFixture([
    { __typename: 'AboutFacet', namespace: 'profile', name: 'avatar', value: { file_id: displayName } },
  ]),
});
const user = (id: string) => ({
  __typename: 'User',
  id,
  actorType: 'user',
  url: `/user/${id}`,
  about: about(id),
  firstName: `First ${id}`,
  // READ_USER_PII: null for a member whose PII the admin may not read.
  email: id === 'u-1' ? `${id}@example.org` : null,
});
const organization = (id: string) => ({
  __typename: 'Organization',
  id,
  actorType: 'organization',
  url: `/organization/${id}`,
  about: about(id),
});
const agent = (id: string) => ({
  __typename: 'Agent',
  id,
  actorType: 'virtual_contributor',
  url: `/vc/${id}`,
  about: about(id),
});
const membersPage = (members: Array<[Record<string, unknown>, string[]]>, endCursor: string | null) => ({
  members: {
    __typename: 'MemberConnection',
    edges: members.map(([actor, roles]) => ({
      __typename: 'MemberEdge',
      node: { __typename: 'Member', roles, actor },
    })),
    pageInfo: { __typename: 'PageInfo', hasNextPage: endCursor !== null, endCursor },
  },
});
const applicationsPage = (ids: string[], endCursor: string | null) => ({
  requests: {
    __typename: 'MembershipRequestConnection',
    edges: ids.map(id => ({
      __typename: 'MembershipRequestEdge',
      node: {
        __typename: 'MembershipRequest',
        id,
        direction: 'INBOUND',
        state: 'NEW',
        roles: ['member'],
        email: null,
        message: null,
        answers: id === 'app-101' ? [{ question: 'Later question', value: 'Last answer' }] : [],
        createdAt: '2026-01-01T00:00:00Z',
        decidedAt: null,
        availableEvents: [],
        actor: { ...user(id), about: { ...about(id), location: null } },
      },
    })),
    pageInfo: { __typename: 'PageInfo', hasNextPage: endCursor !== null, endCursor },
  },
});
const adminReply = (can: { invite: boolean; manageMembers: boolean }, privileges: string[] = ['ASSIGN']) => ({
  node: {
    __typename: 'Space',
    id: 'space-1',
    entityType: 'space',
    can: { __typename: 'SpaceCan', ...can, privileges },
  },
  rolePolicies: [
    { __typename: 'RolePolicy', role: 'lead', actorType: 'user', minHolders: 0, maxHolders: 2, holders: 1 },
    { __typename: 'RolePolicy', role: 'lead', actorType: 'organization', minHolders: null, maxHolders: 9, holders: 0 },
    { __typename: 'RolePolicy', role: 'member', actorType: 'user', minHolders: null, maxHolders: null, holders: 1 },
  ],
});
const forbidden = { errors: [new GraphQLError('forbidden', { extensions: { code: 'FORBIDDEN' } })] };
const setRolesReply = {
  setRoles: {
    __typename: 'MembershipResult',
    node: { __typename: 'Space', id: 'space-1' },
  },
};

function communityFixture(replies: Record<string, Reply[]>) {
  const requests: Request[] = [];
  const client = new ApolloClient({
    cache: createV2Cache(),
    link: new ApolloLink(
      operation =>
        new Observable(observer => {
          requests.push({ operationName: operation.operationName, variables: operation.variables });
          const pages = replies[operation.operationName];
          const reply = pages
            ? pages.shift()
            : operation.operationName === 'MembershipRequests'
              ? applicationsPage([], null)
              : undefined;
          const timer = setTimeout(() => {
            if (!reply) observer.error(new Error(`Unexpected ${operation.operationName}`));
            else if ('errors' in reply) {
              observer.next(reply as { errors: GraphQLError[] });
              observer.complete();
            } else {
              observer.next({ data: reply });
              observer.complete();
            }
          }, 0);
          return () => clearTimeout(timer);
        })
    ),
  });
  const wrapper = ({ children }: PropsWithChildren) => <ApolloProvider client={client}>{children}</ApolloProvider>;
  const named = (name: string) => requests.filter(r => r.operationName === name);
  return { wrapper, named };
}

function setup(replies: Record<string, Reply[]>) {
  const { wrapper, named } = communityFixture(replies);
  const hook = renderHook(() => useCommunityAdmin({ spaceId: 'space-1', roleSetId: 'rs-1' }), { wrapper });
  return { ...hook, named };
}

const ROSTER: Array<[Record<string, unknown>, string[]]> = [
  [user('u-member'), ['member']],
  [user('u-lead'), ['member', 'lead']],
  [user('u-admin'), ['member', 'admin', 'invitee']],
  [user('u-lead-admin'), ['member', 'lead', 'admin']],
  [organization('o-member'), ['member']],
  [organization('o-lead'), ['member', 'lead']],
  [agent('vc-member'), ['member']],
];

/** Every query the hook issues on mount, plus the refetches a mutation triggers. */
const standardReplies = (extra: Record<string, Reply[]> = {}) => ({
  SpaceCommunityMembers: [membersPage(ROSTER, null), membersPage(ROSTER, null)],
  SpaceCommunityAdmin: [
    adminReply({ invite: true, manageMembers: true }),
    adminReply({ invite: true, manageMembers: true }),
  ],
  ...extra,
});

describe('useCommunityAdmin — roster (Query.members)', () => {
  it('exports complete members, organizations and applications across server pages', async () => {
    const firstMembers: Array<[Record<string, unknown>, string[]]> = Array.from({ length: 99 }, (_, index) => [
      user(`u-${index + 1}`),
      ['member'],
    ]);
    const { wrapper } = communityFixture({
      ...standardReplies(),
      SpaceCommunityMembers: [
        membersPage([...firstMembers, [organization('o-1'), ['member']]], 'members-next'),
        membersPage(
          [
            [user('u-100'), ['member']],
            [organization('o-2'), ['member', 'lead']],
          ],
          null
        ),
      ],
      MembershipRequests: [
        applicationsPage(
          Array.from({ length: 100 }, (_, index) => `app-${index + 1}`),
          'requests-next'
        ),
        applicationsPage(['app-101'], null),
      ],
    });
    const { result } = renderHook(
      () => {
        const community = useCommunityTabData('space-1', 'space-1');
        return useCommunityCsvExport({ ...community, spaceDisplayName: 'Test space' });
      },
      { wrapper }
    );

    expect(result.current.exportDisabled).toBe(true);
    await waitFor(() => expect(result.current.exportDisabled).toBe(false));
    result.current.exportMembers();
    result.current.exportOrganizations();
    result.current.exportApplications();

    const [members, organizations, applications] = vi
      .mocked(downloadCsv)
      .mock.calls.map(([csv]) => csv.trim().split('\r\n'));
    expect(members).toEqual([
      'displayName,email',
      'u-1,u-1@example.org',
      ...Array.from({ length: 99 }, (_, index) => `u-${index + 2},`),
    ]);
    expect(organizations).toEqual([
      'displayName,role,url',
      'o-1,member,/organization/o-1',
      'o-2,lead,/organization/o-2',
    ]);
    expect(applications).toEqual([
      'displayName,email,Later question,createdDate',
      ...Array.from({ length: 100 }, (_, index) => `app-${index + 1},,,2026-01-01T00:00:00.000Z`),
      'app-101,,Last answer,2026-01-01T00:00:00.000Z',
    ]);
  });

  it('reads every members page of the space and splits the roster by actorType', async () => {
    const fixture = setup({
      ...standardReplies(),
      SpaceCommunityMembers: [
        membersPage([[user('u-1'), ['member']]], 'cursor-1'),
        membersPage([[organization('o-1'), ['member', 'lead']]], null),
      ],
    });

    await waitFor(() => expect(fixture.result.current.loading).toBe(false));

    expect(fixture.named('SpaceCommunityMembers').map(r => r.variables)).toEqual([
      { space: 'space-1', first: 100 },
      { space: 'space-1', first: 100, after: 'cursor-1' },
    ]);
    expect(fixture.result.current.userAdmin.members).toEqual([
      expect.objectContaining({
        id: 'u-1',
        displayName: 'u-1',
        avatarUrl: '/api/files/u-1',
        url: '/user/u-1',
        firstName: 'First u-1',
        email: 'u-1@example.org',
        isMember: true,
        isLead: false,
        isAdmin: false,
      }),
    ]);
    expect(fixture.result.current.organizationAdmin.members).toEqual([
      expect.objectContaining({ id: 'o-1', isMember: true, isLead: true }),
    ]);
    expect(fixture.result.current.errored).toBe(false);
  });

  it('maps rolePolicies onto the lead bounds (null max = unbounded, null min = none)', async () => {
    const fixture = setup(standardReplies());
    await waitFor(() => expect(fixture.result.current.loading).toBe(false));

    expect(fixture.named('SpaceCommunityAdmin')[0].variables).toEqual({ space: 'space-1' });
    expect(fixture.result.current.membershipAdmin.leadRoleDefinition).toEqual({
      userPolicy: { minimum: 0, maximum: 2 },
      organizationPolicy: { minimum: 0, maximum: 9 },
    });
    expect(fixture.result.current.membershipAdmin.memberRoleDefinition).toEqual({
      userPolicy: { minimum: 0, maximum: -1 },
      organizationPolicy: { minimum: 0, maximum: -1 },
    });
  });

  it('is errored when the members read fails', async () => {
    const fixture = setup({ ...standardReplies(), SpaceCommunityMembers: [forbidden] });
    await waitFor(() => expect(fixture.result.current.errored).toBe(true));
  });
});

describe('useCommunityAdmin — gates', () => {
  it.each(['ASSIGN', 'ASSIGN_VC_FROM_ACCOUNT'])(
    'enables the add-VC chooser for %s without reading candidates',
    async privilege => {
      const fixture = setup({
        ...standardReplies(),
        SpaceCommunityAdmin: [adminReply({ invite: true, manageMembers: true }, [privilege])],
      });
      await waitFor(() => expect(fixture.result.current.gates.virtualContributorPicker).toBe(true));

      expect(fixture.result.current.gates).toMatchObject({ invite: true, manageMembers: true, loading: false });
      expect(fixture.named('SpaceCommunityCandidates')).toEqual([]);
      expect(fixture.result.current.permissions).toEqual({
        canInvite: true,
        canInviteOrganizations: true,
        canAddVirtualContributors: true,
      });
    }
  );

  it('never probes candidates when no direct VC assignment privilege is served', async () => {
    const fixture = setup({
      ...standardReplies(),
      SpaceCommunityAdmin: [adminReply({ invite: true, manageMembers: true }, ['GRANT'])],
    });
    await waitFor(() => expect(fixture.result.current.gates.virtualContributorPicker).toBe(false));
    expect(fixture.named('SpaceCommunityCandidates')).toEqual([]);
  });
});

describe('useCommunityAdmin — setRoles sends the exact desired role set', () => {
  const cases: Array<{
    name: string;
    act: (admin: ReturnType<typeof useCommunityAdmin>) => Promise<unknown>;
    actor: string;
    roles: string[];
  }> = [
    {
      name: 'lead on',
      act: a => a.userAdmin.onRolesChange('u-member', { isLead: true, isAdmin: false }),
      actor: 'u-member',
      roles: ['member', 'lead'],
    },
    {
      name: 'lead off',
      act: a => a.userAdmin.onRolesChange('u-lead', { isLead: false, isAdmin: false }),
      actor: 'u-lead',
      roles: ['member'],
    },
    {
      name: 'admin on (other roles kept)',
      act: a => a.userAdmin.onRolesChange('u-lead', { isLead: true, isAdmin: true }),
      actor: 'u-lead',
      roles: ['member', 'lead', 'admin'],
    },
    {
      name: 'admin off (a non-community role kept)',
      act: a => a.userAdmin.onRolesChange('u-admin', { isLead: false, isAdmin: false }),
      actor: 'u-admin',
      roles: ['member', 'invitee'],
    },
    {
      // Two writes built from the same roster would undo each other: the admin-off write would
      // send Lead back. Both roles leave in the one write the case asserts below.
      name: 'lead and admin off together',
      act: a => a.userAdmin.onRolesChange('u-lead-admin', { isLead: false, isAdmin: false }),
      actor: 'u-lead-admin',
      roles: ['member'],
    },
    {
      name: 'lead and admin on together',
      act: a => a.userAdmin.onRolesChange('u-member', { isLead: true, isAdmin: true }),
      actor: 'u-member',
      roles: ['member', 'lead', 'admin'],
    },
    { name: 'remove user', act: a => a.userAdmin.onRemove('u-admin'), actor: 'u-admin', roles: [] },
    {
      name: 'organization lead on',
      act: a => a.organizationAdmin.onLeadChange('o-member', true),
      actor: 'o-member',
      roles: ['member', 'lead'],
    },
    {
      name: 'organization lead off',
      act: a => a.organizationAdmin.onLeadChange('o-lead', false),
      actor: 'o-lead',
      roles: ['member'],
    },
    { name: 'remove organization', act: a => a.organizationAdmin.onRemove('o-lead'), actor: 'o-lead', roles: [] },
    { name: 'add VC', act: a => a.virtualContributorAdmin.onAdd('vc-new'), actor: 'vc-new', roles: ['member'] },
    { name: 'remove VC', act: a => a.virtualContributorAdmin.onRemove('vc-member'), actor: 'vc-member', roles: [] },
  ];

  let fixture: ReturnType<typeof setup>;
  beforeEach(() => {
    fixture = setup(standardReplies({ SetSpaceCommunityRoles: [setRolesReply] }));
  });

  for (const testCase of cases) {
    it(testCase.name, async () => {
      await waitFor(() => expect(fixture.result.current.loading).toBe(false));
      let result: unknown;
      await act(async () => {
        result = await testCase.act(fixture.result.current);
      });

      expect(fixture.named('SetSpaceCommunityRoles').map(r => r.variables)).toEqual([
        { space: 'space-1', actor: testCase.actor, roles: testCase.roles },
      ]);
      // The committed result comes back to the caller.
      expect(result).toMatchObject({ node: { id: 'space-1' } });
      // The roster and gates are refreshed from the server after the change.
      expect(fixture.named('SpaceCommunityMembers')).toHaveLength(2);
      expect(fixture.named('SpaceCommunityAdmin')).toHaveLength(2);
    });
  }
});

describe('useCommunityAdmin — a refused setRoles is reported once and still rejects', () => {
  const cases: Array<{
    name: string;
    act: (admin: ReturnType<typeof useCommunityAdmin>) => Promise<unknown>;
  }> = [
    { name: 'role change', act: a => a.organizationAdmin.onLeadChange('o-member', true) },
    { name: 'remove user', act: a => a.userAdmin.onRemove('u-lead') },
    { name: 'remove organization', act: a => a.organizationAdmin.onRemove('o-lead') },
    { name: 'add VC', act: a => a.virtualContributorAdmin.onAdd('vc-new') },
    { name: 'remove VC', act: a => a.virtualContributorAdmin.onRemove('vc-member') },
  ];

  for (const testCase of cases) {
    it(testCase.name, async () => {
      // The refusal as the native server sends it: no data, one error carrying the FORBIDDEN code.
      const fixture = setup(standardReplies({ SetSpaceCommunityRoles: [forbidden] }));
      await waitFor(() => expect(fixture.result.current.loading).toBe(false));
      handleError.mockClear();

      let rejection: unknown;
      await act(async () => {
        rejection = await testCase.act(fixture.result.current).catch((cause: unknown) => cause);
      });

      // The caller still sees the failure, so its dialog stays open.
      expect(rejection).toBeInstanceOf(ApolloError);
      expect(handleError).toHaveBeenCalledTimes(1);
      expect(handleError).toHaveBeenCalledWith(rejection);
      expect((rejection as ApolloError).graphQLErrors.map(error => error.extensions?.code)).toEqual(['FORBIDDEN']);
    });
  }

  it('reports nothing for a committed change', async () => {
    const fixture = setup(standardReplies({ SetSpaceCommunityRoles: [setRolesReply] }));
    await waitFor(() => expect(fixture.result.current.loading).toBe(false));
    handleError.mockClear();

    await act(async () => {
      await fixture.result.current.organizationAdmin.onLeadChange('o-member', true);
    });

    expect(handleError).not.toHaveBeenCalled();
  });
});
