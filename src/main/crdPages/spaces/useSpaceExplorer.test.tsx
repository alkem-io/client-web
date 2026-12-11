import { ApolloClient, ApolloError, ApolloLink, ApolloProvider, Observable } from '@apollo/client';
import { act, fireEvent, render, renderHook, screen, waitFor, within } from '@testing-library/react';
import type { PropsWithChildren } from 'react';
import { MemoryRouter, useLocation } from 'react-router-dom';
import { afterEach, describe, expect, it, vi } from 'vitest';
import { Error40XBoundary } from '@/core/40XErrorHandler/ErrorBoundary';
import type {
  ExplorerMemberSpacesQuery,
  ExplorerRootSpacesQuery,
  ExplorerSpaceTreeQuery,
  NativeSpaceCardFragment,
} from '@/core/apollo/generated-v2/graphql-schema';
import { createV2ApolloLifetime, createV2Cache } from '@/core/apollo/v2/createV2ApolloClient';
import { anonymousContext, foundationTestData, memberFoundationTestData } from '@/core/foundation/foundationTestData';
import {
  NativeFoundationContext,
  NativeFoundationProvider,
  useNativeFoundation,
} from '@/core/foundation/NativeFoundationProvider';
import { RouteWorkProviders } from '@/core/routing/RouteWorkProviders';
import type { SpaceTypeFilter } from '@/crd/components/space/SpaceExplorer';
import { aboutFacetFixture } from '@/domain/common/visual/v2/aboutFacetFixture';
import { explorerRoute } from './explorerRoute';
import SpaceExplorerPage from './SpaceExplorerPage';
import useSpaceExplorer from './useSpaceExplorer';

vi.mock('react-i18next', () => ({ useTranslation: () => ({ t: (key: string) => key, ready: true }) }));

afterEach(() => vi.unstubAllGlobals());

const explorerRoutes = [{ path: '/spaces', handle: { preparation: explorerRoute } }];

it('keeps terminal validation refusals local and sends each read once', async () => {
  const requests: string[] = [];
  vi.stubGlobal('fetch', async (_url: string, options: RequestInit) => {
    const { operationName } = JSON.parse(String(options.body));
    requests.push(operationName);
    const served = operationName === 'NativeConfiguration';
    const validation = {
      message: 'Unknown argument "namespace"',
      locations: [{ line: 2, column: 3 }],
      extensions: { code: 'VALIDATION' },
    };
    const result = served
      ? { data: { config: foundationTestData().config } }
      : { errors: Array.from({ length: operationName === 'ExplorerSpaceTree' ? 12 : 2 }, () => validation) };
    return Response.json(
      { ...result, extensions: { requestContext: anonymousContext } },
      { status: served ? 200 : 422 }
    );
  });
  const { client } = createV2ApolloLifetime('/graphql').getSnapshot();
  function FoundationProbe() {
    const { notServed } = useNativeFoundation();
    return notServed ? <p>Foundation unavailable</p> : null;
  }
  const mount = () =>
    render(
      <ApolloProvider client={client}>
        <MemoryRouter initialEntries={['/spaces']}>
          <NativeFoundationProvider>
            <RouteWorkProviders routes={explorerRoutes}>
              <FoundationProbe />
              <Error40XBoundary errorComponent={() => <p>Unexpected failure</p>}>
                <SpaceExplorerPage />
              </Error40XBoundary>
            </RouteWorkProviders>
          </NativeFoundationProvider>
        </MemoryRouter>
      </ApolloProvider>
    );
  const first = mount();
  try {
    await screen.findByText('tabs.unavailable');
    expect(screen.getByText('Foundation unavailable')).toBeVisible();
    first.unmount();
    const second = mount();
    await screen.findByText('tabs.unavailable');
    expect(screen.getByText('Foundation unavailable')).toBeVisible();
    expect(requests.filter(name => name !== 'NativeConfiguration').sort()).toEqual([
      'ExplorerRootSpaces',
      'V2Foundation',
    ]);
    expect(screen.queryByText('Unexpected failure')).not.toBeInTheDocument();
    second.unmount();
  } finally {
    first.unmount();
    client.stop();
  }
});

