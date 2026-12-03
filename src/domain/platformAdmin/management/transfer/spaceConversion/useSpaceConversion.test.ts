import { act, renderHook } from '@testing-library/react';
import { beforeEach, expect, test, vi } from 'vitest';
import { SpaceLevel } from '@/core/apollo/generated/graphql-schema';
import { ResolveState } from '@/core/apollo/generated-v2/graphql-schema';
import useSpaceConversion from './useSpaceConversion';

const mockMove = vi.fn();
const mockMoveOptions = vi.fn();
const mockHandleError = vi.fn();
const mockNotify = vi.fn();
let depth = 1;
let state: ResolveState | undefined = ResolveState.Ok;
let matchesSpace = true;
const candidate = (id: string, displayName: string) => ({ id, handle: id, about: { displayName } });

vi.mock('react-i18next', () => ({ useTranslation: () => ({ t: (key: string) => key }) }));
vi.mock('@/core/ui/notifications/useNotification', () => ({ useNotification: () => mockNotify }));
vi.mock('@/core/apollo/hooks/useApolloErrorHandler', () => ({
  useServerErrorMessage: () => vi.fn(),
  useApolloErrorHandler: () => mockHandleError,
}));
vi.mock('@/core/apollo/generated-v2/apollo-hooks', () => ({
  useNativeConfigurationQuery: () => ({ data: { config: { platformId: 'platform-id' } } }),
  useV2SpaceConversionUrlResolveQuery: () => ({
    data: state && {
      resolve: {
        state,
        remainder: [],
        node: matchesSpace ? { id: 'moving-space', depth } : { id: 'a-post' },
        ancestors: [{ id: 'source-root', depth: 0 }],
      },
    },
  }),
  useV2SpaceConversionLookupQuery: () => ({
    data: {
      node: { id: 'moving-space' },
      root: { host: { about: { displayName: 'Owner' }, account: { id: 'source-account' } } },
      memberUsers: { totalCount: 7 },
      leadUsers: { totalCount: 2 },
      memberOrganizations: { totalCount: 0 },
      leadOrganizations: { totalCount: 0 },
      virtualContributors: { totalCount: 5 },
    },
  }),
  useV2SpaceConversionSiblingSubspacesQuery: () => ({
    data: { spaces: { edges: [{ node: candidate('moving-space', 'Moving space') }] } },
  }),
  useV2SpaceMoveTargetL0SpacesQuery: () => ({
    data: {
      spaces: { edges: [{ node: candidate('source-root', 'Source') }, { node: candidate('other-root', 'Other') }] },
    },
  }),
  useV2SpaceMoveTargetL1SubspacesQuery: (options: { skip: boolean }) => ({
    data: options.skip ? undefined : { spaces: { edges: [{ node: candidate('target-child', 'Destination') }] } },
  }),
  useV2MoveSpaceMutation: (options: unknown) => {
    mockMoveOptions(options);
    return [mockMove, { loading: false }];
  },
}));

beforeEach(() => {
  depth = 1;
  state = ResolveState.Ok;
  matchesSpace = true;
  vi.clearAllMocks();
  mockMove.mockResolvedValue({ data: { moveSpace: { url: '/new-space-url' } } });
});

test('preserves the resolver refusals and the empty initial state', () => {
  state = undefined;
  const { result, rerender } = renderHook(useSpaceConversion);
  expect(result.current.error).toBeUndefined();
  state = ResolveState.NotFound;
  rerender();
  expect(result.current.error).toBe('pages.admin.spaceConversion.urlNotFound');
  state = ResolveState.Forbidden;
  rerender();
  expect(result.current.error).toBe('pages.admin.spaceConversion.urlForbidden');
  state = ResolveState.Ok;
  matchesSpace = false;
  rerender();
  expect(result.current.error).toBe('pages.admin.spaceConversion.urlNotSpace');
});

test.each([
  [0, SpaceLevel.L0],
  [1, SpaceLevel.L1],
  [2, SpaceLevel.L2],
] as const)('maps native depth %i and excludes its own root from cross-root moves', (sourceDepth, level) => {
  depth = sourceDepth;
  const { result } = renderHook(useSpaceConversion);
  expect(result.current.resolvedLevel).toBe(level);
  expect(result.current.targetL0ExcludeIds).toEqual([depth === 0 ? 'moving-space' : 'source-root']);
  expect(result.current.siblingSubspaces).toEqual([]);
});

test('loads destination children only after a root has been chosen', () => {
  const { result } = renderHook(useSpaceConversion);
  expect(result.current.targetL1Subspaces).toEqual([]);
  act(() => result.current.setSelectedTargetL0Id('other-root'));
  expect(result.current.targetL1Subspaces).toEqual([{ id: 'target-child', displayName: 'Destination' }]);
});

test('promotes a subspace to the platform on the existing account', async () => {
  const { result } = renderHook(useSpaceConversion);
  await act(() => result.current.handlePromoteL1ToL0());
  expect(mockMove).toHaveBeenLastCalledWith({
    variables: expect.objectContaining({ id: 'moving-space', parent: 'platform-id', account: 'source-account' }),
  });
});

test('uses the sibling as the new parent and keeps native membership counts', async () => {
  const { result } = renderHook(useSpaceConversion);
  expect(result.current.communityCounts).toEqual({
    memberUsers: 7,
    leadUsers: 2,
    memberOrganizations: 0,
    leadOrganizations: 0,
    virtualContributors: 5,
  });
  await act(() => result.current.handleDemoteL1ToL2('sibling-space'));
  expect(mockMove).toHaveBeenLastCalledWith({
    variables: expect.objectContaining({ id: 'moving-space', parent: 'sibling-space' }),
  });
});

test('lifts a deeper space to the source root', async () => {
  depth = 2;
  const { result } = renderHook(useSpaceConversion);
  await act(() => result.current.handlePromoteL2ToL1());
  expect(mockMove).toHaveBeenLastCalledWith({
    variables: expect.objectContaining({ id: 'moving-space', parent: 'source-root' }),
  });
});

test.each(['moveL1ToL0', 'moveL1ToL2', 'moveL2ToL1'] as const)(
  '%s uses the chosen parent and reports the server return URL',
  async action => {
    const { result } = renderHook(useSpaceConversion);
    await act(() => result.current[action]('destination', true, 'Welcome'));
    expect(mockMove).toHaveBeenLastCalledWith({
      variables: expect.objectContaining({
        id: 'moving-space',
        parent: 'destination',
        autoInvite: true,
        message: 'Welcome',
      }),
    });
    expect(result.current.movedSpaceUrl).toBe('/new-space-url');
  }
);

test('a failed move rejects for the panel and a failed conversion uses the Apollo handler once', async () => {
  const failure = new Error('Move refused');
  mockMove.mockRejectedValue(failure);
  const { result } = renderHook(useSpaceConversion);
  expect(mockMoveOptions).toHaveBeenLastCalledWith({ context: { skipGlobalErrorHandler: true } });
  await act(async () => expect(result.current.moveL2ToL1('target-child')).rejects.toBe(failure));
  expect(mockHandleError).not.toHaveBeenCalled();
  await act(() => result.current.handlePromoteL2ToL1());
  expect(mockHandleError).toHaveBeenCalledExactlyOnceWith(failure);
  expect(mockNotify).not.toHaveBeenCalled();
});
