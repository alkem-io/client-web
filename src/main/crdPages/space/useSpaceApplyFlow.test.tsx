import { ApolloClient, ApolloLink, ApolloProvider, Observable } from '@apollo/client';
import { act, fireEvent, render, renderHook, screen, waitFor } from '@testing-library/react';
import { type DocumentNode, Kind, visit } from 'graphql';
import type { PropsWithChildren } from 'react';
import { MemoryRouter } from 'react-router-dom';
import { describe, expect, test, vi } from 'vitest';
import {
  RespondToMembershipRequestDocument,
  SpacePageDocument,
  V2PendingMembershipsDocument,
} from '@/core/apollo/generated-v2/apollo-hooks';
import { createV2Cache } from '@/core/apollo/v2/createV2ApolloClient';
import { memberContext, memberFoundationTestData } from '@/core/foundation/foundationTestData';
import { NativeFoundationContext } from '@/core/foundation/NativeFoundationProvider';
import { GlobalStateProvider } from '@/core/state/GlobalStateProvider';
import { SpaceAboutApplyButton } from '@/crd/components/space/SpaceAboutApplyButton';
import { aboutFacetFixture } from '@/domain/common/visual/v2/aboutFacetFixture';
import { spacePageVariables } from '@/domain/space/hooks/useSpacePage';
import { useSpaceApplyFlow } from './useSpaceApplyFlow';

const { notify } = vi.hoisted(() => ({ notify: vi.fn() }));
vi.mock('@/core/ui/notifications/useNotification', () => ({ useNotification: () => notify }));
vi.mock('react-i18next', () => ({
  useTranslation: () => ({ t: (key: string) => key, i18n: { language: 'en' } }),
  Trans: ({ values }: { values?: Record<string, string> }) => <span>{values?.user}</span>,
}));
vi.mock('@/main/routing/urlResolver/native/useNativeRouteSpace', () => ({
  useNativeRouteSpace: () => ({
    ancestors: [{ id: 'parent', depth: 0, url: '/parent', about: { displayName: 'Parent space' } }],
  }),
}));

const flags = (enabled: string[]) =>
  Object.fromEntries(
    ['read', 'update', 'delete', 'archive', 'createPost', 'createEvent', 'createSubspace', 'createDocument', 'invite']
      .concat(['manageMembers', 'manageTemplates', 'upload', 'readActivity', 'saveAsTemplate', 'join', 'apply'])
      .map(flag => [flag, enabled.includes(flag)])
  );
const node = (status: string, can: string[], parentStatus: string, parentCan: string[], extra = {}) => ({
  __typename: 'Space',
  id: 'space',
  entityType: 'space',
  handle: 'space',
  url: '/parent/challenges/space',
  depth: 1,
  status: 'ACTIVE',
  createdAt: '2026-01-01T00:00:00Z',
  tags: [],
  isContentPublic: true,
  settings: null,
  videoCallUrl: null,
  memberCount: null,
  storage: null,
  about: {
    __typename: 'About',
    displayName: 'Child space',
    tagline: null,
    description: null,
    location: null,
    ...aboutFacetFixture(),
  },
  links: [],
  classifications: [],
  guidelines: null,
  applicationForm: null,
  host: null,
  leads: [],
  stages: [],
  currentStage: null,
  membership: { __typename: 'Membership', status },
  parent: {
    __typename: 'Space',
    id: 'parent',
    url: '/parent',
    can: { __typename: 'SpaceCan', ...flags(parentCan) },
    membership: { __typename: 'Membership', status: parentStatus },
  },
  entitlements: [],
  can: { __typename: 'SpaceCan', ...flags(can) },
  ...extra,
});

