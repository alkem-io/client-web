import { ApolloError } from '@apollo/client';
import { render, screen, waitFor } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { GraphQLError } from 'graphql';
import { beforeAll, beforeEach, describe, expect, test, vi } from 'vitest';
import { ForumDiscussionCategory } from '@/core/apollo/generated/graphql-schema';
import { ForumDiscussionFormConnector } from './ForumDiscussionFormConnector';

vi.mock('react-i18next', () => ({
  useTranslation: () => ({ t: (key: string) => key }),
}));

// Heavy deps unrelated to the disabled/enabled behavior under test — stub
// them so this stays a focused render check.
vi.mock('@/crd/forms/markdown/MarkdownEditor', () => ({
  MarkdownEditor: ({ value }: { value: string }) => <div data-testid="markdown">{value}</div>,
}));
vi.mock('@/main/crdPages/markdown/useMarkdownEditorIntegration', () => ({
  useMarkdownEditorIntegration: () => ({ onImageUpload: vi.fn(), iframeAllowedUrls: [], onError: vi.fn() }),
}));
const updatePost = vi.fn(async () => ({ data: {} }));
const movePost = vi.fn(async () => ({ data: {} }));
vi.mock('@/core/apollo/generated-v2/apollo-hooks', () => ({
  useForumCreateDiscussionMutation: () => [vi.fn(), { loading: false }],
  useForumUpdateDiscussionMutation: () => [updatePost, { loading: false }],
  useForumMoveDiscussionMutation: () => [movePost, { loading: false }],
}));
const handleError = vi.fn();
vi.mock('@/core/apollo/hooks/useApolloErrorHandler', () => ({ useApolloErrorHandler: () => handleError }));

// Radix Select opens via pointer-capture APIs jsdom doesn't implement.
beforeAll(() => {
  Element.prototype.hasPointerCapture ??= () => false;
  Element.prototype.releasePointerCapture ??= () => {};
  Element.prototype.scrollIntoView ??= () => {};
});

const categories = [
  { id: 'category-other', category: ForumDiscussionCategory.Other, archived: false, canCreate: true },
  { id: 'category-tips', category: ForumDiscussionCategory.TipsAndTricks, archived: false, canCreate: true },
];
vi.mock('@/core/routing/useNavigate', () => ({ default: () => vi.fn() }));

describe('ForumDiscussionFormConnector — category selector lock (A-05)', () => {
  test('the category Select is enabled while editing an existing discussion', () => {
    render(
      <ForumDiscussionFormConnector
        mode="update"
        categories={categories}
        discussion={{
          id: 'discussion-1',
          title: 'An existing post',
          description: 'Body',
          category: ForumDiscussionCategory.Other,
        }}
        availableCategories={[ForumDiscussionCategory.Other, ForumDiscussionCategory.TipsAndTricks]}
        onStateChange={vi.fn()}
        onCompleted={vi.fn()}
      />
    );

    const categorySelect = screen.getByRole('combobox');
    expect(categorySelect).not.toBeDisabled();
    expect(categorySelect).not.toHaveAttribute('data-disabled');
  });
});

describe('ForumDiscussionFormConnector — native writes', () => {
  test('saving an edit updates the post about and leaves an unchanged category in place', async () => {
    let submit = () => {};
    render(
      <ForumDiscussionFormConnector
        mode="update"
        categories={categories}
        discussion={{
          id: 'discussion-1',
          title: 'An existing post',
          description: 'Body',
          category: ForumDiscussionCategory.Other,
        }}
        availableCategories={[ForumDiscussionCategory.Other, ForumDiscussionCategory.TipsAndTricks]}
        onStateChange={state => {
          submit = state.submitForm;
        }}
        onCompleted={vi.fn()}
      />
    );
    await userEvent.setup().type(screen.getByRole('textbox'), ' edited');
    submit();

    await waitFor(() =>
      expect(updatePost).toHaveBeenCalledWith({
        variables: { id: 'discussion-1', about: { displayName: 'An existing post edited', description: 'Body' } },
      })
    );
    expect(movePost).not.toHaveBeenCalled();
  });
});

describe('ForumDiscussionFormConnector — category move', () => {
  beforeEach(() => {
    vi.clearAllMocks();
  });

  const renderEdit = (onCompleted = vi.fn()) => {
    let submit = () => {};
    render(
      <ForumDiscussionFormConnector
        mode="update"
        categories={categories}
        discussion={{
          id: 'discussion-1',
          title: 'An existing post',
          description: 'Body',
          category: ForumDiscussionCategory.Other,
        }}
        availableCategories={[ForumDiscussionCategory.Other, ForumDiscussionCategory.TipsAndTricks]}
        onStateChange={state => {
          submit = state.submitForm;
        }}
        onCompleted={onCompleted}
      />
    );
    return () => submit();
  };

  const chooseTipsAndTricks = async () => {
    const user = userEvent.setup();
    await user.click(screen.getByRole('combobox'));
    await user.click(
      await screen.findByRole('option', {
        name: `common.enums.discussion-category.${ForumDiscussionCategory.TipsAndTricks}`,
      })
    );
  };

  test('a new category moves the post first, then saves its fields', async () => {
    const onCompleted = vi.fn();
    const submit = renderEdit(onCompleted);
    await chooseTipsAndTricks();
    submit();

    await waitFor(() => expect(onCompleted).toHaveBeenCalled());
    expect(movePost).toHaveBeenCalledWith({ variables: { id: 'discussion-1', parent: 'category-tips' } });
    expect(updatePost).toHaveBeenCalledWith({
      variables: { id: 'discussion-1', about: { displayName: 'An existing post', description: 'Body' } },
    });
    expect(movePost.mock.invocationCallOrder[0]).toBeLessThan(updatePost.mock.invocationCallOrder[0]);
  });

  test('a refused move commits nothing: no field update, the dialog stays open with the refusal', async () => {
    const refusal = new ApolloError({
      graphQLErrors: [new GraphQLError('invalid', { path: ['movePost'], extensions: { code: 'VALIDATION' } })],
    });
    movePost.mockRejectedValueOnce(refusal);
    const onCompleted = vi.fn();
    const submit = renderEdit(onCompleted);
    await chooseTipsAndTricks();
    submit();

    await waitFor(() => expect(handleError).toHaveBeenCalledWith(refusal));
    expect(updatePost).not.toHaveBeenCalled();
    expect(onCompleted).not.toHaveBeenCalled();
  });
});
