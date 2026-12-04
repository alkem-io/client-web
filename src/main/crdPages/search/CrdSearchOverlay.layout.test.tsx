import { ApolloClient, ApolloLink, ApolloProvider, Observable } from '@apollo/client';
import { act, render, waitFor } from '@testing-library/react';
import { MemoryRouter } from 'react-router-dom';
import { beforeEach, describe, expect, it, vi } from 'vitest';
import { createV2Cache } from '@/core/apollo/v2/createV2ApolloClient';
import { RouteWorkProviders } from '@/core/routing/RouteWorkProviders';
import type { SearchOverlayProps } from '@/crd/components/search/SearchOverlay';
import { topLevelRoutes } from '@/main/routing/TopLevelRoutes';
import { CrdSearchOverlay } from './CrdSearchOverlay';

const { overlay } = vi.hoisted(() => ({ overlay: vi.fn() }));

vi.mock('react-i18next', async importOriginal => ({
  ...(await importOriginal<typeof import('react-i18next')>()),
  useTranslation: () => ({ t: (key: string) => key }),
}));
vi.mock('../../search/SearchContext', () => ({
  useSearch: () => ({ isOpen: true, closeSearch: vi.fn(), clearInitialQuery: vi.fn() }),
}));
vi.mock('@/core/ui/notifications/useNotification', () => ({ useNotification: () => vi.fn() }));
vi.mock('@/core/apollo/hooks/useApolloErrorHandler', () => ({
  useServerErrorMessage: () => (_error: unknown, fallback: string) => fallback,
}));
vi.mock('@/crd/components/search/SearchOverlay', () => ({
  SearchOverlay: (props: SearchOverlayProps) => {
    overlay(props);
    return null;
  },
}));

const props = () => overlay.mock.lastCall?.[0] as SearchOverlayProps;

const space = {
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
  node: space,
  ancestors: [],
  closestReadable: null,
  space,
  homepage: null,
};

const shell = {
  __typename: 'Space',
  id: 'space',
  entityType: 'space',
  handle: 'space',
  url: '/space',
  depth: 0,
  status: 'ACTIVE',
  isContentPublic: true,
  tags: [],
  settings: {},
  videoCallUrl: null,
  about: {
    __typename: 'About',
    displayName: 'Engineering',
    tagline: null,
    description: null,
    avatar: [],
    banner: [],
    card: [],
  },
  can: {
    __typename: 'Can',
    read: true,
    update: false,
    createSubspace: false,
    manageTemplates: false,
    saveAsTemplate: false,
  },
  membership: null,
  entitlements: [],
  host: null,
};

function mount(path: string) {
  const requests: Array<{ name: string; variables: Record<string, unknown> }> = [];
  const client = new ApolloClient({
    cache: createV2Cache(),
    link: new ApolloLink(
      operation =>
        new Observable(observer => {
          requests.push({ name: operation.operationName, variables: operation.variables });
          // The landing page's own read stays in flight: it is not the overlay's.
          if (operation.operationName === 'SpacePage') return;
          const answers: Record<string, object> = {
            NativeRouteResolution: { resolve: resolution },
            SpacePageShell: { node: shell },
            SearchOverlay: { search: [] },
          };
          observer.next({ data: answers[operation.operationName] ?? null });
          observer.complete();
        })
    ),
  });
  // As CrdLayoutWrapper mounts it: inside the root route work, outside any UrlResolverProvider.
  render(
    <ApolloProvider client={client}>
      <MemoryRouter initialEntries={[path]}>
        <RouteWorkProviders routes={topLevelRoutes}>
          <CrdSearchOverlay />
        </RouteWorkProviders>
      </MemoryRouter>
    </ApolloProvider>
  );
  return { requests, named: (name: string) => requests.filter(request => request.name === name) };
}

beforeEach(() => overlay.mockClear());

describe('the search overlay where the layout mounts it', () => {
  it('offers the current space as its scope and searches in it', async () => {
    const { named } = mount('/space');
    await waitFor(() => expect(props().scope).toEqual({ currentSpaceName: 'Engineering', activeScope: 'Engineering' }));
    expect(named('SpacePageShell')).toEqual([{ name: 'SpacePageShell', variables: { id: 'space' } }]);

    act(() => props().onTagAdd('plan'));

    await waitFor(() => expect(named('SearchOverlay')).toHaveLength(1));
    expect(named('SearchOverlay')[0].variables.input).toMatchObject({ terms: ['plan'], scope: 'space' });
    // The overlay reads the resolution the space route prepared; it does not resolve the route again.
    expect(named('NativeRouteResolution')).toHaveLength(1);
  });

  it('searches everywhere outside a space', async () => {
    const { named } = mount('/spaces');
    act(() => props().onTagAdd('plan'));

    await waitFor(() => expect(named('SearchOverlay')).toHaveLength(1));
    expect(named('SearchOverlay')[0].variables.input).toMatchObject({ terms: ['plan'], scope: undefined });
    expect(props().scope).toBeUndefined();
    expect(named('SpacePageShell')).toEqual([]);
  });
});
