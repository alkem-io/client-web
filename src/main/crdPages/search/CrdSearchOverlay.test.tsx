import { ApolloError, NetworkStatus } from '@apollo/client';
import { act, cleanup, fireEvent, render, screen } from '@testing-library/react';
import { beforeEach, describe, expect, it, vi } from 'vitest';
import type { SearchOverlayQuery } from '@/core/apollo/generated-v2/graphql-schema';
import { NOT_AVAILABLE_YET_KEY } from '@/core/apollo/hooks/nativeErrorWording';
import type { SearchOverlayProps } from '@/crd/components/search/SearchOverlay';
import { CrdSearchOverlay } from './CrdSearchOverlay';

const {
  overlay,
  searchContext,
  resolver,
  spaceShell,
  search,
  notify,
  legacySearch,
  navigate,
  card,
  serverErrorMessage,
} = vi.hoisted(() => ({
  // A result card reduced to a button that opens its href.
  card: (testId: string, key: string) => (props: Record<string, { href: string }> & { onClick: () => void }) => (
    <button type="button" data-testid={testId} onClick={props.onClick}>
      {props[key].href}
    </button>
  ),
  navigate: vi.fn(),
  overlay: vi.fn(),
  searchContext: vi.fn(),
  resolver: vi.fn(),
  spaceShell: vi.fn(),
  search: vi.fn(),
  notify: vi.fn(),
  serverErrorMessage: vi.fn((_error: unknown, fallback: string) => `server message (${fallback})`),
  legacySearch: vi.fn(),
}));

vi.mock('react-i18next', () => ({ useTranslation: () => ({ t: (key: string) => key }) }));
vi.mock('../../search/SearchContext', () => ({ useSearch: searchContext }));
vi.mock('react-router-dom', () => ({ useLocation: () => ({ pathname: '/root-space' }) }));
vi.mock('@/core/routing/routeResolutionQuery', () => ({
  routeResolutionQuery: { useResult: resolver },
  routeResolutionVariables: (pathname: string) => ({ url: pathname }),
}));
vi.mock('@/core/apollo/generated-v2/apollo-hooks', () => ({
  useSpacePageShellQuery: spaceShell,
  useSearchOverlayQuery: search,
}));
vi.mock('@/core/apollo/generated/apollo-hooks', () => ({ useSearchQuery: legacySearch }));
vi.mock('@/core/apollo/hooks/useApolloErrorHandler', () => ({
  useServerErrorMessage: () => serverErrorMessage,
}));
vi.mock('@/core/routing/useNavigate', () => ({ default: () => navigate }));
vi.mock('@/crd/components/space/SpaceCard', () => ({ SpaceCard: card('card', 'space') }));
vi.mock('@/crd/components/search/PostResultCard', () => ({ PostResultCard: card('card', 'post') }));
vi.mock('@/crd/components/search/ResponseResultCard', () => ({ ResponseResultCard: card('card', 'response') }));
vi.mock('@/crd/components/search/UserResultCard', () => ({ UserResultCard: card('card', 'user') }));
vi.mock('@/crd/components/search/OrgResultCard', () => ({ OrgResultCard: card('card', 'org') }));
vi.mock('@/core/ui/notifications/useNotification', () => ({ useNotification: () => notify }));
vi.mock('@/crd/components/search/SearchOverlay', () => ({
  SearchOverlay: (props: SearchOverlayProps) => {
    overlay(props);
    return null;
  },
}));

type Bucket = SearchOverlayQuery['search'][number];
type Hit = Bucket['hits'][number];

// The space route's prepared resolution, as the overlay reads it from the root route work.
const inRootSpace = () => {
  const root = { __typename: 'Space', id: 'root-space', entityType: 'space', kind: 'SPACE', depth: 0 };
  resolver.mockReturnValue({
    data: { resolve: { state: 'OK', remainder: [], node: root, ancestors: [], space: root } },
  });
};

const closeSearch = vi.fn();
const clearInitialQuery = vi.fn();
const props = () => overlay.mock.lastCall?.[0] as SearchOverlayProps;
const lastSearch = () => search.mock.lastCall?.[0];
const section = (id: string) => props().categories.find(category => category.id === id);