type TreeSpace = NativeSpaceCardFragment & { depth: number; parent?: { __typename: 'Space'; id: string } | null };
const space = (id: string, depth: number, parent?: string, status: TreeSpace['status'] = 'ACTIVE'): TreeSpace => ({
  __typename: 'Space',
  id,
  url: `/spaces/${id}`,
  status,
  isContentPublic: depth === 0,
  audience: depth === 0 ? 'PUBLIC' : 'RESTRICTED',
  tags: [`tag-${id}`],
  about: {
    __typename: 'About',
    displayName: `Name ${id}`,
    tagline: 'Tagline',
    ...aboutFacetFixture([
      { __typename: 'AboutFacet', namespace: 'profile', name: 'avatar', value: { file_id: `avatar-${id}` } },
      { __typename: 'AboutFacet', namespace: 'profile', name: 'card', value: { file_id: `card-${id}` } },
    ]),
  },
  leads: [
    {
      __typename: 'User',
      id: `lead-${id}`,
      actorType: 'user',
      about: {
        ...aboutFacetFixture([
          { __typename: 'AboutFacet', namespace: 'profile', name: 'avatar', value: { file_id: `lead-avatar-${id}` } },
        ]),
        __typename: 'About',
        displayName: `Lead ${id}`,
      },
    },
  ],
  depth,
  parent: parent ? { __typename: 'Space', id: parent } : null,
});
const tree = (spaces: TreeSpace[], endCursor: string | null = null): ExplorerSpaceTreeQuery => ({
  subtree: {
    __typename: 'NodeConnection',
    edges: spaces.map(node => ({ __typename: 'NodeEdge', node })),
    pageInfo: { __typename: 'PageInfo', hasNextPage: !!endCursor, endCursor },
  },
});

const memberSpaces = (spaces: TreeSpace[], endCursor: string | null = null): ExplorerMemberSpacesQuery => ({
  spaces: {
    __typename: 'SpaceConnection',
    edges: spaces.map(node => ({
      __typename: 'SpaceEdge',
      node,
    })),
    pageInfo: { __typename: 'PageInfo', hasNextPage: !!endCursor, endCursor },
  },
});

const rootSpaces = (spaces: TreeSpace[], endCursor: string | null = null): ExplorerRootSpacesQuery =>
  memberSpaces(spaces, endCursor);

it('starts the 24-card read while Foundation is pending and reuses it when the page mounts', async () => {
  const requests: { name: string; variables: Record<string, unknown> }[] = [];
  const cards = Array.from({ length: 24 }, (_, index) => space(`root-${index}`, 0));
  let finishFoundation: (() => void) | undefined;
  const client = new ApolloClient({
    cache: createV2Cache(),
    link: new ApolloLink(
      operation =>
        new Observable(observer => {
          requests.push({ name: operation.operationName, variables: operation.variables });
          if (operation.operationName === 'V2Foundation') {
            finishFoundation = () => {
              observer.next({ data: foundationTestData() });
              observer.complete();
            };
          } else if (operation.operationName === 'ExplorerRootSpaces') {
            observer.next({ data: rootSpaces(cards) });
            observer.complete();
          } else {
            observer.error(new Error(`Unexpected request ${operation.operationName}`));
          }
        })
    ),
  });
  const FoundationGate = ({ children }: PropsWithChildren) => {
    const { loading } = useNativeFoundation();
    return loading ? null : children;
  };
  const page = render(
    <ApolloProvider client={client}>
      <MemoryRouter initialEntries={['/spaces']}>
        <NativeFoundationProvider>
          <RouteWorkProviders routes={explorerRoutes}>
            <FoundationGate>
              <SpaceExplorerPage />
            </FoundationGate>
          </RouteWorkProviders>
        </NativeFoundationProvider>
      </MemoryRouter>
    </ApolloProvider>
  );

  try {
    await waitFor(() => {
      expect(finishFoundation).toBeDefined();
      expect(requests).toContainEqual({ name: 'ExplorerRootSpaces', variables: { first: 24 } });
    });
    expect(screen.queryByText('Name root-0')).not.toBeInTheDocument();
    await act(async () => finishFoundation?.());
    expect(await screen.findByText('Name root-0')).toBeVisible();
    expect(screen.getByText('Name root-23')).toBeVisible();
    expect(requests.map(request => request.name).sort()).toEqual(['ExplorerRootSpaces', 'V2Foundation']);
  } finally {
    page.unmount();
    client.stop();
  }
});

