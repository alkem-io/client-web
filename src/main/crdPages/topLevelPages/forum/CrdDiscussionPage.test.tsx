import { render, screen, waitFor, within } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { MemoryRouter } from 'react-router-dom';
import { afterEach, beforeAll, describe, expect, test, vi } from 'vitest';
import { ForumDiscussionCategory } from '@/core/apollo/generated/graphql-schema';
import { ResolveState } from '@/core/apollo/generated-v2/graphql-schema';
import CrdDiscussionPage from './CrdDiscussionPage';

// Radix Select opens via pointer-capture APIs jsdom doesn't implement.
// These three stubs are the well-known minimum for exercising an actual
// open/select interaction in this environment (see @radix-ui/react-select
// issue trackers) — without them `hasPointerCapture` throws mid-click.
beforeAll(() => {
  if (!Element.prototype.hasPointerCapture) {
    Element.prototype.hasPointerCapture = () => false;
  }
  if (!Element.prototype.releasePointerCapture) {
    Element.prototype.releasePointerCapture = () => {};
  }
  if (!Element.prototype.scrollIntoView) {
    Element.prototype.scrollIntoView = () => {};
  }
});

vi.mock('react-i18next', () => ({
  useTranslation: () => ({ t: (key: string) => key, i18n: { language: 'en' } }),
}));

vi.mock('@/core/routing/useNavigate', () => ({ default: () => vi.fn() }));
vi.mock('@/core/apollo/hooks/useApolloErrorHandler', () => ({ useApolloErrorHandler: () => vi.fn() }));
vi.mock('@/main/crdPages/error/CrdNotFoundView', () => ({
  CrdRouteStatusView: ({ status }: { status: string }) => <div>route status {status}</div>,
}));

vi.mock('@/main/crdPages/topLevelPages/forum/DiscussionCommentsConnector', () => ({
  DiscussionCommentsConnector: ({ discussion }: { discussion: { room?: { id: string } | null } }) => (
    <div data-testid="comments-stub" data-room={discussion.room?.id} />
  ),
}));

vi.mock('@/crd/forms/markdown/MarkdownEditor', () => ({
  MarkdownEditor: ({ value }: { value: string }) => <div data-testid="markdown">{value}</div>,
}));
vi.mock('@/main/crdPages/markdown/useMarkdownEditorIntegration', () => ({
  useMarkdownEditorIntegration: () => ({ onImageUpload: vi.fn(), iframeAllowedUrls: [], onError: vi.fn() }),
}));

// The member categories grant CREATE; the editorial ones only when `editorCreates` is set.
const memberHandles = ['help', 'other', 'tips-and-tricks'];
const editorialHandles = ['releases', 'newsletter'];
const memberCategories = [
  ForumDiscussionCategory.Help,
  ForumDiscussionCategory.Other,
  ForumDiscussionCategory.TipsAndTricks,
];
let editorCreates = false;

const forumNode = () => ({
  id: 'forum-1',
  entityType: 'forum',
  can: { privileges: ['READ'] },
  categories: [...memberHandles, ...editorialHandles].map(handle => ({
    id: `category-${handle}`,
    entityType: 'forum_category',
    handle,
    archived: false,
    can: {
      privileges: memberHandles.includes(handle) || editorCreates ? ['READ', 'CREATE'] : ['READ'],
    },
    posts: [],
  })),
});

const postCan = { update: true, delete: true };

const discussion = () => ({
  id: 'discussion-1',
  entityType: 'post',
  handle: 'a-post',
  url: 'http://localhost:3000/forum/discussion/a-post',
  createdAt: '2023-11-14T22:13:20Z',
  about: { displayName: 'An existing post', description: 'Body' },
  author: { id: 'user-1', actorType: 'user', url: '/user/u', about: { displayName: 'User', avatar: [] } },
  room: { id: 'room-1', messageCount: 0, can: { createMessage: true, react: true, deleteAny: false } },
  can: { ...postCan, comment: true },
});

let resolveState: string = ResolveState.Ok;