const engineering = { id: 'eng', url: '/eng', about: { displayName: 'Engineering', avatar: [] } };
const space = (id: string): Hit => ({
  matched: ['plan'],
  space: { ...engineering, id, url: `/${id}` },
  parentPost: null,
  node: {
    __typename: 'Space',
    id,
    entityType: 'space',
    url: `/${id}`,
    status: 'ACTIVE',
    isContentPublic: true,
    tags: [],
    depth: 0,
    about: { displayName: id, tagline: '', avatar: [], card: [] },
    leads: [],
  },
});
const post = (id: string): Hit => ({
  matched: ['plan'],
  space: engineering,
  parentPost: null,
  node: {
    __typename: 'Post',
    id,
    entityType: 'post',
    url: `/eng/${id}`,
    createdAt: '2026-11-01T00:00:00Z',
    about: { displayName: id },
    author: null,
  },
});
const document = (id: string): Hit => ({
  matched: ['plan'],
  space: engineering,
  parentPost: { id: 'callout', url: '/eng/callout', about: { displayName: 'Callout' } },
  node: {
    __typename: 'Document',
    id,
    entityType: 'document',
    url: `/eng/${id}`,
    docType: 'EXCALIDRAW',
    updatedAt: '2026-11-01T00:00:00Z',
  },
});
const actor = (id: string, entityType: 'user' | 'organization'): Hit => ({
  matched: ['plan'],
  space: null,
  parentPost: null,
  node: {
    __typename: entityType === 'user' ? 'User' : 'Organization',
    id,
    entityType,
    url: `/${entityType}/${id}`,
    about: { displayName: id, avatar: [] },
  },
});
const bucket = (category: string, hits: Hit[], cursor: string | null = null, total: number | null = null): Bucket => ({
  category,
  hits,
  cursor,
  total,
});

const contentBuckets: SearchOverlayQuery = {
  search: [
    bucket('SPACES', [space('s1')], 'c-spaces', 9),
    bucket('COLLABORATION_TOOLS', [post('p1')], null, 1),
    bucket('FRAMINGS', [document('d1')], 'c-framings', 3),
    bucket('CONTRIBUTIONS', [post('r1')], null, 1),
  ],
};
const contributors = (type: 'user' | 'organization', ids: string[], cursor: string | null, total: number | null) => ({
  search: [
    bucket(
      'CONTRIBUTORS',
      ids.map(id => actor(id, type)),
      cursor,
      total
    ),
  ],
});
const users = contributors('user', ['u1'], 'c-users', 1);
const organizations = contributors('organization', ['o1'], 'c-orgs', 1);

type Answer = { data?: SearchOverlayQuery; loading?: boolean; error?: ApolloError; fetchMore?: () => Promise<unknown> };
type SearchOptions = { variables: { input: { types?: string[] } } };
// The users and organizations searches are told apart from the content search by their one result type.
const serve = (answers: { content?: Answer; USER?: Answer; ORGANIZATION?: Answer }) =>
  search.mockImplementation(({ variables }: SearchOptions) => {
    const type = variables.input.types?.[0];
    const answer = type === 'USER' || type === 'ORGANIZATION' ? answers[type] : answers.content;
    return { loading: false, error: undefined, fetchMore: vi.fn(), ...answer };
  });
const served = (
  data: SearchOverlayQuery | undefined,
  fetchMore = vi.fn(() => Promise.resolve()),
  typed = { USER: users, ORGANIZATION: organizations }
) =>
  serve({
    content: { data, fetchMore },
    USER: { data: typed.USER, fetchMore },
    ORGANIZATION: { data: typed.ORGANIZATION, fetchMore },
  });

beforeEach(() => {
  vi.clearAllMocks();
  resolver.mockReturnValue(undefined);
  spaceShell.mockReturnValue({ loading: false });
  searchContext.mockReturnValue({ isOpen: true, closeSearch, clearInitialQuery });
  search.mockReturnValue({ data: undefined, loading: false, error: undefined, fetchMore: vi.fn() });
});

const openWith = (term: string) => {
  render(<CrdSearchOverlay />);
  act(() => props().onTagAdd(term));
};