// Browsing opens on Spaces only; a test of another view answers that first roots read empty and does not count it.
function unseenDefaultRead(
  name: string,
  roots: boolean,
  observer: { next: (r: object) => void; complete: () => void }
) {
  if (name !== 'ExplorerRootSpaces' || roots) return false;
  observer.next({ data: rootSpaces([]) });
  observer.complete();
  return true;
}

function explorerFixture(
  pages: (ExplorerSpaceTreeQuery | ExplorerMemberSpacesQuery | ExplorerRootSpacesQuery | ApolloError)[],
  member = true,
  roots = false
) {
  const requests: { name: string; variables: Record<string, unknown> }[] = [];
  const client = new ApolloClient({
    cache: createV2Cache(),
    link: new ApolloLink(
      operation =>
        new Observable(observer => {
          if (unseenDefaultRead(operation.operationName, roots, observer)) return;
          requests.push({ name: operation.operationName, variables: operation.variables });
          const data =
            operation.operationName === 'NativeConfiguration' ? { config: foundationTestData().config } : pages.shift();
          if (data instanceof ApolloError) observer.error(data);
          else if (data) observer.next({ data });
          else observer.error(new Error(`Unexpected request ${operation.operationName}`));
          observer.complete();
        })
    ),
  });
  const foundation = member ? memberFoundationTestData() : foundationTestData();
  const wrapper = ({ children }: PropsWithChildren) => (
    <ApolloProvider client={client}>
      <NativeFoundationContext
        value={{ data: foundation, loading: false, error: undefined, refetch: async () => ({}) as never }}
      >
        {children}
      </NativeFoundationContext>
    </ApolloProvider>
  );
  return { wrapper, requests };
}

// The tree tests read All; Spaces only is the browsing default and reads the active roots.
function setup(
  pages: (ExplorerSpaceTreeQuery | ExplorerMemberSpacesQuery | ExplorerRootSpacesQuery | ApolloError)[],
  member = true,
  type: SpaceTypeFilter = 'all'
) {
  const { wrapper, requests } = explorerFixture(pages, member, type === 'spaces');
  const view = renderHook(useSpaceExplorer, { wrapper });
  if (type !== 'spaces') act(() => view.result.current.setTypeFilter(type));
  return { ...view, requests };
}

