import { ApolloClient, ApolloLink, ApolloProvider, Observable } from '@apollo/client';
import { act, fireEvent, render, screen, waitFor } from '@testing-library/react';
import { GraphQLError } from 'graphql';
import { Link, MemoryRouter } from 'react-router-dom';
import { expect, test } from 'vitest';
import { createV2Cache } from '@/core/apollo/v2/createV2ApolloClient';
import { preparedMatches, RouteWorkProviders } from '@/core/routing/RouteWorkProviders';
import { explorerRoute } from '@/main/crdPages/spaces/explorerRoute';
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
  expect(matches('/spaces')).toEqual([explorerRoute]);
  expect(matches('/%73paces')).toEqual([explorerRoute]);
  for (const path of ['/home', '/login', '/spaces/challenges/child', '/%73paces/challenges/child', '/docs/topic']) {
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
  spacePage: null,
  shellAncestors: [],
  homepage: null,
};

test('prepares the Space shell and leaves the tree to the consumer', async () => {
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
  await waitFor(() => expect(requests).toHaveLength(2));
  expect(requests).toEqual([
    ['NativeRouteResolution', { url: new URL('/space', location.origin).href, withSpacePage: true }],
    ['SpacePage', { space: 'space', withSpace: true }],
  ]);
  await act(() => finishPage());
  rerender(view(true));
  await waitFor(() => expect(requests).toHaveLength(3));
  await act(() => refuseTree());
  expect(await screen.findByText('refused')).toBeVisible();
  expect(requests).toHaveLength(3);
});

test('cancels resolution and SpacePage on leave and restarts the shell on return', async () => {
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
  await waitFor(() => expect(requests.slice(2)).toEqual(['SpacePage']));
  await leave();
  await waitFor(() => expect(cancelled.slice(1)).toEqual(['SpacePage']));

  await enter();
  await waitFor(() => expect(requests.slice(3)).toEqual(['SpacePage']));
  expect(screen.getByRole('main')).toBe(main);
});
