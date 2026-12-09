import { ApolloClient, ApolloLink, ApolloProvider, Observable } from '@apollo/client';
import { act, fireEvent, render, renderHook, screen, waitFor } from '@testing-library/react';
import type { PropsWithChildren } from 'react';
import { MemoryRouter } from 'react-router-dom';
import { describe, expect, test, vi } from 'vitest';
import { SpacePageDocument } from '@/core/apollo/generated-v2/apollo-hooks';
import { createV2Cache } from '@/core/apollo/v2/createV2ApolloClient';
import { memberContext, memberFoundationTestData } from '@/core/foundation/foundationTestData';
import { NativeFoundationContext } from '@/core/foundation/NativeFoundationProvider';
import { GlobalStateProvider } from '@/core/state/GlobalStateProvider';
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
  membership: { __typename: 'Membership', roles: [], status, request: null },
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

function renderFlow(
  data: ReturnType<typeof node>,
  writeRefused = false,
  wouldJoin: { displayName: string; url: string }[] | null = [
    { displayName: 'Child space', url: '/parent/challenges/space' },
  ]
) {
  const sent: string[] = [];
  const writes: Record<string, unknown>[] = [];
  const client = new ApolloClient({
    cache: createV2Cache(),
    link: new ApolloLink(
      operation =>
        new Observable(observer => {
          sent.push(operation.operationName);
          if (operation.operationName === 'SpacePage') {
            observer.next({ data: { node: data } });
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
  client.writeQuery({
    query: SpacePageDocument,
    variables: spacePageVariables('space', ['space']),
    data: { node: data },
  });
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
        {dialogs}
      </>
    );
  };
  const renderDialogs = () => render(<Harness />, { wrapper });
  return { sent, writes, result, renderDialogs };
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

  test('an INBOUND INVITED request opens its detail: welcome message and inviter from D2', () => {
    const request = {
      __typename: 'MembershipRequest',
      id: 'request-1',
      state: 'INVITED',
      direction: 'INBOUND',
      message: 'Join us!',
      createdAt: '2026-11-20T10:00:00Z',
      createdBy: {
        __typename: 'User',
        id: 'inviter',
        actorType: 'user',
        url: '/user/inviter',
        about: { ...aboutFacetFixture(), __typename: 'About', displayName: 'Inviter Name' },
      },
    };
    const membership = { __typename: 'Membership', roles: [], status: 'INVITED', request };
    const { sent, result, renderDialogs } = renderFlow(node('INVITED', [], 'MEMBER', [], { membership }));
    expect(result.current.buttonProps.canAcceptInvitation).toBe(true);
    expect(result.current.buttonProps.userInvitation).toMatchObject({
      id: 'request-1',
      invitation: { welcomeMessage: 'Join us!', createdDate: '2026-11-20T10:00:00Z', state: 'invited' },
    });
    renderDialogs();
    fireEvent.click(screen.getByRole('button', { name: 'accept' }));
    expect(screen.getByText('Join us!')).toBeInTheDocument();
    expect(screen.getAllByText('Inviter Name').length).toBeGreaterThan(0);
    expect(sent).toEqual([]);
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
      expect(sent).toEqual(refused ? ['SubmitMembershipApplication'] : ['SubmitMembershipApplication', 'SpacePage'])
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
});