describe('the explorer as one subtree read under the platform', () => {
  it('keeps accepted cards and stops at a refused continuation', async () => {
    const refused = new ApolloError({
      graphQLErrors: [{ message: 'Not served', extensions: { code: 'UNAVAILABLE' } }],
    });
    const { result, requests, rerender } = setup([tree([space('one', 0)], 'cursor'), refused]);
    await waitFor(() => expect(result.current.hasMore).toBe(true));
    await act(async () => result.current.fetchMore());
    rerender();
    expect(result.current.notServed).toBe(true);
    expect(result.current.hasMore).toBe(false);
    expect(result.current.spaces.map(card => card.id)).toEqual(['one']);
    await act(async () => result.current.fetchMore());
    expect(requests.filter(request => request.name === 'ExplorerSpaceTree')).toHaveLength(2);
  });

  it('lists each ACTIVE root with its full legacy card followed by its subspaces, in one request', async () => {
    const { result, requests } = setup([
      tree([
        space('one', 0),
        space('one-a', 1, 'one'),
        space('archived', 0, undefined, 'ARCHIVED'),
        space('archived-a', 1, 'archived'),
        space('two', 0),
        space('two-a', 1, 'two'),
      ]),
    ]);
    await waitFor(() => expect(result.current.spaces).toHaveLength(4));
    expect(requests.filter(request => request.name === 'ExplorerSpaceTree')).toEqual([
      { name: 'ExplorerSpaceTree', variables: { platform: foundationTestData().config.platformId } },
    ]);
    expect(result.current.spaces.map(card => [card.id, card.parent?.name])).toEqual([
      ['one', undefined],
      ['one-a', 'Name one'],
      ['two', undefined],
      ['two-a', 'Name two'],
    ]);
    const [root, child] = result.current.spaces;
    expect(root).toMatchObject({
      name: 'Name one',
      href: '/spaces/one',
      bannerImageUrl: '/api/files/card-one',
      avatarUrl: undefined,
      hideAvatar: true,
      isPrivate: false,
      tags: ['tag-one'],
      leads: [{ name: 'Lead one', avatarUrl: '/api/files/lead-avatar-one', type: 'person' }],
      visibility: 'active',
    });
    expect(child).toMatchObject({ avatarUrl: '/api/files/avatar-one-a', hideAvatar: false, isPrivate: true });
    expect(result.current.hasMore).toBe(false);
  });

  it.each(['All Spaces', 'My Spaces'])('renders the %s card elements and preserves both destinations', async view => {
    class Observer {
      observe() {}
      unobserve() {}
      disconnect() {}
    }
    let enter = () => {};
    vi.stubGlobal(
      'IntersectionObserver',
      class extends Observer implements IntersectionObserver {
        readonly root = null;
        readonly rootMargin = '0px';
        readonly scrollMargin = '0px';
        readonly thresholds = [0];

        constructor(callback: IntersectionObserverCallback) {
          super();
          enter = () => callback([{ isIntersecting: true } as IntersectionObserverEntry], this);
        }

        takeRecords() {
          return [];
        }
      }
    );
    vi.stubGlobal('ResizeObserver', Observer);
    const cards = [space('root', 0), space('child', 1, 'root')];
    const memberView = view === 'My Spaces';
    const { wrapper, requests } = explorerFixture(
      memberView ? [rootSpaces([space('initial', 0)]), memberSpaces(cards)] : [rootSpaces([cards[0]]), tree(cards)],
      true,
      true
    );
    function Location() {
      return <output data-testid="location">{useLocation().pathname}</output>;
    }
    render(
      <MemoryRouter initialEntries={['/spaces']}>
        <SpaceExplorerPage />
        <Location />
      </MemoryRouter>,
      { wrapper }
    );
    // Browsing opens on "Spaces only" (legacy 16f797efe, #10515); the child card shows once Type is All.
    const pickFilter = async (name: string) => {
      fireEvent.keyDown(screen.getByRole('button', { name: /spaces\.filters/ }), { key: 'Enter' });
      fireEvent.click(await screen.findByRole('menuitemcheckbox', { name }));
    };
    if (memberView) {
      await screen.findByRole('heading', { name: 'Name initial' });
      await pickFilter('spaces.filterMember');
    }
    await screen.findByRole('heading', { name: 'Name root' });
    await pickFilter('spaces.filterAllTypes');
    act(enter);
    const child = (await screen.findByRole('heading', { name: 'Name child' })).closest('a')!;
    const root = screen.getByRole('heading', { name: 'Name root' }).closest('a')!;
    expect(root).toHaveAttribute('href', '/spaces/root');
    expect(child).toHaveAttribute('href', '/spaces/child');
    expect(within(root).getByText('Tagline')).toBeVisible();
    expect(within(root).getByRole('list')).toHaveTextContent('tag-root');
    expect(within(root).getByText('crd-common:public')).toBeVisible();
    expect(within(child).getByText('crd-common:private')).toBeVisible();
    expect(root.querySelector('img[src="/api/files/card-root"]')).toBeInTheDocument();
    expect(root.querySelector('img[src="/api/files/avatar-root"]')).not.toBeInTheDocument();
    expect(child.querySelector('img[src="/api/files/card-child"]')).toBeInTheDocument();
    expect(child.querySelector('img[src="/api/files/avatar-child"]')).toBeInTheDocument();
    const lead = within(child).getByRole('img', { name: /Lead child.*person/ });
    expect(lead.querySelector('img')).toHaveAttribute('src', '/api/files/lead-avatar-child');
    fireEvent.click(within(child).getByRole('button', { name: 'Name root' }));
    expect(screen.getByTestId('location')).toHaveTextContent('/spaces/root');
    expect(requests.filter(request => request.name === 'ExplorerRootSpaces')).toHaveLength(1);
    expect(requests.filter(request => request.name === 'ExplorerSpaceTree')).toHaveLength(memberView ? 0 : 1);
    expect(requests.filter(request => request.name === 'ExplorerMemberSpaces')).toHaveLength(memberView ? 1 : 0);
  });

  it('opens Spaces only on the server-side active roots, whole rows of the grid columns (24 at the default 4) at a time', async () => {
    const roots = Array.from({ length: 10 }, (_, i) => space(`r${i}`, 0, undefined, i % 2 ? 'ARCHIVED' : 'ACTIVE'));
    const { result, requests } = setup([rootSpaces(roots, 'next')], true, 'spaces');
    await waitFor(() => expect(result.current.spaces).toHaveLength(10));
    expect(result.current.hasMore).toBe(true);
    expect(requests.filter(request => request.name !== 'NativeConfiguration')).toEqual([
      { name: 'ExplorerRootSpaces', variables: { first: 24 } },
    ]);
  });

  it('continues with the next page on the next cursor, keeping subspaces under their root across pages', async () => {
    const { result, requests } = setup([
      tree([space('one', 0)], 'next/cursor=='),
      tree([space('one-a', 1, 'one'), space('two', 0)]),
    ]);
    await waitFor(() => expect(result.current.hasMore).toBe(true));
    await act(() => result.current.fetchMore());
    await waitFor(() => expect(result.current.spaces.map(card => card.id)).toEqual(['one', 'one-a', 'two']));
    expect(requests.filter(request => request.name === 'ExplorerSpaceTree').map(request => request.variables)).toEqual([
      { platform: foundationTestData().config.platformId },
      { platform: foundationTestData().config.platformId, after: 'next/cursor==' },
    ]);
    expect(result.current.hasMore).toBe(false);
  });

  it('shows no leads to an anonymous visitor, as legacy', async () => {
    const { result } = setup([tree([space('one', 0)])], false);
    await waitFor(() => expect(result.current.spaces).toHaveLength(1));
    expect(result.current.spaces[0].leads).toEqual([]);
  });

  it.each([false, true])('marks each public row across the same tree cursor (member: %s)', async authenticated => {
    const root: TreeSpace = { ...space('private-root', 0), audience: 'RESTRICTED', isContentPublic: false };
    const firstChild: TreeSpace = { ...space('public-child', 1, root.id), audience: 'PUBLIC', isContentPublic: false };
    const secondChild: TreeSpace = {
      ...space('public-child-next', 1, root.id),
      audience: 'PUBLIC',
      isContentPublic: false,
    };
    const { result, requests } = setup(
      [tree([root, firstChild], 'public-cursor'), tree([secondChild, space('private-child', 1, root.id)])],
      authenticated
    );
    const publicIds = () => result.current.spaces.filter(card => card.isPublicAudience === true).map(card => card.id);
    await waitFor(() => expect(result.current.spaces).toHaveLength(2));
    expect(publicIds()).toEqual([firstChild.id]);
    expect(result.current.spaces.find(card => card.id === firstChild.id)).toMatchObject({
      isPrivate: true,
      parent: { name: 'Name private-root' },
    });
    await act(() => result.current.fetchMore());
    await waitFor(() => expect(publicIds()).toEqual([firstChild.id, secondChild.id]));
    expect(requests.map(request => request.name)).toEqual([
      'NativeConfiguration',
      'ExplorerSpaceTree',
      'ExplorerSpaceTree',
    ]);
    expect(requests.at(-1)?.variables.after).toBe('public-cursor');
  });

  it('pages the member connection in server order and retains an independently listed subspace', async () => {
    const anchor = space('member-subspace', 1, 'unlisted');
    const child = space('member-child', 2, anchor.id);
    const { result, requests } = setup([
      tree([space('all-root', 0)]),
      memberSpaces([anchor], 'member-cursor'),
      memberSpaces([child, space('another-root', 0)]),
    ]);
    await waitFor(() => expect(result.current.spaces.map(card => card.id)).toEqual(['all-root']));
    act(() => result.current.setMembershipFilter('member'));
    await waitFor(() => expect(result.current.spaces.map(card => card.id)).toEqual([anchor.id]));
    expect(result.current.spaces[0]).toMatchObject({ depth: 1, hideAvatar: false, parent: undefined });
    await act(() => result.current.fetchMore());
    await waitFor(() =>
      expect(result.current.spaces.map(card => [card.id, card.parent?.name])).toEqual([
        [anchor.id, undefined],
        [child.id, 'Name member-subspace'],
        ['another-root', undefined],
      ])
    );
    expect(requests.slice(2)).toEqual([
      { name: 'ExplorerMemberSpaces', variables: {} },
      { name: 'ExplorerMemberSpaces', variables: { after: 'member-cursor' } },
    ]);
    act(() => result.current.setMembershipFilter('all'));
    await waitFor(() => expect(result.current.spaces.map(card => card.id)).toEqual(['all-root']));
    expect(requests).toHaveLength(4);
  });

  it('lists nothing when the server answers no readable platform', async () => {
    const { result } = setup([{ subtree: null }], false);
    await waitFor(() => expect(result.current.loading).toBe(false));
    expect(result.current.spaces).toEqual([]);
    expect(result.current.hasMore).toBeUndefined();
  });
});