const invitation = (id: string, actorId: string, inviter: string, availableEvents: string[] = []) => ({
  __typename: 'MembershipRequest',
  id,
  state: 'INVITED',
  createdAt: '2026-11-20T10:00:00Z',
  message: 'Join us!',
  roles: [],
  availableEvents,
  wouldJoin: [],
  language: null,
  resource: { __typename: 'Space', id: 'space', entityType: 'space' },
  space: {
    __typename: 'Space',
    id: 'space',
    url: '/parent/challenges/space',
    depth: 1,
    tags: [],
    about: { __typename: 'About', displayName: 'Child space', tagline: null, avatar: [], card: [] },
  },
  actor: { __typename: 'User', id: actorId, actorType: 'user', about: { __typename: 'About', displayName: 'Invitee' } },
  createdBy: { __typename: 'User', id: `inviter-of-${id}`, about: { __typename: 'About', displayName: inviter } },
});
// The list also carries invitations of the organizations and VCs the viewer administers; only their own counts here.
const pendingMemberships = {
  viewer: {
    __typename: 'Viewer',
    id: memberContext.effective,
    pendingInvitations: [
      invitation('request-org', 'organization-1', 'Other Inviter'),
      invitation('request-1', memberContext.effective, 'Inviter Name'),
    ],
    pendingApplications: [],
  },
};

// The server's gate (server-go field_gate.go): a viewer with READ_META only is admitted to a space's `membership` by
// node(id) when exactly `status` is selected, and gets null for the whole field otherwise. Its route read (`resolve`),
// which fills the page, never carries it for this viewer.
const selectsOnlyStatus = (query: DocumentNode) => {
  let only = true;
  visit(query, {
    Field(field) {
      if (field.name.value !== 'membership') return;
      only &&= !!field.selectionSet?.selections.every(
        selected => selected.kind === Kind.FIELD && ['status', '__typename'].includes(selected.name.value)
      );
    },
  });
  return only;
};

function renderFlow(
  data: ReturnType<typeof node>,
  writeRefused = false,
  wouldJoin: { displayName: string; url: string }[] | null = [
    { displayName: 'Child space', url: '/parent/challenges/space' },
  ],
  {
    readMetaOnly = false,
    invitations = pendingMemberships.viewer.pendingInvitations,
    applications = [] as typeof pendingMemberships.viewer.pendingInvitations,
    listedAtStartup = undefined as typeof pendingMemberships.viewer.pendingInvitations | undefined,
  } = {}
) {
  const sent: string[] = [];
  const writes: Record<string, unknown>[] = [];
  let withdrawn = false;
  const currentSpace = () => (withdrawn ? node('NONE', ['apply'], 'MEMBER', []) : data);
  const client = new ApolloClient({
    cache: createV2Cache(),
    link: new ApolloLink(
      operation =>
        new Observable(observer => {
          sent.push(operation.operationName);
          if (operation.operationName === 'SpacePage') {
            const space = currentSpace();
            observer.next({ data: { node: readMetaOnly ? { ...space, membership: null } : space } });
          } else if (operation.operationName === 'SpaceViewerStanding') {
            const membership = selectsOnlyStatus(operation.query)
              ? { __typename: 'Membership', status: currentSpace().membership.status }
              : null;
            observer.next({ data: { node: { __typename: 'Space', id: 'space', entityType: 'space', membership } } });
          } else if (operation.operationName === 'V2PendingMemberships') {
            observer.next({
              data: {
                viewer: {
                  ...pendingMemberships.viewer,
                  pendingInvitations: invitations,
                  pendingApplications: withdrawn ? [] : applications,
                },
              },
            });
          } else if (operation.operationName === 'RespondToMembershipRequest') {
            writes.push(operation.variables);
            withdrawn = true;
            observer.next({
              data: {
                respondToRequest: {
                  request: {
                    __typename: 'MembershipRequest',
                    id: operation.variables.id,
                    state: 'CANCELLED',
                    availableEvents: [],
                  },
                },
              },
            });
          } else if (operation.operationName === 'SpaceJoinPreview') {
            const membership = wouldJoin && { __typename: 'Membership', wouldJoin };
            observer.next({
              data: { node: { __typename: 'Space', id: 'space', membership } },
            });
          } else {
            writes.push(operation.variables);
            const result =
              operation.operationName === 'JoinSpace'
                ? { joinSpace: { node: { __typename: 'Space', id: 'space' } } }
                : { apply: { request: { __typename: 'MembershipRequest', id: 'request', state: 'NEW' } } };
            observer.next(
              writeRefused
                ? { errors: [{ message: 'forbidden', extensions: { code: 'FORBIDDEN' } }] }
                : { data: result }
            );
          }
          observer.complete();
        })
    ),
  });
  // The route reads the page and the flow reads it from the cache, so it holds what the server answers this viewer.
  client.writeQuery({
    query: SpacePageDocument,
    variables: spacePageVariables('space', ['space']),
    data: { node: readMetaOnly ? { ...data, membership: null } : data },
  });
  // The layout header lists the pending invitations once, for its badge.
  if (listedAtStartup) {
    client.writeQuery({
      query: V2PendingMembershipsDocument,
      data: { viewer: { ...pendingMemberships.viewer, pendingInvitations: listedAtStartup } },
    });
  }
  const wrapper = ({ children }: PropsWithChildren) => (
    <ApolloProvider client={client}>
      <GlobalStateProvider>
        <MemoryRouter>
          <NativeFoundationContext value={{ data: memberFoundationTestData(), loading: false, refetch: vi.fn() }}>
            {children}
          </NativeFoundationContext>
        </MemoryRouter>
      </GlobalStateProvider>
    </ApolloProvider>
  );
  const useFlow = () =>
    useSpaceApplyFlow({
      spaceId: 'space',
      spaceProfileUrl: '/space',
      communityName: 'Child space',
      parentSpaceId: 'parent',
    });
  const { result } = renderHook(useFlow, { wrapper });
  const Harness = () => {
    const { buttonProps, dialogs } = useFlow();
    return (
      <>
        <button type="button" onClick={buttonProps.onAcceptInvitationClick}>
          accept
        </button>
        <button type="button" onClick={buttonProps.onJoinClick}>
          start join
        </button>
        <button type="button" onClick={buttonProps.onApplyClick}>
          apply
        </button>
        <SpaceAboutApplyButton {...buttonProps} />
        {dialogs}
      </>
    );
  };
  const renderDialogs = () => render(<Harness />, { wrapper });
  return { client, sent, writes, result, renderDialogs };
}

