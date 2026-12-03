import type { SubscribeToMoreOptions } from '@apollo/client';
import { renderHook } from '@testing-library/react';
import { beforeEach, expect, it, vi } from 'vitest';
import { useActivityOnCollaborationSubscription } from '@/domain/collaboration/activity/useActivityLogOnCollaboration/useActivityOnCollaboration';
import { useResponseCreatedSubscription } from '@/domain/collaboration/calloutContributions/post/useCalloutPostCreatedSubscription';
import { useForumSubscription } from '@/main/crdPages/topLevelPages/forum/useForumSubscription';

const state = vi.hoisted(() => ({ authenticated: true }));
vi.mock('@/domain/platform/config/useConfig', () => ({
  useConfig: () => ({ isFeatureEnabled: (name: string) => name === 'SUBSCRIPTIONS' }),
}));
vi.mock('@/domain/community/userCurrent/useCurrentUserContext', () => ({
  useCurrentUserContext: () => ({ isAuthenticated: state.authenticated }),
}));
vi.mock('@/core/apollo/hooks/useApolloErrorHandler', () => ({ useApolloErrorHandler: () => vi.fn() }));

// biome-ignore lint/suspicious/noExplicitAny: the hooks' query shapes are reduced to the fields their updates touch
type Any = any;
type Options = SubscribeToMoreOptions<Any, Any, Any>;

/** Mounts a hook with a recording subscribeToMore; answers the options it subscribed with, if any. */
const subscribed = (use: (subscribeToMore: Any) => unknown): Options | undefined => {
  const subscribeToMore = vi.fn((_: Options) => () => undefined);
  renderHook(() => use(subscribeToMore));
  return subscribeToMore.mock.calls[0]?.[0];
};
const push = (options: Options | undefined, previous: Any, data: Any) =>
  options?.updateQuery?.(previous, { subscriptionData: { data }, variables: options.variables } as Any);
const ids = (edges: { node: { id: string } }[]) => edges.map(edge => edge.node.id);

beforeEach(() => {
  state.authenticated = true;
});

it('adds a pushed response to the space tree once, as a row of its post', () => {
  const tree: Any = { tree: { edges: [{ cursor: 'a', node: { id: 'r1' } }], pageInfo: { hasNextPage: false } } };
  const options = subscribed(s => useResponseCreatedSubscription(tree, d => d?.tree, s, { variables: { post: 'p' } }));
  expect(options?.variables).toEqual({ post: 'p' });
  expect(ids(push(options, tree, { responseCreated: { id: 'r2' } }).tree.edges)).toEqual(['r1', 'r2']);
  expect(ids(push(options, tree, { responseCreated: { id: 'r1' } }).tree.edges)).toEqual(['r1']);
  expect(ids(tree.tree.edges)).toEqual(['r1']);
});

it('puts a pushed activity on top of the open feed of its scope', () => {
  const feed: Any = {
    spaceActivity: { edges: [{ cursor: 'c', node: { id: 'a1' } }], pageInfo: { hasNextPage: true } },
  };
  const options = subscribed(s =>
    useActivityOnCollaborationSubscription('s', { types: ['CALLOUT_PUBLISHED'] })(feed, d => d?.spaceActivity.edges, s)
  );
  expect(options?.variables).toEqual({ scope: 's', types: ['CALLOUT_PUBLISHED'] });
  expect(ids(push(options, feed, { activityCreated: { id: 'a2' } }).spaceActivity.edges)).toEqual(['a2', 'a1']);
});

it('merges a listed discussion and reads the forum again for a new one, whose category the push does not name', () => {
  const forum: Any = { node: { id: 'f', categories: [{ id: 'c', posts: [{ id: 'd1', handle: 'old' }] }] } };
  const refetch = vi.fn(() => Promise.resolve());
  const options = subscribed(s => useForumSubscription(refetch)(forum, d => d?.node, s));
  expect(options?.variables).toEqual({ forum: 'f' });
  const merged = push(options, forum, { forumDiscussionCreated: { id: 'd1', handle: 'new' } });
  expect(merged.node.categories[0].posts).toEqual([{ id: 'd1', handle: 'new' }]);
  expect(refetch).not.toHaveBeenCalled();
  const created = push(options, forum, { forumDiscussionCreated: { id: 'd2', handle: 'd2' } });
  expect(created.node.categories[0].posts).toEqual([{ id: 'd1', handle: 'old' }]);
  expect(refetch).toHaveBeenCalledOnce();
});

it('does not subscribe for an anonymous viewer', () => {
  state.authenticated = false;
  const tree: Any = { tree: { edges: [], pageInfo: { hasNextPage: false } } };
  expect(subscribed(s => useResponseCreatedSubscription(tree, d => d?.tree, s, { variables: { post: 'p' } }))).toBe(
    undefined
  );
});