describe('the native explorer search', () => {
  const searchSpace = (id: string, level: 'L0' | 'L1', membershipStatus = 'NONE') => ({
    ...space(id, level === 'L0' ? 0 : 1),
    membership: { __typename: 'Membership', status: membershipStatus },
  });
  const searchPage = (
    spaces: ReturnType<typeof searchSpace>[],
    cursor: string | null,
    total: number | null = spaces.length
  ) => ({
    search: [
      {
        __typename: 'SearchBucket',
        category: 'SPACES',
        cursor,
        total,
        hits: spaces.map(node => ({ __typename: 'SearchHit', matched: ['energie'], node })),
      },
    ],
  });
  type Answer = object | ApolloError | Promise<object>;

  function searchSetup(answers: Answer[]) {
    const requests: { name: string; variables: Record<string, unknown> }[] = [];
    const client = new ApolloClient({
      cache: createV2Cache(),
      link: new ApolloLink(
        operation =>
          new Observable(observer => {
            if (unseenDefaultRead(operation.operationName, false, observer)) return;
            requests.push({ name: operation.operationName, variables: operation.variables });
            const answer: Answer | undefined =
              operation.operationName === 'NativeConfiguration'
                ? { config: foundationTestData().config }
                : answers.shift();
            void Promise.resolve(answer).then(data => {
              if (data instanceof ApolloError) observer.error(data);
              else if (data) observer.next({ data });
              else observer.error(new Error(`Unexpected request ${operation.operationName}`));
              observer.complete();
            });
          })
      ),
    });
    const wrapper = ({ children }: PropsWithChildren) => (
      <ApolloProvider client={client}>
        <NativeFoundationContext
          value={{
            data: memberFoundationTestData(),
            loading: false,
            error: undefined,
            refetch: async () => ({}) as never,
          }}
        >
          {children}
        </NativeFoundationContext>
      </ApolloProvider>
    );
    const searches = () => requests.filter(request => request.name === 'NativeSpaceExplorerSearch');
    const view = renderHook(useSpaceExplorer, { wrapper });
    act(() => view.result.current.setTypeFilter('all'));
    return { ...view, searches, requests };
  }

  it('searches spaces and subspaces for the terms and asks the server to count', async () => {
    const { result, searches } = searchSetup([
      tree([space('one', 0)]),
      searchPage([searchSpace('a', 'L0'), searchSpace('a-1', 'L1')], null, 2),
    ]);
    await waitFor(() => expect(result.current.spaces.map(card => card.id)).toEqual(['one']));

    act(() => result.current.setSearchTerms(['energie']));

    await waitFor(() => expect(result.current.spaces.map(card => card.id)).toEqual(['a', 'a-1']));
    expect(result.current.spaces.map(card => card.depth)).toEqual([0, 1]);
    expect(searches()[0].variables.input).toMatchObject({
      terms: ['energie'],
      categories: ['SPACES'],
      size: 10,
    });
    expect(result.current.searchTotal).toBe(2);
  });

  it('keeps a running search when the browse read fails, as upstream keeps browsing and searching apart', async () => {
    let failBrowse: (error: ApolloError) => void = () => {};
    const browse = new Promise<object>(resolve => {
      failBrowse = error => resolve(error);
    });
    const { result, requests } = searchSetup([browse, searchPage([searchSpace('a', 'L0')], null, 1)]);
    // The browse read is in flight (it takes the first answer) before the search starts.
    await waitFor(() => expect(requests.map(request => request.name)).toContain('ExplorerSpaceTree'));

    act(() => result.current.setSearchTerms(['energie']));
    await waitFor(() => expect(result.current.spaces.map(card => card.id)).toEqual(['a']));

    await act(async () => failBrowse(new ApolloError({ networkError: new Error('browse failed') })));

    expect(result.current.spaces.map(card => card.id)).toEqual(['a']);
    expect(result.current.notServed).toBe(false);
  });

  it('fetches the next search page with the cursor, and offers nothing more once no cursor comes back', async () => {
    const first = Array.from({ length: 3 }, (_, index) => searchSpace(`a${index}`, 'L0'));
    const { result, searches } = searchSetup([
      tree([]),
      searchPage(first, 'c1', 4),
      searchPage([searchSpace('b', 'L0')], null, 4),
    ]);
    await waitFor(() => expect(result.current.loading).toBe(false));
    act(() => result.current.setSearchTerms(['energie']));
    await waitFor(() => expect(result.current.hasMore).toBe(true));

    await act(async () => result.current.fetchMore());

    await waitFor(() => expect(result.current.spaces).toHaveLength(4));
    expect(searches()[1].variables.input).toMatchObject({ cursors: { SPACES: 'c1' } });
    expect(result.current.hasMore).toBe(false);
  });

  it('discards a page that arrives after the terms changed, instead of merging it into the new search', async () => {
    let releaseStale: (page: object) => void = () => {};
    const stale = new Promise<object>(resolve => {
      releaseStale = resolve;
    });
    const { result } = searchSetup([
      tree([]),
      searchPage([searchSpace('a', 'L0')], 'c1', 2),
      stale,
      searchPage([searchSpace('x', 'L0')], null, 1),
    ]);
    await waitFor(() => expect(result.current.loading).toBe(false));
    act(() => result.current.setSearchTerms(['energie']));
    await waitFor(() => expect(result.current.hasMore).toBe(true));
    let pending: Promise<void> = Promise.resolve();
    act(() => {
      pending = result.current.fetchMore();
    });

    act(() => result.current.setSearchTerms(['water']));
    await waitFor(() => expect(result.current.spaces.map(card => card.id)).toEqual(['x']));
    await act(async () => {
      releaseStale(searchPage([searchSpace('b', 'L0')], 'c2', 2));
      await pending.catch(() => undefined);
    });

    expect(result.current.spaces.map(card => card.id)).toEqual(['x']);
  });

  it("reports the search's total, unless My Spaces filters it here or the server did not count", async () => {
    const { result } = searchSetup([
      tree([]),
      searchPage([searchSpace('a', 'L0', 'MEMBER'), searchSpace('b', 'L0')], null, 42),
      // My Spaces filters the same search here; only the membership browse read is sent.
      memberSpaces([]),
      searchPage([searchSpace('c', 'L0')], null, null),
    ]);
    expect(result.current.searchTotal).toBeUndefined();
    await waitFor(() => expect(result.current.loading).toBe(false));
    act(() => result.current.setSearchTerms(['energie']));
    await waitFor(() => expect(result.current.searchTotal).toBe(42));

    act(() => result.current.setMembershipFilter('member'));
    await waitFor(() => expect(result.current.spaces.map(card => card.id)).toEqual(['a']));
    expect(result.current.searchTotal).toBeUndefined();

    act(() => result.current.setMembershipFilter('all'));
    act(() => result.current.setSearchTerms(['other']));
    await waitFor(() => expect(result.current.spaces.map(card => card.id)).toEqual(['c']));
    expect(result.current.searchTotal).toBeUndefined();
  });

  it('asks the server for the shown Type, so its total counts only that Type (#10547)', async () => {
    const { result, searches } = searchSetup([
      tree([space('one', 0)]),
      searchPage([searchSpace('a', 'L0'), searchSpace('a-1', 'L1')], null, 2),
      searchPage([searchSpace('a', 'L0')], null, 1),
      searchPage([searchSpace('a-1', 'L1')], null, 1),
    ]);
    await waitFor(() => expect(result.current.spaces).toHaveLength(1));

    act(() => result.current.setSearchTerms(['energie']));
    await waitFor(() => expect(result.current.searchTotal).toBe(2));
    expect(searches()[0].variables.input).toMatchObject({ types: undefined });
    expect(result.current.searchTotalType).toBe('all');

    act(() => result.current.setTypeFilter('spaces'));
    await waitFor(() => expect(result.current.searchTotal).toBe(1));
    expect(searches()[1].variables.input).toMatchObject({ types: ['SPACE'] });
    expect(result.current.searchTotalType).toBe('spaces');

    act(() => result.current.setTypeFilter('subspaces'));
    await waitFor(() => expect(result.current.spaces.map(card => card.id)).toEqual(['a-1']));
    expect(searches()[2].variables.input).toMatchObject({ types: ['SUBSPACE'] });
    expect(result.current.searchTotalType).toBe('subspaces');
  });

  it('shows an empty result from an empty index as a served search', async () => {
    const { result } = searchSetup([tree([space('one', 0)]), searchPage([], null, 0)]);
    await waitFor(() => expect(result.current.spaces).toHaveLength(1));

    act(() => result.current.setSearchTerms(['energie']));

    await waitFor(() => expect(result.current.searchTotal).toBe(0));
    expect(result.current.spaces).toEqual([]);
    expect(result.current.notServed).toBe(false);
    expect(result.current.hasMore).toBe(false);
  });

  it('shows the not-available notice when search is off, sending the search once and keeping the page', async () => {
    vi.stubGlobal(
      'ResizeObserver',
      class {
        observe() {}
        unobserve() {}
        disconnect() {}
      }
    );
    const requests: string[] = [];
    const client = new ApolloClient({
      cache: createV2Cache(),
      link: new ApolloLink(
        operation =>
          new Observable(observer => {
            requests.push(operation.operationName);
            if (operation.operationName === 'NativeConfiguration') {
              observer.next({ data: { config: foundationTestData().config } });
            } else if (operation.operationName === 'NativeSpaceExplorerSearch') {
              // Search off: the root field answers UNAVAILABLE on its own path, with a 200.
              observer.next({
                data: null,
                errors: [{ message: 'unavailable', path: ['search'], extensions: { code: 'UNAVAILABLE' } }],
              });
            } else {
              observer.next({ data: rootSpaces([space('one', 0)]) });
            }
            observer.complete();
          })
      ),
    });
    render(
      <ApolloProvider client={client}>
        <NativeFoundationContext
          value={{
            data: memberFoundationTestData(),
            loading: false,
            error: undefined,
            refetch: async () => ({}) as never,
          }}
        >
          <MemoryRouter initialEntries={['/spaces']}>
            <Error40XBoundary errorComponent={() => <p>Unexpected failure</p>}>
              <SpaceExplorerPage />
            </Error40XBoundary>
          </MemoryRouter>
        </NativeFoundationContext>
      </ApolloProvider>
    );
    await screen.findByRole('heading', { name: 'Name one' });

    const input = screen.getByPlaceholderText('spaces.searchPlaceholder');
    fireEvent.change(input, { target: { value: 'energie' } });
    fireEvent.keyDown(input, { key: 'Enter' });

    await screen.findByText('tabs.unavailable');
    expect(screen.queryByText('Unexpected failure')).not.toBeInTheDocument();
    expect(requests.filter(name => name === 'NativeSpaceExplorerSearch')).toHaveLength(1);
  });

  it('shows the not-available state when the server refuses the search, without failing the page', async () => {
    const refused = new ApolloError({
      graphQLErrors: [
        {
          message: 'Cannot query field "search"',
          locations: [{ line: 2, column: 3 }],
          extensions: { code: 'VALIDATION' },
        },
      ],
    });
    const { result } = searchSetup([tree([space('one', 0)]), refused]);
    await waitFor(() => expect(result.current.spaces).toHaveLength(1));

    act(() => result.current.setSearchTerms(['energie']));

    await waitFor(() => expect(result.current.notServed).toBe(true));
    expect(result.current.spaces).toEqual([]);
    expect(result.current.hasMore).toBe(false);
    expect(result.current.loadingSearchResults).toBe(false);
  });
});
