import { ApolloError } from '@apollo/client';
import { render, screen } from '@testing-library/react';
import { GraphQLError } from 'graphql';
import { beforeEach, describe, expect, test, vi } from 'vitest';
import CrdForumPage from './CrdForumPage';

vi.mock('react-i18next', () => ({
  useTranslation: () => ({ t: (key: string) => key, i18n: { language: 'en' } }),
}));

const routeParams = vi.fn<() => { categorySlug?: string }>(() => ({}));

vi.mock('react-router-dom', async importOriginal => ({
  ...((await importOriginal()) as object),
  useParams: () => routeParams(),
  useSearchParams: () => [new URLSearchParams(), vi.fn()],
}));

vi.mock('@/core/routing/useNavigate', () => ({ default: () => vi.fn() }));
vi.mock('@/core/routing/usePageTitle', () => ({ usePageTitle: () => {} }));

const postAt = (id: string, title: string, url: string | null = `/forum/discussion/${id}`) => ({
  id,
  handle: id,
  url,
  createdAt: '2023-11-14T22:13:20Z',
  about: { displayName: title },
  author: { id: 'user-1', actorType: 'user', url: '/user/u', about: { displayName: 'User', avatar: [] } },
  room: { id: `${id}-room`, messageCount: 0 },
});

// The forum read: `other` is archived (a category retired from the active list that posts still carry, and so must
// still resolve), and `future-category` is a handle this client build has never seen.
const categoryAt = (index: number, handle: string, posts: ReturnType<typeof postAt>[], extra: object = {}) => ({
  id: `category-${index}`,
  entityType: 'forum_category',
  handle,
  archived: false,
  can: { privileges: ['READ'] },
  posts,
  ...extra,
});

const forumCategories = () => [
  categoryAt(0, 'help', [postAt('d-1', 'A help post'), postAt('d-4', 'A post without a route', null)]),
  categoryAt(1, 'other', [postAt('d-2', 'An other post')], { archived: true }),
  categoryAt(2, 'future-category', [postAt('d-3', 'A future post')]),
];

const forumRead = vi.fn<() => { loading: boolean; data?: unknown; error?: unknown }>();

// The forum push (WP-LIVE1) is not what these tests exercise.
vi.mock('./useForumSubscription', () => ({ useForumSubscription: () => () => undefined }));
vi.mock('@/core/apollo/generated-v2/apollo-hooks', () => ({
  useForumPointersQuery: () => ({
    loading: false,
    data: { config: { pointers: { forumSpace: 'forum-1', releasesCategory: 'category-9' } } },
  }),
  useNativeForumQuery: () => ({ ...forumRead(), refetch: vi.fn() }),
  useForumCreateDiscussionMutation: () => [vi.fn(), { loading: false }],
  useForumUpdateDiscussionMutation: () => [vi.fn(), { loading: false }],
  useForumMoveDiscussionMutation: () => [vi.fn(), { loading: false }],
}));

vi.mock('@/core/apollo/hooks/useApolloErrorHandler', () => ({ useApolloErrorHandler: () => vi.fn() }));
vi.mock('@/crd/components/common/ContentUnavailable', () => ({
  ContentUnavailable: () => <output>content unavailable</output>,
}));

const serveForum = (categories = forumCategories()) =>
  forumRead.mockReturnValue({
    loading: false,
    data: { node: { id: 'forum-1', entityType: 'forum', can: { privileges: ['READ'] }, categories } },
  });

const discussions = ['d-1', 'd-2', 'd-3'];

const renderedItemCount = () => screen.getAllByRole('listitem').length;
const isRendered = (title: string) => screen.queryByText(title) !== null;

// Guards the page-level slug -> category resolution. `categoryFor` returning
// `undefined` means "no category filter", so a category page that fails to
// resolve does not render empty — it renders the entire forum. That failure
// mode is invisible in a build whose enum happens to know every category the
// server sends, which is why the fixture deliberately includes one it doesn't.
describe('CrdForumPage — category filtering', () => {
  beforeEach(() => {
    routeParams.mockReturnValue({});
    serveForum();
  });

  test('a category page the client build knows lists only that category', () => {
    routeParams.mockReturnValue({ categorySlug: 'help' });
    render(<CrdForumPage />);

    expect(renderedItemCount()).toBe(1);
    expect(isRendered('A help post')).toBe(true);
    expect(isRendered('An other post')).toBe(false);
  });

  test('a category page the client build does not know lists only that category, not the whole forum', () => {
    routeParams.mockReturnValue({ categorySlug: 'future-category' });
    render(<CrdForumPage />);

    expect(renderedItemCount()).toBe(1);
    expect(isRendered('A future post')).toBe(true);
    expect(isRendered('A help post')).toBe(false);
  });

  test('an archived category still filters its posts', () => {
    routeParams.mockReturnValue({ categorySlug: 'other' });
    render(<CrdForumPage />);

    expect(renderedItemCount()).toBe(1);
    expect(isRendered('An other post')).toBe(true);
  });

  test('the forum landing page lists every discussion that has a URL', () => {
    render(<CrdForumPage />);

    expect(renderedItemCount()).toBe(discussions.length);
    expect(isRendered('A post without a route')).toBe(false);
  });
});

describe('CrdForumPage — create verdict and read states', () => {
  beforeEach(() => {
    routeParams.mockReturnValue({});
  });

  test('Initiate shows only while some active category grants CREATE', () => {
    serveForum();
    const { unmount } = render(<CrdForumPage />);
    expect(screen.queryByText('list.initiate')).toBeNull();
    unmount();

    const categories = forumCategories();
    categories[0].can.privileges = ['READ', 'CREATE'];
    serveForum(categories);
    render(<CrdForumPage />);
    expect(screen.getByText('list.initiate')).toBeInTheDocument();
  });

  test('an archived category granting CREATE does not show Initiate', () => {
    const categories = forumCategories();
    categories[1].can.privileges = ['READ', 'CREATE'];
    serveForum(categories);
    render(<CrdForumPage />);
    expect(screen.queryByText('list.initiate')).toBeNull();
  });

  test('a forum read the server answers UNAVAILABLE shows the unavailable notice, not an empty forum', () => {
    forumRead.mockReturnValue({
      loading: false,
      error: new ApolloError({
        graphQLErrors: [new GraphQLError('unavailable', { path: ['node'], extensions: { code: 'UNAVAILABLE' } })],
      }),
    });
    render(<CrdForumPage />);
    expect(screen.getByText('content unavailable')).toBeInTheDocument();
    expect(screen.queryByText('list.empty.title')).toBeNull();
  });
});