describe('useSpaceApplyFlow from the D2 Space document (021 F038/F039)', () => {
  test('a member: no join or apply, nothing sent', () => {
    const { sent, result } = renderFlow(node('MEMBER', ['read'], 'MEMBER', []));
    expect(result.current.isMember).toBe(true);
    expect(result.current.buttonProps).toMatchObject({ isMember: true, isParentMember: true, canJoinCommunity: false });
    expect(sent).toEqual([]);
  });

  test('a pending application and an invitation follow Membership.status', () => {
    expect(renderFlow(node('APPLIED', [], 'MEMBER', [])).result.current.buttonProps.isApplicationPending).toBe(true);
    expect(renderFlow(node('INVITED', [], 'MEMBER', [])).result.current.buttonProps.canAcceptInvitation).toBe(true);
  });

  test('can.join / can.apply and the parent pre-step from the parent and its D1 face', () => {
    const { result } = renderFlow(node('NONE', ['apply'], 'APPLIED', ['join']));
    expect(result.current.buttonProps).toMatchObject({
      isMember: false,
      canJoinCommunity: false,
      canApplyToCommunity: true,
      canJoinParentCommunity: true,
      isParentApplicationPending: true,
    });
  });

  test('an invited viewer who may only see the face is offered the invitation, not Apply', async () => {
    const { result, renderDialogs } = renderFlow(node('INVITED', ['apply'], 'NONE', []), false, null, {
      readMetaOnly: true,
    });
    await waitFor(() => expect(result.current.loading).toBe(false));
    const button = render(<SpaceAboutApplyButton {...result.current.buttonProps} />);
    expect(button.getByRole('button', { name: 'about.acceptInvitation' })).toBeEnabled();
    expect(button.queryByRole('button', { name: 'about.apply' })).not.toBeInTheDocument();
    button.unmount();

    expect(result.current.buttonProps.userInvitation).toMatchObject({
      id: 'request-1',
      invitation: { welcomeMessage: 'Join us!', createdDate: '2026-11-20T10:00:00Z', state: 'invited' },
    });
    renderDialogs();
    fireEvent.click(screen.getByRole('button', { name: 'accept' }));
    expect(await screen.findByText('Join us!')).toBeInTheDocument();
    expect(screen.getAllByText('Inviter Name').length).toBeGreaterThan(0);
    expect(screen.getByText('pendingMemberships.detail.join')).toBeInTheDocument();
    expect(screen.getByText('pendingMemberships.detail.reject')).toBeInTheDocument();
  });

  test.each([
    { status: 'NONE', label: 'about.apply', enabled: true },
    { status: 'APPLIED', label: 'about.applyPending', enabled: false },
  ])('a viewer who may only see the face and is $status gets "$label"', async ({ status, label, enabled }) => {
    const { sent, result } = renderFlow(node(status, ['apply'], 'NONE', []), false, null, { readMetaOnly: true });
    await waitFor(() => expect(result.current.loading).toBe(false));
    const button = render(<SpaceAboutApplyButton {...result.current.buttonProps} />);
    expect(button.getByRole('button', { name: label })).toHaveProperty('disabled', !enabled);
    expect(sent.includes('V2PendingMemberships')).toBe(status === 'APPLIED');
    expect(button.queryByRole('button', { name: 'pendingMemberships.withdraw.action' })).not.toBeInTheDocument();
  });

  test('withdraws from the Space About panel and offers Apply again when the standing refreshes', async () => {
    const application = {
      ...invitation('application-1', memberContext.effective, 'Applicant'),
      state: 'NEW',
      availableEvents: ['cancel'],
    };
    const { sent, renderDialogs, writes } = renderFlow(node('APPLIED', [], 'MEMBER', []), false, null, {
      readMetaOnly: true,
      applications: [application],
    });
    renderDialogs();
    fireEvent.click(await screen.findByRole('button', { name: 'pendingMemberships.withdraw.action' }));
    fireEvent.click(await screen.findByRole('button', { name: 'pendingMemberships.withdraw.confirm' }));

    expect(await screen.findByRole('button', { name: 'about.apply' })).toBeEnabled();
    expect(writes).toEqual([{ id: application.id, event: 'cancel' }]);
    expect(sent).toContain('SpacePage');
    expect(sent.filter(name => name === 'SpaceViewerStanding')).toHaveLength(2);
  });

  test('an invitation no longer pending leaves no Accept button behind', async () => {
    // Declining refetches the pending list only, so the status can still read INVITED.
    const { sent, result } = renderFlow(node('INVITED', [], 'NONE', []), false, null, {
      readMetaOnly: true,
      invitations: [],
    });
    await waitFor(() => expect(sent).toContain('V2PendingMemberships'));
    await waitFor(() => expect(result.current.loading).toBe(false));
    expect(result.current.buttonProps.canAcceptInvitation).toBe(false);
  });

  test('an invitation that arrived after the header listed none is still offered', async () => {
    const { result } = renderFlow(node('INVITED', [], 'NONE', []), false, null, {
      readMetaOnly: true,
      listedAtStartup: [],
    });
    await waitFor(() => expect(result.current.buttonProps.userInvitation).toMatchObject({ id: 'request-1' }));
    expect(result.current.buttonProps.canAcceptInvitation).toBe(true);
  });

  test('the page query itself keeps to what node(id) admits for such a viewer', () => {
    expect(selectsOnlyStatus(SpacePageDocument)).toBe(true);
  });

  test('a viewer who is not invited asks for no pending invitations', () => {
    const { sent } = renderFlow(node('NONE', ['apply'], 'NONE', []));
    expect(sent).not.toContain('V2PendingMemberships');
  });

  test('the apply dialog renders Space.applicationForm: description and questions', () => {
    const applicationForm = {
      description: 'Tell us about you',
      questions: [{ question: 'Why join?', explanation: '', required: true, max_length: 500, sort_order: 1 }],
    };
    const { sent, renderDialogs } = renderFlow(node('NONE', ['apply'], 'MEMBER', [], { applicationForm }));
    renderDialogs();
    fireEvent.click(screen.getByRole('button', { name: 'apply' }));
    expect(screen.getByText('Tell us about you')).toBeInTheDocument();
    expect(screen.getByText('Why join?')).toBeInTheDocument();
    expect(sent).toEqual([]);
  });

  test('joins with the Viewer actor and refreshes the shared Space page once', async () => {
    const { sent, writes, result } = renderFlow(node('NONE', ['join'], 'MEMBER', []));
    await act(async () => result.current.buttonProps.onJoinClick?.());
    await waitFor(() => expect(sent).toEqual(['SpaceJoinPreview', 'JoinSpace', 'SpacePage']));
    expect(writes).toEqual([{ actor: memberContext.effective, space: 'space' }]);
  });

  test('reports an unavailable preview and does not join', async () => {
    notify.mockClear();
    const { sent, writes, result } = renderFlow(node('NONE', ['join'], 'NONE', ['join']), false, null);
    await act(async () => result.current.buttonProps.onJoinClick?.());
    expect(notify).toHaveBeenCalledExactlyOnceWith('components.application-button.joinPreviewUnavailable', 'error');
    expect(sent).toEqual(['SpaceJoinPreview']);
    expect(writes).toEqual([]);
  });

  test('shows linked placements and waits for confirmation when two spaces would be joined', async () => {
    const { sent, renderDialogs } = renderFlow(node('NONE', ['join'], 'NONE', ['join']), false, [
      { displayName: 'Parent space', url: '/parent' },
      { displayName: 'Child space', url: '/parent/challenges/space' },
    ]);
    renderDialogs();
    fireEvent.click(screen.getByRole('button', { name: 'start join' }));
    expect(await screen.findByRole('link', { name: 'Parent space' })).toHaveAttribute('href', '/parent');
    expect(screen.getByRole('link', { name: 'Child space' })).toHaveAttribute('href', '/parent/challenges/space');
    expect(sent).toEqual(['SpaceJoinPreview']);
    fireEvent.click(screen.getByRole('button', { name: 'components.application-button.join' }));
    await waitFor(() => expect(sent).toEqual(['SpaceJoinPreview', 'JoinSpace', 'SpacePage']));
  });

  test.each([false, true])('submits the authored answer and handles refusal (refused=%s)', async refused => {
    const applicationForm = {
      description: 'Tell us about you',
      questions: [{ question: 'Why join?', required: true, max_length: 500, sort_order: 7 }],
    };
    const { sent, writes, renderDialogs } = renderFlow(
      node('NONE', ['apply'], 'MEMBER', [], { applicationForm }),
      refused
    );
    renderDialogs();
    fireEvent.click(screen.getByRole('button', { name: 'apply' }));
    fireEvent.change(screen.getByRole('textbox', { name: 'Why join?' }), { target: { value: 'To contribute' } });
    fireEvent.click(screen.getByRole('button', { name: 'apply.apply' }));
    await waitFor(() =>
      expect(sent).toEqual(
        refused ? ['SubmitMembershipApplication'] : ['SubmitMembershipApplication', 'SpacePage', 'V2PendingMemberships']
      )
    );
    expect(writes).toEqual([
      {
        actor: memberContext.effective,
        target: 'space',
        answers: [{ question: 'Why join?', value: 'To contribute', sort_order: 7 }],
      },
    ]);
    if (refused) {
      expect(screen.getByRole('textbox', { name: 'Why join?' })).toHaveValue('To contribute');
    } else {
      expect(screen.queryByRole('textbox', { name: 'Why join?' })).not.toBeInTheDocument();
    }
  });

  test('clears the just-submitted state after withdrawal elsewhere', async () => {
    const applicationForm = { description: 'Tell us about you', questions: [] };
    const { client, renderDialogs } = renderFlow(node('NONE', ['apply'], 'MEMBER', [], { applicationForm }));
    renderDialogs();
    fireEvent.click(screen.getByRole('button', { name: 'about.apply' }));
    fireEvent.click(screen.getByRole('button', { name: 'apply.apply' }));
    fireEvent.click(await screen.findByRole('button', { name: 'about.close' }));
    expect(await screen.findByRole('button', { name: 'about.applyPending' })).toBeDisabled();

    await act(async () => {
      await client.mutate({
        mutation: RespondToMembershipRequestDocument,
        variables: { id: 'request', event: 'cancel' },
      });
    });

    expect(await screen.findByRole('button', { name: 'about.apply' })).toBeEnabled();

    // A pending-list response captured before the cancellation arrives afterwards.
    act(() => {
      client.writeQuery({
        query: V2PendingMembershipsDocument,
        data: {
          viewer: {
            ...pendingMemberships.viewer,
            pendingApplications: [{ ...invitation('request', memberContext.effective, '', ['cancel']), state: 'NEW' }],
          },
        },
      });
    });

    expect(screen.getByRole('button', { name: 'about.apply' })).toBeEnabled();
    expect(client.readQuery({ query: V2PendingMembershipsDocument })?.viewer.pendingApplications).toEqual([]);
  });
});
