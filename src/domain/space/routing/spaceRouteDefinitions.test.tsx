import { ApolloClient, ApolloLink, ApolloProvider, Observable } from '@apollo/client';
import { act, fireEvent, render, screen, waitFor } from '@testing-library/react';
import { GraphQLError } from 'graphql';
import { Link, MemoryRouter } from 'react-router-dom';
import { expect, test } from 'vitest';
import { createV2Cache } from '@/core/apollo/v2/createV2ApolloClient';
import { preparedMatches, RouteWorkProviders } from '@/core/routing/RouteWorkProviders';
import { topLevelRoutes } from '@/main/routing/TopLevelRoutes';
import { useSpacePageLoad, useSpaceTree } from '../hooks/useSpacePage';
import {
  spaceIndexRoute,
  spaceRoute,
  subspaceIndexRoute,
  subspaceRoute,
  subsubspaceRoute,
} from './spaceRouteDefinitions';

test('matches the same route definitions that supply the mounted module and its reads', () => {
  const matches = (path: string) => preparedMatches(topLevelRoutes, path);
  expect(matches('/space')).toEqual([spaceRoute, spaceIndexRoute]);
  expect(matches('/space/challenges/subspace')).toEqual([spaceRoute, subspaceRoute, subspaceIndexRoute]);
  expect(matches('/space/challenges/subspace/opportunities/deep')).toEqual([
    spaceRoute,
    subspaceRoute,
    subsubspaceRoute,
    subspaceIndexRoute,
  ]);
  // A deep link prepares its resolver. The mounted page chooses SpacePageWithPost from that resolve.
  expect(matches('/space/collaboration/post')).toEqual([spaceRoute]);
  for (const path of ['/home', '/spaces', '/%73paces', '/login', '/spaces/challenges/child', '/docs/topic']) {
    expect(matches(path)).toEqual([]);
  }
});

const node = {
  __typename: 'Space',
  entityType: 'space',
  id: 'space',
  kind: 'SPACE',
  depth: 0,
  url: '/space',
  settings: {},
  stages: [],
};

const resolution = {
  __typename: 'ResolveResult',
  state: 'OK',
  matchedPrefix: '/space',
  remainder: [],
  node,
  ancestors: [],
  closestReadable: null,
  space: node,
  homepage: null,
};

test('starts both page reads before the consumer mounts and hands off a refusal without a retry', async () => {
  const requests: Array<[string, object]> = [];
  let finishPage = () => {};
  let refuseTree = () => {};
  const client = new ApolloClient({
    cache: createV2Cache(),
    link: new ApolloLink(
      operation =>
        new Observable(observer => {
          requests.push([operation.operationName, operation.variables]);
          switch (operation.operationName) {
            case 'NativeRouteResolution':
              observer.next({ data: { resolve: resolution } });
              observer.complete();
              break;
            case 'SpacePage':
              finishPage = () => {
                observer.next({ data: { node: null } });
                observer.complete();
              };
              break;
            case 'SpaceTree':
              refuseTree = () => {
                observer.next({ errors: [new GraphQLError('Not served', { extensions: { code: 'UNAVAILABLE' } })] });
                observer.complete();
              };
              break;
          }
        })
    ),
  });
  function Consumer() {
    useSpacePageLoad('space', ['space']);
    const { notServed } = useSpaceTree('space');
    return <output>{notServed ? 'refused' : 'waiting'}</output>;
  }
  const view = (mount: boolean) => (
    <ApolloProvider client={client}>
      <MemoryRouter initialEntries={['/space']}>
        <RouteWorkProviders routes={topLevelRoutes}>{mount && <Consumer />}</RouteWorkProviders>
      </MemoryRouter>
    </ApolloProvider>
  );
  const { rerender } = render(view(false));
  await waitFor(() => expect(requests).toHaveLength(3));
  expect(requests).toEqual([
    ['NativeRouteResolution', { url: new URL('/space', location.origin).href }],
    ['SpacePage', { space: 'space', withSpace: true }],
    ['SpaceTree', { space: 'space', treeFirst: 500 }],
  ]);
  await act(() => {
    finishPage();
    refuseTree();
  });
  rerender(view(true));
  expect(await screen.findByText('refused')).toBeVisible();
  expect(requests).toHaveLength(3);
});

test('cancels resolution, SpacePage and SpaceTree on leave and restarts the missing reads on return', async () => {
  const requests: string[] = [];
  const cancelled: string[] = [];
  let finishResolution = () => {};
  const client = new ApolloClient({
    cache: createV2Cache(),
    link: new ApolloLink(
      operation =>
        new Observable(observer => {
          requests.push(operation.operationName);
          const signal = operation.getContext().fetchOptions.signal as AbortSignal;
          if (operation.operationName === 'NativeRouteResolution') {
            finishResolution = () => {
              observer.next({ data: { resolve: resolution } });
              observer.complete();
            };
          }
          function abort() {
            cancelled.push(operation.operationName);
            observer.error(signal.reason);
          }
          signal.addEventListener('abort', abort);
          return () => signal.removeEventListener('abort', abort);
        })
    ),
  });
  render(
    <ApolloProvider client={client}>
      <MemoryRouter initialEntries={['/space']}>
        <RouteWorkProviders routes={topLevelRoutes}>
          <main>
            <Link to="/home">Leave</Link>
            <Link to="/space">Return</Link>
          </main>
        </RouteWorkProviders>
      </MemoryRouter>
    </ApolloProvider>
  );
  const main = screen.getByRole('main');
  const leave = () => act(async () => fireEvent.click(screen.getByText('Leave')));
  const enter = () => act(async () => fireEvent.click(screen.getByText('Return')));

  await waitFor(() => expect(requests).toEqual(['NativeRouteResolution']));
  await leave();
  await waitFor(() => expect(cancelled).toEqual(['NativeRouteResolution']));
  expect(screen.getByRole('main')).toBe(main);

  await enter();
  await waitFor(() => expect(requests).toHaveLength(2));
  await act(() => finishResolution());
  await waitFor(() => expect(requests.slice(2).sort()).toEqual(['SpacePage', 'SpaceTree']));
  await leave();
  await waitFor(() => expect(cancelled.slice(1).sort()).toEqual(['SpacePage', 'SpaceTree']));

  await enter();
  await waitFor(() => expect(requests.slice(4).sort()).toEqual(['SpacePage', 'SpaceTree']));
  expect(screen.getByRole('main')).toBe(main);
});