vi.mock('@/core/apollo/generated-v2/apollo-hooks', async importOriginal => ({
  ...((await importOriginal()) as object),
  useForumPointersQuery: () => ({
    loading: false,
    data: { config: { pointers: { forumSpace: 'forum-1', releasesCategory: 'category-releases' } } },
  }),
  useNativeForumQuery: () => ({ loading: false, data: { node: forumNode() }, refetch: vi.fn() }),
  useNativeForumDiscussionQuery: () => ({
    loading: false,
    data: {
      resolve: {
        state: resolveState,
        node: resolveState === ResolveState.Ok ? discussion() : null,
        ancestors: [
          { id: 'forum-1', entityType: 'forum' },
          { id: 'category-other', entityType: 'forum_category', handle: 'other' },
        ],
      },
    },
  }),
  useForumDeleteDiscussionMutation: () => [vi.fn(), { loading: false }],
  useForumCreateDiscussionMutation: () => [vi.fn(), { loading: false }],
  useForumUpdateDiscussionMutation: () => [vi.fn(), { loading: false }],
  useForumMoveDiscussionMutation: () => [vi.fn(), { loading: false }],
}));

const renderPage = () =>
  render(
    <MemoryRouter initialEntries={['/forum/discussion/a-post']}>
      <CrdDiscussionPage />
    </MemoryRouter>
  );

const editorialCategories = [ForumDiscussionCategory.Releases, ForumDiscussionCategory.Newsletter];

const openEditCategoryListbox = async () => {
  const user = userEvent.setup();
  renderPage();

  const editButton = await screen.findByRole('button', { name: 'detail.edit' });
  await user.click(editButton);

  const categorySelect = await screen.findByRole('combobox');
  await user.click(categorySelect);

  return screen.findByRole('listbox');
};

const reset = () => {
  editorCreates = false;
  postCan.update = true;
  postCan.delete = true;
  resolveState = ResolveState.Ok;
};

// Guards the CrdDiscussionPage -> availableCategoriesFor wiring: the edit dialog offers the categories whose own
// verdict grants CREATE, plus the post's current category.
describe('CrdDiscussionPage — edit dialog category wiring', () => {
  afterEach(reset);

  test('a viewer whose editorial categories grant CREATE is offered them', async () => {
    editorCreates = true;

    const listbox = await openEditCategoryListbox();

    await waitFor(() => {
      expect(within(listbox).getAllByRole('option')).toHaveLength(memberCategories.length + editorialCategories.length);
    });
    const optionValues = within(listbox)
      .getAllByRole('option')
      .map(option => option.textContent);
    for (const category of editorialCategories) {
      expect(optionValues).toContain(`common.enums.discussion-category.${category}`);
    }
  });

  test('the edit dialog offers every creatable category, not the editorial ones without CREATE', async () => {
    const listbox = await openEditCategoryListbox();

    await waitFor(() => {
      expect(within(listbox).getAllByRole('option')).toHaveLength(memberCategories.length);
    });
    const optionValues = within(listbox)
      .getAllByRole('option')
      .map(option => option.textContent);
    expect(optionValues).toEqual(memberCategories.map(category => `common.enums.discussion-category.${category}`));
  });
});

describe('CrdDiscussionPage — edit/delete verdicts', () => {
  afterEach(reset);

  test('the post’s update and delete verdicts show the edit and delete actions', async () => {
    renderPage();

    expect(await screen.findByRole('button', { name: 'detail.edit' })).toBeInTheDocument();
    expect(await screen.findByRole('button', { name: 'detail.delete' })).toBeInTheDocument();
    // The discussion's comments room goes to the shared Matrix comments connector.
    expect(screen.getByTestId('comments-stub')).toHaveAttribute('data-room', 'room-1');
  });

  test('without the verdicts neither action shows', async () => {
    postCan.update = false;
    postCan.delete = false;

    renderPage();

    await screen.findByText('An existing post');
    expect(screen.queryByRole('button', { name: 'detail.edit' })).not.toBeInTheDocument();
    expect(screen.queryByRole('button', { name: 'detail.delete' })).not.toBeInTheDocument();
  });
});

describe('CrdDiscussionPage — resolve outcomes', () => {
  afterEach(reset);

  test('an unknown discussion URL shows not found', () => {
    resolveState = ResolveState.NotFound;
    renderPage();
    expect(screen.getByText('route status notFound')).toBeInTheDocument();
  });

  test('an unreadable discussion shows forbidden', () => {
    resolveState = ResolveState.Forbidden;
    renderPage();
    expect(screen.getByText('route status forbidden')).toBeInTheDocument();
  });
});