describe('CrdSearchOverlay', () => {
  it.each([
    { id: 'posts', filter: 'whiteboards', category: 'FRAMINGS', unfilteredCount: 4 },
    { id: 'responses', filter: 'posts', category: 'CONTRIBUTIONS', unfilteredCount: 1 },
  ])(
    'keeps other results and the $id filter available during a narrowed request',
    ({ id, filter, category, unfilteredCount }) => {
      const fetchMore = vi.fn();
      let error: ApolloError | undefined;
      search.mockImplementation(({ variables, skip }) =>
        !skip && variables.input.categories.join(',') === category
          ? { loading: !error, networkStatus: error ? NetworkStatus.error : NetworkStatus.loading, error, fetchMore }
          : { data: contentBuckets, loading: false, fetchMore }
      );
      const mounted = render(<CrdSearchOverlay />);
      act(() => props().onTagAdd('plan'));
      act(() => section(id)?.onFilterChange(filter));

      expect(props().state).toBe('results');
      expect(section('spaces')?.count).toBe(9);
      const pending = render(<ul>{section(id)?.children}</ul>);
      expect(screen.getByRole('status')).toHaveTextContent('search.loading');
      pending.unmount();

      error = new ApolloError({ graphQLErrors: [{ message: 'unavailable', extensions: { code: 'UNAVAILABLE' } }] });
      mounted.rerender(<CrdSearchOverlay />);

      expect(props().state).toBe('results');
      expect(section('spaces')?.count).toBe(9);
      expect(section(id)?.activeFilter).toBe(filter);
      render(<ul>{section(id)?.children}</ul>);
      expect(screen.getByRole('alert')).toHaveTextContent(NOT_AVAILABLE_YET_KEY);
      act(() => section(id)?.onFilterChange('all'));
      expect(section(id)).toMatchObject({ activeFilter: 'all', count: unfilteredCount });
    }
  );

  it('filters posts and responses with independent server requests and continues the narrowed page', () => {
    const fetchMore = vi.fn(() => Promise.resolve());
    search.mockImplementation(({ variables }: { variables: { input: { categories: string[]; types?: string[] } } }) => {
      const { categories, types } = variables.input;
      const data =
        types?.[0] === 'WHITEBOARD' && categories[0] === 'FRAMINGS'
          ? { search: [bucket('FRAMINGS', [document('board')], 'filtered-posts', 2)] }
          : types?.[0] === 'POST'
            ? { search: [bucket('CONTRIBUTIONS', [post('response')], 'filtered-responses', 3)] }
            : contentBuckets;
      return { data, fetchMore, loading: false };
    });
    openWith('plan');
    act(() => section('posts')?.onFilterChange('whiteboards'));
    act(() => section('responses')?.onFilterChange('posts'));
    expect(section('posts')).toMatchObject({ activeFilter: 'whiteboards', count: 2 });
    expect(section('responses')).toMatchObject({ activeFilter: 'posts', count: 3 });
    expect(section('posts')?.filterOptions).toContainEqual({
      value: 'whiteboards',
      label: 'search.filters.whiteboards',
    });
    act(() => section('posts')?.onLoadMore());
    expect(fetchMore).toHaveBeenLastCalledWith(
      expect.objectContaining({
        variables: {
          input: expect.objectContaining({
            categories: ['FRAMINGS'],
            types: ['WHITEBOARD'],
            cursors: { FRAMINGS: 'filtered-posts' },
          }),
        },
      })
    );
    act(() => section('responses')?.onLoadMore());
    expect(fetchMore).toHaveBeenLastCalledWith(
      expect.objectContaining({
        variables: {
          input: expect.objectContaining({
            categories: ['CONTRIBUTIONS'],
            types: ['POST'],
            cursors: { CONTRIBUTIONS: 'filtered-responses' },
          }),
        },
      })
    );
  });

  it('asks nothing while there is no tag', () => {
    render(<CrdSearchOverlay />);
    expect(props().state).toBe('empty');
    expect(lastSearch()).toMatchObject({ skip: true });
    expect(legacySearch).not.toHaveBeenCalled();
  });

  it('asks the content buckets in one search and users and organisations each in their own typed search', () => {
    inRootSpace();
    openWith('plan');
    const asked = new Map(
      search.mock.calls.filter(([options]) => !options.skip).map(([options]) => [JSON.stringify(options), options])
    );
    const searchOf = (categories: string[], types?: string[]) => ({
      variables: { input: { terms: ['plan'], scope: 'root-space', categories, types, size: 4, cursors: undefined } },
      fetchPolicy: 'no-cache',
      skip: false,
    });
    expect([...asked.values()]).toHaveLength(3);
    expect([...asked.values()]).toEqual(
      expect.arrayContaining([
        searchOf(['SPACES', 'COLLABORATION_TOOLS', 'FRAMINGS', 'CONTRIBUTIONS']),
        searchOf(['CONTRIBUTORS'], ['USER']),
        searchOf(['CONTRIBUTORS'], ['ORGANIZATION']),
      ])
    );
  });

  it('waits for the prepared space route before starting the default scoped search', () => {
    resolver.mockReturnValue({ loading: true });
    const mounted = render(<CrdSearchOverlay />);
    act(() => props().onTagAdd('plan'));
    expect(props().state).toBe('loading');

    resolver.mockReturnValue({ loading: false });
    mounted.rerender(<CrdSearchOverlay />);
    expect(search.mock.calls.every(([options]) => options.skip)).toBe(true);

    inRootSpace();
    mounted.rerender(<CrdSearchOverlay />);

    expect(lastSearch()).toMatchObject({ skip: false, variables: { input: { scope: 'root-space' } } });
  });

  it('can search the entire platform when that scope was explicitly selected', () => {
    resolver.mockReturnValue({ loading: true });
    openWith('plan');
    act(() => props().onScopeChange?.('all'));

    expect(lastSearch()).toMatchObject({ skip: false, variables: { input: { scope: undefined } } });
  });

  it('counts users and organisations from their own typed totals on the first answer', () => {
    served(contentBuckets, undefined, {
      USER: contributors('user', ['u1', 'u2', 'u3', 'u4'], 'c-users', 4),
      ORGANIZATION: contributors('organization', ['o1', 'o2', 'o3', 'o4'], 'c-orgs', 14),
    });
    openWith('plan');
    expect(props().state).toBe('results');
    expect(props().categories.map(category => [category.id, category.count, category.hasMore])).toEqual([
      ['spaces', 9, true],
      ['posts', 4, true],
      ['responses', 1, false],
      ['users', 4, true],
      ['organizations', 14, true],
    ]);
    expect(props().allSidebarCategories.reduce((sum, category) => sum + category.count, 0)).toBe(32);
    expect(section('posts')?.filterOptions?.map(option => option.value)).toEqual([
      'all',
      'whiteboards',
      'memos',
      'documents',
    ]);
    expect(section('spaces')?.filterOptions?.map(option => option.value)).toEqual(['all', 'space', 'subspace']);

    cleanup();
    inRootSpace();
    served(contentBuckets, undefined, {
      USER: contributors('user', ['u1', 'u2', 'u3'], null, null),
      ORGANIZATION: contributors('organization', ['o1', 'o2'], null, null),
    });
    openWith('plan');
    expect(lastSearch().variables.input.scope).toBe('root-space');
    expect([section('users')?.count, section('organizations')?.count]).toEqual([3, 2]);
  });

  it('stays loading until the users and organisations searches answered, and is unavailable when one failed', () => {
    serve({ content: { data: contentBuckets }, USER: { data: users }, ORGANIZATION: { loading: true } });
    const mounted = render(<CrdSearchOverlay />);
    act(() => props().onTagAdd('plan'));
    expect(props().state).toBe('loading');

    serve({
      content: { data: contentBuckets },
      USER: { error: new ApolloError({ errorMessage: 'lost' }) },
      ORGANIZATION: { data: organizations },
    });
    mounted.rerender(<CrdSearchOverlay />);
    expect(props()).toMatchObject({ state: 'unavailable', unavailableMessage: 'apollo.errors.generic' });

    serve({
      content: { data: contentBuckets },
      USER: { data: users },
      ORGANIZATION: {
        error: new ApolloError({
          graphQLErrors: [{ message: 'unavailable', path: ['search'], extensions: { code: 'UNAVAILABLE' } }],
        }),
      },
    });
    mounted.rerender(<CrdSearchOverlay />);
    expect(props()).toMatchObject({ state: 'unavailable', unavailableMessage: NOT_AVAILABLE_YET_KEY });
    expect(notify).not.toHaveBeenCalled();
  });

  it('every bucket empty is no results', () => {
    const none = { search: [] };
    served(
      { search: contentBuckets.search.map(found => ({ ...found, hits: [], cursor: null, total: 0 })) },
      undefined,
      {
        USER: none,
        ORGANIZATION: none,
      }
    );
    openWith('nothing');
    expect(props().state).toBe('no-results');
  });

  it("a section's next page asks only its bucket with its cursor and appends the hits", async () => {
    const fetchMore = vi.fn(() => Promise.resolve());
    served(contentBuckets, fetchMore);
    openWith('plan');
    act(() => section('spaces')?.onLoadMore());
    expect(fetchMore).toHaveBeenCalledOnce();
    const [{ variables, updateQuery }] = fetchMore.mock.calls[0] as unknown as [
      {
        variables: { input: { categories: string[]; cursors: Record<string, string> } };
        updateQuery: (p: SearchOverlayQuery, r: { fetchMoreResult: SearchOverlayQuery }) => SearchOverlayQuery;
      },
    ];
    expect(variables.input).toMatchObject({ categories: ['SPACES'], cursors: { SPACES: 'c-spaces' }, size: 4 });
    const merged = updateQuery(contentBuckets, {
      fetchMoreResult: { search: [bucket('SPACES', [space('s2')], null, 9)] },
    });
    expect(merged.search[0].hits.map(found => found.node?.id)).toEqual(['s1', 's2']);
    expect(merged.search[0].cursor).toBeNull();
    expect(merged.search[2]).toBe(contentBuckets.search[2]);

    // The same page is not asked twice while the sentinel stays in view.
    act(() => section('spaces')?.onLoadMore());
    expect(fetchMore).toHaveBeenCalledOnce();
  });

  it('the posts section continues each of its buckets that has a cursor, and only those', () => {
    const fetchMore = vi.fn(() => Promise.resolve());
    served(contentBuckets, fetchMore);
    openWith('plan');
    act(() => section('posts')?.onLoadMore());
    expect(fetchMore).toHaveBeenCalledOnce();
    expect(fetchMore.mock.calls[0]).toMatchObject([
      { variables: { input: { categories: ['FRAMINGS'], cursors: { FRAMINGS: 'c-framings' } } } },
    ]);
  });

  it('can continue a section whose first page has no mappable cards', () => {
    const fetchMore = vi.fn(() => Promise.resolve());
    served({ search: [bucket('FRAMINGS', [], 'next-framing')] }, fetchMore);
    openWith('plan');

    expect(section('posts')?.hasMore).toBe(true);
    act(() => section('posts')?.onLoadMore());
    expect(fetchMore.mock.calls[0]).toMatchObject([
      { variables: { input: { categories: ['FRAMINGS'], cursors: { FRAMINGS: 'next-framing' } } } },
    ]);
    expect(section('responses')).toBeUndefined();
  });

  it('rejects an old page when returning to the same terms and allows its cursor again', () => {
    const fetchMore = vi.fn(() => Promise.resolve());
    served(contentBuckets, fetchMore);
    openWith('plan');
    act(() => section('spaces')?.onLoadMore());
    act(() => props().onTagAdd('energy'));
    expect(lastSearch().variables.input.terms).toEqual(['plan', 'energy']);
    act(() => props().onTagRemove(1));
    expect(lastSearch().variables.input.terms).toEqual(['plan']);
    const [{ updateQuery }] = fetchMore.mock.calls[0] as unknown as [
      { updateQuery: (p: SearchOverlayQuery, r: { fetchMoreResult: SearchOverlayQuery }) => SearchOverlayQuery },
    ];
    const next = { search: [bucket('SPACES', [space('stale')])] };
    expect(updateQuery(contentBuckets, { fetchMoreResult: next })).toBe(contentBuckets);
    act(() => section('spaces')?.onLoadMore());
    expect(fetchMore).toHaveBeenCalledTimes(2);
  });

  it('changing the scope restarts from page one', () => {
    inRootSpace();
    spaceShell.mockReturnValue({
      loading: false,
      data: { node: { id: 'root-space', entityType: 'space', about: { displayName: 'Root' } } },
    });
    served(contentBuckets);
    openWith('plan');
    expect(props().scope).toEqual({ currentSpaceName: 'Root', activeScope: 'Root' });
    act(() => props().onScopeChange?.('all'));
    expect(lastSearch().variables.input).toMatchObject({ scope: undefined, cursors: undefined });
  });

  it('a Type filter on the Spaces section asks the server for that Type', () => {
    served(contentBuckets);
    openWith('plan');
    act(() => section('spaces')?.onFilterChange('subspace'));
    expect(lastSearch().variables.input.types).toEqual(['SUBSPACE']);
  });

  it('a tag longer than the server accepts is cut to 128 characters before it is sent', () => {
    openWith(`  ${'é'.repeat(130)}  `);
    expect(lastSearch().variables.input.terms).toEqual(['é'.repeat(128)]);
  });

  it('a refused search shows the not-available notice and is not asked again', () => {
    search.mockReturnValue({
      data: undefined,
      loading: false,
      fetchMore: vi.fn(),
      error: new ApolloError({
        graphQLErrors: [{ message: 'unavailable', path: ['search'], extensions: { code: 'UNAVAILABLE' } }],
      }),
    });
    openWith('plan');
    expect(props()).toMatchObject({ state: 'unavailable', unavailableMessage: NOT_AVAILABLE_YET_KEY });
    expect(notify).not.toHaveBeenCalled();
  });

  it('a mixed HTTP GraphQL error reports the ordinary failure instead of the refusal', () => {
    const internal = { message: 'internal', path: ['search'], extensions: { code: 'INTERNAL' } };
    search.mockReturnValue({
      data: undefined,
      loading: false,
      fetchMore: vi.fn(),
      error: new ApolloError({
        networkError: Object.assign(new Error('HTTP error'), {
          result: { errors: [{ message: 'unavailable', extensions: { code: 'UNAVAILABLE' } }, internal] },
        }),
      }),
    });
    openWith('plan');
    expect(props()).toMatchObject({
      state: 'unavailable',
      unavailableMessage: 'server message (apollo.errors.generic)',
    });
    expect(serverErrorMessage).toHaveBeenLastCalledWith(
      expect.objectContaining({ graphQLErrors: [internal] }),
      'apollo.errors.generic'
    );
    expect(notify).not.toHaveBeenCalled();
  });

  it('a section is loading more only while its own page is on its way', async () => {
    let arrive: () => void = () => {};
    const fetchMore = vi.fn(() => new Promise<void>(resolve => (arrive = resolve)));
    served(contentBuckets, fetchMore);
    openWith('plan');
    expect(section('spaces')?.loadingMore).toBe(false);
    act(() => section('spaces')?.onLoadMore());
    expect(section('spaces')?.loadingMore).toBe(true);
    expect(section('posts')?.loadingMore).toBe(false);
    await act(async () => arrive());
    expect(section('spaces')?.loadingMore).toBe(false);
  });

  it('a failed page shows one message and is not asked again', async () => {
    const refusal = new ApolloError({
      graphQLErrors: [{ message: 'unavailable', path: ['search'], extensions: { code: 'UNAVAILABLE' } }],
    });
    const fetchMore = vi.fn(() => Promise.reject(refusal));
    served(contentBuckets, fetchMore);
    openWith('plan');
    await act(async () => section('spaces')?.onLoadMore());
    expect(notify).toHaveBeenCalledExactlyOnceWith(NOT_AVAILABLE_YET_KEY, 'error');
    expect(section('spaces')?.hasMore).toBe(false);
    act(() => section('spaces')?.onLoadMore());
    expect(fetchMore).toHaveBeenCalledOnce();
    act(() => section('spaces')?.onFilterChange('subspace'));
    expect(section('spaces')?.hasMore).toBe(true);
    await act(async () => section('spaces')?.onLoadMore());
    expect(fetchMore).toHaveBeenCalledTimes(2);
  });

  it.each([
    { id: 'posts', filter: 'whiteboards', category: 'FRAMINGS' },
    { id: 'responses', filter: 'posts', category: 'CONTRIBUTIONS' },
  ])('a failed $id page is not offered again after a filter round-trip', async ({ id, filter, category }) => {
    const fetchMore = vi.fn(() => Promise.reject(new Error('network')));
    served({ search: [bucket(category, [document('d1')], 'next', 3)] }, fetchMore);
    openWith('plan');
    await act(async () => section(id)?.onLoadMore());
    expect(section(id)?.hasMore).toBe(false);

    act(() => section(id)?.onFilterChange(filter));
    act(() => section(id)?.onFilterChange('all'));
    // The page was already asked in this search, so offering it again would be a control that does nothing.
    expect(section(id)?.hasMore).toBe(false);
    expect(fetchMore).toHaveBeenCalledOnce();
  });

  it('preserves the opened term and clears it from the context', () => {
    searchContext.mockReturnValue({ isOpen: true, initialQuery: 'climate', closeSearch, clearInitialQuery });
    render(<CrdSearchOverlay />);
    expect(clearInitialQuery).toHaveBeenCalledOnce();
    expect(props().tags).toEqual(['climate']);
    expect(lastSearch().variables.input.terms).toEqual(['climate']);
  });
  it('a card opens its entity and closes the overlay', () => {
    served(contentBuckets);
    openWith('plan');
    const { unmount } = render(<ul>{props().categories.map(category => category.children)}</ul>);
    const cards = screen.getAllByTestId('card');
    expect(cards.map(found => found.textContent)).toEqual([
      '/s1',
      '/eng/p1',
      '/eng/d1',
      '/eng/r1',
      '/user/u1',
      '/organization/o1',
    ]);
    for (const found of cards) fireEvent.click(found);
    expect(closeSearch).toHaveBeenCalledTimes(6);
    expect(navigate.mock.calls.map(([href]) => href)).toEqual(cards.map(found => found.textContent));
    unmount();
  });

  it('users and organisations each continue their own typed bucket', () => {
    const contentMore = vi.fn(() => Promise.resolve());
    const usersMore = vi.fn(() => Promise.resolve());
    const organizationsMore = vi.fn(() => Promise.resolve());
    serve({
      content: {
        data: { search: contentBuckets.search.map(found => ({ ...found, cursor: `c-${found.category}` })) },
        fetchMore: contentMore,
      },
      USER: { data: users, fetchMore: usersMore },
      ORGANIZATION: { data: organizations, fetchMore: organizationsMore },
    });
    openWith('plan');
    act(() => section('responses')?.onLoadMore());
    act(() => section('users')?.onLoadMore());
    act(() => section('organizations')?.onLoadMore());
    expect(contentMore.mock.calls.map(call => (call as unknown[])[0])).toMatchObject([
      { variables: { input: { categories: ['CONTRIBUTIONS'], cursors: { CONTRIBUTIONS: 'c-CONTRIBUTIONS' } } } },
    ]);
    const asked = (fetchMore: typeof usersMore) => fetchMore.mock.calls as unknown as [{ variables: object }][];
    expect(asked(usersMore).map(([options]) => options)).toMatchObject([
      { variables: { input: { categories: ['CONTRIBUTORS'], cursors: { CONTRIBUTORS: 'c-users' }, types: ['USER'] } } },
    ]);
    expect(asked(organizationsMore).map(([options]) => options)).toMatchObject([
      {
        variables: {
          input: { categories: ['CONTRIBUTORS'], cursors: { CONTRIBUTORS: 'c-orgs' }, types: ['ORGANIZATION'] },
        },
      },
    ]);
  });

  it('a section loads automatically until each paged bucket holds four pages', () => {
    const many = (prefix: string, count: number) => Array.from({ length: count }, (_, index) => `${prefix}${index}`);
    const narrowed = { search: [bucket('FRAMINGS', many('w', 4).map(document), 'c-whiteboards', 9)] };
    search.mockImplementation(({ variables }: { variables: { input: { categories: string[]; types?: string[] } } }) => {
      const { categories, types } = variables.input;
      const data =
        types?.[0] === 'USER'
          ? contributors('user', many('u', 12), 'c-users', 20)
          : types?.[0] === 'ORGANIZATION'
            ? contributors('organization', many('o', 16), 'c-orgs', 30)
            : types?.[0] === 'WHITEBOARD' && categories[0] === 'FRAMINGS'
              ? narrowed
              : {
                  search: [
                    bucket('SPACES', many('s', 12).map(space), 'c-spaces', 30),
                    bucket('COLLABORATION_TOOLS', many('p', 4).map(post), 'c-tools', 30),
                    bucket('FRAMINGS', many('d', 16).map(document), 'c-framings', 30),
                    bucket('CONTRIBUTIONS', many('r', 16).map(post), null, 16),
                  ],
                };
      return { data, loading: false, fetchMore: vi.fn() };
    });
    openWith('plan');
    const paging = (id: string) => ({ hasMore: section(id)?.hasMore, autoLoad: section(id)?.autoLoad });
    expect(paging('spaces')).toEqual({ hasMore: true, autoLoad: true });
    expect(paging('organizations')).toEqual({ hasMore: true, autoLoad: false });
    expect(paging('users')).toEqual({ hasMore: true, autoLoad: true });
    // Posts stops loading by itself once one of its paged buckets holds 16, though the other holds 4.
    expect(paging('posts')).toEqual({ hasMore: true, autoLoad: false });
    // A bucket without a next page holds no bound: there is nothing to load.
    expect(paging('responses')).toEqual({ hasMore: false, autoLoad: true });

    act(() => section('posts')?.onFilterChange('whiteboards'));
    expect(paging('posts')).toEqual({ hasMore: true, autoLoad: true });

    const contributorSearches = () =>
      new Set(
        search.mock.calls
          .filter(([options]) => !options.skip && options.variables.input.categories[0] === 'CONTRIBUTORS')
          .map(([options]) => JSON.stringify(options.variables))
      );
    const asked = contributorSearches();
    const contributorCards = () => [section('users'), section('organizations')].map(found => [found?.children].flat());
    const cards = contributorCards();
    act(() => section('spaces')?.onFilterChange('subspace'));
    expect(lastSearch().variables.input.types).toEqual(['SUBSPACE']);
    expect(contributorSearches()).toEqual(asked);
    expect(paging('users')).toEqual({ hasMore: true, autoLoad: true });
    expect(paging('organizations')).toEqual({ hasMore: true, autoLoad: false });
    expect(contributorCards().map(found => found.length)).toEqual(cards.map(found => found.length));
    expect(cards.map(found => found.length)).toEqual([12, 16]);
  });

  it('a failed users page is reported once and not asked again', async () => {
    const usersMore = vi.fn(() => Promise.reject(new Error('network')));
    const organizationsMore = vi.fn(() => Promise.resolve());
    serve({
      content: { data: contentBuckets },
      USER: { data: users, fetchMore: usersMore },
      ORGANIZATION: { data: organizations, fetchMore: organizationsMore },
    });
    openWith('plan');
    await act(async () => section('users')?.onLoadMore());
    expect(notify).toHaveBeenCalledExactlyOnceWith('apollo.errors.generic', 'error');
    expect(section('users')?.hasMore).toBe(false);
    act(() => section('users')?.onLoadMore());
    expect(usersMore).toHaveBeenCalledOnce();

    expect(section('organizations')?.hasMore).toBe(true);
    act(() => section('organizations')?.onLoadMore());
    expect(organizationsMore).toHaveBeenCalledOnce();
  });

  it('a page of an earlier search that fails shows nothing', async () => {
    let reject: (cause: unknown) => void = () => {};
    const fetchMore = vi.fn(
      () =>
        new Promise<void>((_resolve, fail) => {
          reject = fail;
        })
    );
    served(contentBuckets, fetchMore);
    openWith('plan');
    act(() => section('spaces')?.onLoadMore());
    act(() => props().onTagAdd('energy'));
    await act(async () => reject(new ApolloError({ errorMessage: 'lost' })));
    expect(notify).not.toHaveBeenCalled();
  });

  it('removing the last tag empties the overlay and asks nothing', () => {
    served(contentBuckets);
    openWith('plan');
    act(() => props().onTagRemove(0));
    expect(props()).toMatchObject({ state: 'empty', tags: [] });
    expect(lastSearch()).toMatchObject({ skip: true });
  });

  it('searching everywhere from a space widens the scope, and the space can be chosen again', () => {
    inRootSpace();
    openWith('plan');
    act(() => props().onSearchAll?.());
    expect(lastSearch().variables.input.scope).toBeUndefined();
    expect(props().onSearchAll).toBeUndefined();
    act(() => props().onScopeChange?.('Root'));
    expect(lastSearch().variables.input.scope).toBe('root-space');
  });

  it('closing the overlay clears the tags, the Type filter and the pages asked', () => {
    const fetchMore = vi.fn(() => Promise.resolve());
    served(contentBuckets, fetchMore);
    const { rerender } = render(<CrdSearchOverlay />);
    act(() => props().onTagAdd('plan'));
    act(() => section('spaces')?.onFilterChange('space'));
    act(() => section('spaces')?.onLoadMore());
    searchContext.mockReturnValue({ isOpen: false, closeSearch, clearInitialQuery });
    rerender(<CrdSearchOverlay />);
    expect(props()).toMatchObject({ tags: [], inputValue: '', state: 'empty' });
    searchContext.mockReturnValue({ isOpen: true, closeSearch, clearInitialQuery });
    rerender(<CrdSearchOverlay />);
    act(() => props().onTagAdd('plan'));
    expect(lastSearch().variables.input.types).toBeUndefined();
    act(() => section('spaces')?.onLoadMore());
    expect(fetchMore).toHaveBeenCalledTimes(2);
  });
});
