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
  shellAncestors: [],
  spacePage: null,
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

type SearchAnswer = (input: { cursors?: Record<string, string>; types?: string[] }) => object | Error;

function mount(path: string, searchAnswer: SearchAnswer = () => ({ search: [] })) {
  const requests: Array<{ name: string; variables: Record<string, unknown> }> = [];
  const client = new ApolloClient({
    cache: createV2Cache(),
    link: new ApolloLink(
      operation =>
        new Observable(observer => {
          requests.push({ name: operation.operationName, variables: operation.variables });
          // The landing page's own read stays in flight: it is not the overlay's.
          if (operation.operationName === 'SpacePage') return;
          if (operation.operationName === 'SearchOverlay') {
            const answer = searchAnswer(operation.variables.input);
            if (answer instanceof Error) {
              observer.error(answer);
              return;
            }
            observer.next({ data: answer });
            observer.complete();
            return;
          }
          const answers: Record<string, object> = {
            NativeRouteResolution: { resolve: resolution },
            SpacePageShell: { node: shell },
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

    // The content search, then users and organizations each in their own typed search.
    await waitFor(() => expect(named('SearchOverlay')).toHaveLength(3));
    expect(named('SearchOverlay').map(request => request.variables.input)).toEqual(
      expect.arrayContaining([
        expect.objectContaining({ terms: ['plan'], scope: 'space', types: undefined }),
        expect.objectContaining({ terms: ['plan'], scope: 'space', types: ['USER'] }),
        expect.objectContaining({ terms: ['plan'], scope: 'space', types: ['ORGANIZATION'] }),
      ])
    );
    // The overlay reads the resolution the space route prepared; it does not resolve the route again.
    expect(named('NativeRouteResolution')).toHaveLength(1);
  });

  it('searches everywhere outside a space', async () => {
    const { named } = mount('/spaces');
    act(() => props().onTagAdd('plan'));

    await waitFor(() => expect(named('SearchOverlay')).toHaveLength(3));
    expect(named('SearchOverlay').map(request => request.variables.input)).toEqual(
      expect.arrayContaining([
        expect.objectContaining({ terms: ['plan'], scope: undefined, types: undefined }),
        expect.objectContaining({ terms: ['plan'], scope: undefined, types: ['USER'] }),
        expect.objectContaining({ terms: ['plan'], scope: undefined, types: ['ORGANIZATION'] }),
      ])
    );
    expect(props().scope).toBeUndefined();
    expect(named('SpacePageShell')).toEqual([]);
  });
});

const hit = (id: string, entityType: 'post' | 'user') => ({
  __typename: 'SearchHit',
  matched: ['plan'],
  space: null,
  parentPost: null,
  node:
    entityType === 'post'
      ? {
          __typename: 'Post',
          id,
          entityType,
          url: `/${id}`,
          createdAt: '2026-11-01T00:00:00Z',
          about: { __typename: 'About', displayName: id, description: null },
          author: null,
        }
      : {
          __typename: 'User',
          id,
          entityType,
          url: `/user/${id}`,
          about: { __typename: 'About', displayName: id, tagline: null, avatar: [] },
        },
});
const bucket = (category: string, hits: object[], cursor: string | null) => ({
  __typename: 'SearchBucket',
  category,
  total: null,
  cursor,
  hits,
});

describe('the search overlay paging against Apollo', () => {
  it('keeps the results in view when a page succeeds after another page failed', async () => {
    mount('/spaces', ({ cursors, types }) => {
      if (cursors?.CONTRIBUTIONS) return new Error('network');
      if (types?.[0] === 'USER' && cursors?.CONTRIBUTORS === 'c-users') {
        return { search: [bucket('CONTRIBUTORS', [hit('u2', 'user')], null)] };
      }
      if (types?.[0] === 'USER') return { search: [bucket('CONTRIBUTORS', [hit('u1', 'user')], 'c-users')] };
      if (types?.[0] === 'ORGANIZATION') return { search: [] };
      return { search: [bucket('CONTRIBUTIONS', [hit('r1', 'post')], 'c-responses')] };
    });
    act(() => props().onTagAdd('plan'));
    await waitFor(() => expect(props().state).toBe('results'));
    const section = (id: string) => props().categories.find(category => category.id === id);

    await act(async () => section('responses')?.onLoadMore());
    await waitFor(() => expect(section('responses')?.hasMore).toBe(false));
    await act(async () => section('users')?.onLoadMore());

    await waitFor(() => expect(section('users')?.count).toBe(2));
    expect(props().state).toBe('results');
    expect(section('responses')?.count).toBe(1);
  });
});
