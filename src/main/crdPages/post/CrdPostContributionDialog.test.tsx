import { ApolloError } from '@apollo/client';
import { act, render, screen, waitFor } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import type { ReactNode } from 'react';
import { useState } from 'react';
import { afterEach, beforeEach, describe, expect, test, vi } from 'vitest';
import { CalloutDetailDialog } from '@/crd/components/callout/CalloutDetailDialog';
import { CrdPostContributionDialog } from './CrdPostContributionDialog';

type Link = { id: string; title: string | null; uri: string; description: string | null };

const state = vi.hoisted(() => ({
  createPost: vi.fn(),
  updatePost: vi.fn(),
  deleteContribution: vi.fn(),
  upsertLink: vi.fn(),
  deleteLink: vi.fn(),
  moveContribution: vi.fn(),
  notify: vi.fn(),
  uploading: false,
  mutationHookOptions: vi.fn(),
  settingsVariables: vi.fn(),
  post: undefined as unknown,
  callout: undefined as unknown,
  tree: undefined as unknown,
  treeSpace: vi.fn(),
}));

vi.mock('react-i18next', () => ({ useTranslation: () => ({ t: (key: string) => key }) }));

const screenSize = { isSmallScreen: false, isMediumScreen: false, isLargeScreen: true };
vi.mock('@/crd/hooks/useMediaQuery', () => ({ useScreenSize: () => screenSize }));

vi.mock('@/core/apollo/generated-v2/apollo-hooks', async importOriginal => ({
  ...(await importOriginal<typeof import('@/core/apollo/generated-v2/apollo-hooks')>()),
  usePostContributionSettingsQuery: (options: { variables: unknown; skip: boolean }) => {
    state.settingsVariables(options.variables, options.skip);
    return { data: options.skip ? undefined : { post: state.post }, loading: false };
  },
  usePostContributionCreateMutation: () => [state.createPost, { loading: false }],
  usePostContributionUpdateMutation: () => [state.updatePost, { loading: false }],
  usePostContributionUpsertLinkMutation: (options: unknown) => {
    state.mutationHookOptions('upsertLink', options);
    return [state.upsertLink];
  },
  usePostContributionDeleteLinkMutation: (options: unknown) => {
    state.mutationHookOptions('deleteLink', options);
    return [state.deleteLink];
  },
  usePostContributionMoveMutation: (options: unknown) => {
    state.mutationHookOptions('moveContribution', options);
    return [state.moveContribution];
  },
  useCalloutDeletePostMutation: () => [state.deleteContribution],
}));
// The callout post the page already holds (create mode) and the page's space tree (the move targets).
vi.mock('@/domain/collaboration/callout/useCalloutDetails/useCalloutDetails', () => ({
  useCachedPost: (id: string | undefined) => (id ? state.callout : undefined),
}));
vi.mock('@/domain/space/hooks/useSpacePage', async importOriginal => ({
  ...(await importOriginal<typeof import('@/domain/space/hooks/useSpacePage')>()),
  useSpaceTree: (space: string | undefined) => {
    state.treeSpace(space);
    return { tree: space ? state.tree : undefined };
  },
}));

vi.mock('@/core/ui/notifications/useNotification', () => ({ useNotification: () => state.notify }));
vi.mock('@/core/logging/sentry/log', () => ({ error: vi.fn() }));

// Editor / uploader surfaces are not what this spec exercises — stub them so the
// save handler's close behaviour is isolated from their data and DOM machinery.
vi.mock('@/crd/forms/markdown/MarkdownEditor', () => ({
  MarkdownEditor: ({ value, onChange }: { value: string; onChange: (next: string) => void }) => (
    <textarea aria-label="description" value={value} onChange={e => onChange(e.target.value)} />
  ),
}));
vi.mock('@/crd/forms/references/ReferencesEditor', () => ({
  ReferencesEditor: ({
    rows,
    onChange,
  }: {
    rows: { id?: string; name: string; uri: string; description?: string }[];
    onChange: (next: { id?: string; name: string; uri: string; description?: string }[]) => void;
  }) => (
    <>
      <button
        type="button"
        onClick={() => onChange([...rows, { name: 'New ref', uri: 'example.org', description: '' }])}
      >
        add-reference
      </button>
      <button
        type="button"
        onClick={() =>
          onChange([...rows, { name: 'New file', uri: '/api/files/0f8fad5b-d9cb-469f-a165-70867728950e' }])
        }
      >
        add-file-reference
      </button>
      <button type="button" onClick={() => onChange(rows.slice(1))}>
        remove-first-reference
      </button>
    </>
  ),
}));
vi.mock('@/crd/forms/tags-input', () => ({
  TagsInput: ({ value, onChange }: { value: string[]; onChange: (next: string[]) => void }) => (
    <button type="button" onClick={() => onChange([...value, 'alpha'])}>
      add-tag
    </button>
  ),
}));
// A native select in place of the Radix one, so a test can pick a post location.
vi.mock('@/crd/primitives/select', () => ({
  Select: ({
    value,
    onValueChange,
    children,
  }: {
    value: string;
    onValueChange: (value: string) => void;
    children: ReactNode;
  }) => (
    <select aria-label="postLocation.label" value={value} onChange={e => onValueChange(e.target.value)}>
      {children}
    </select>
  ),
  SelectTrigger: () => null,
  SelectValue: () => null,
  SelectContent: ({ children }: { children: ReactNode }) => <>{children}</>,
  SelectItem: ({ value, children }: { value: string; children: ReactNode }) => (
    <option value={value}>{children}</option>
  ),
}));
vi.mock('@/domain/storage/StorageBucket/StorageConfigContext', () => ({ useStorageConfigContext: () => undefined }));
vi.mock('@/main/crdPages/markdown/useMarkdownEditorIntegration', () => ({
  useMarkdownEditorIntegration: () => ({ onImageUpload: vi.fn(), iframeAllowedUrls: [], onError: vi.fn() }),
}));
vi.mock('@/main/crdPages/utils/useReferenceFileUpload', () => ({
  useReferenceFileUpload: () => ({ onFileUpload: vi.fn(), accept: '', canUpload: true, uploading: state.uploading }),
}));

const editProps = {
  mode: 'edit',
  calloutId: 'callout-1',
  postId: 'post-1',
  contributionId: 'contribution-1',
} as const;

const createProps = {
  mode: 'create',
  calloutId: 'callout-1',
} as const;

const nativePost = ({ links = [] as Link[], tags = [] as string[], canMove = false, canDelete = false } = {}) => ({
  id: 'post-1',
  contentKind: 'text',
  about: { displayName: 'Original title', description: 'Original description' },
  tags,
  links: links.map(link => ({ ...link, file: null, sortOrder: 0 })),
  can: { delete: canDelete, move: canMove },
});

const textCallout = {
  id: 'callout-1',
  contentKind: 'text',
  responseKind: 'text',
  allowedResponseTypes: ['post'],
  content: null,
};

const treeRow = (id: string, displayName: string, sortOrder: number, responseKind: string | null) => ({
  node: {
    id,
    entityType: 'post',
    contentKind: 'text',
    parentPost: null,
    sortOrder,
    responseKind,
    allowedResponseTypes: responseKind ? [responseKind === 'text' ? 'post' : responseKind] : [],
    about: { displayName },
  },
});

beforeEach(() => {
  vi.clearAllMocks();
  state.uploading = false;
  state.post = nativePost();
  state.callout = textCallout;
  state.tree = undefined;
  state.updatePost.mockResolvedValue({ data: {} });
  state.upsertLink.mockResolvedValue({ data: {} });
  state.deleteLink.mockResolvedValue({ data: {} });
  state.moveContribution.mockResolvedValue({ data: {} });
  state.createPost.mockResolvedValue({
    data: { createPost: { node: { id: 'post-new', entityType: 'post' } } },
  });
});

describe('CrdPostContributionDialog — save closes the dialog', () => {
  test('edit mode: saving a post response asks the owner to close the dialog', async () => {
    const user = userEvent.setup();
    const onOpenChange = vi.fn();

    render(<CrdPostContributionDialog {...editProps} open={true} onOpenChange={onOpenChange} />);

    const title = await screen.findByDisplayValue('Original title');
    await user.clear(title);
    await user.type(title, 'Edited title');

    await user.click(screen.getByRole('button', { name: 'callout.postSave' }));

    await waitFor(() => expect(state.updatePost).toHaveBeenCalledTimes(1));
    // The defect: the update fired but the dialog was never dismissed.
    await waitFor(() => expect(onOpenChange).toHaveBeenCalledWith(false));
  });

  test('edit mode: saving a task on a board closes the same dialog', async () => {
    const user = userEvent.setup();
    const onOpenChange = vi.fn();

    render(<CrdPostContributionDialog {...editProps} isTaskBoard={true} open={true} onOpenChange={onOpenChange} />);

    await user.click(await screen.findByRole('button', { name: 'callout.postSave' }));

    await waitFor(() => expect(state.updatePost).toHaveBeenCalledTimes(1));
    await waitFor(() => expect(onOpenChange).toHaveBeenCalledWith(false));
  });

  test('edit mode: the owner is told about the save before the dialog goes away', async () => {
    const user = userEvent.setup();
    const onOpenChange = vi.fn();
    const onUpdated = vi.fn(() => expect(onOpenChange).not.toHaveBeenCalled());

    render(<CrdPostContributionDialog {...editProps} open={true} onOpenChange={onOpenChange} onUpdated={onUpdated} />);

    await user.click(await screen.findByRole('button', { name: 'callout.postSave' }));

    // A board owner reacts to `onUpdated` by dismissing the focused-task layer,
    // so it has to fire on a successful save — and while the dialog is still up.
    await waitFor(() => expect(onUpdated).toHaveBeenCalledTimes(1));
    await waitFor(() => expect(onOpenChange).toHaveBeenCalledWith(false));
  });

  test('edit mode: a save that never happens leaves the dialog open with the input intact', async () => {
    const user = userEvent.setup();
    const onOpenChange = vi.fn();

    render(<CrdPostContributionDialog {...editProps} open={true} onOpenChange={onOpenChange} />);

    // An empty title fails validation, so the save is refused — closing is bound
    // to a successful save, not to the click.
    await user.clear(await screen.findByDisplayValue('Original title'));
    await user.click(screen.getByRole('button', { name: 'callout.postSave' }));

    await waitFor(() => expect(screen.getByRole('textbox', { name: 'description' })).toBeInTheDocument());
    expect(state.updatePost).not.toHaveBeenCalled();
    expect(onOpenChange).not.toHaveBeenCalled();
    expect(state.notify).not.toHaveBeenCalled();
  });

  test("edit mode: a refused reference change or move is left to the global error handler, which shows the server's reason", () => {
    render(<CrdPostContributionDialog {...editProps} open={true} onOpenChange={vi.fn()} />);

    for (const name of ['upsertLink', 'deleteLink', 'moveContribution']) {
      expect(state.mutationHookOptions).toHaveBeenCalledWith(name, undefined);
    }
  });
});

// workspace#070-contribution-notify-switch — off-by-default "Notify space members" switch (US1/US2).
describe('CrdPostContributionDialog — notify members switch (create mode)', () => {
  test('renders OFF for a plain response', async () => {
    render(<CrdPostContributionDialog {...createProps} open={true} onOpenChange={vi.fn()} />);

    const toggle = await screen.findByRole('switch', { name: 'forms.notifyMembers' });
    expect(toggle).toHaveAttribute('aria-checked', 'false');
  });

  test('renders OFF for a task on a Tasks board', async () => {
    render(<CrdPostContributionDialog {...createProps} isTaskBoard={true} open={true} onOpenChange={vi.fn()} />);

    const toggle = await screen.findByRole('switch', { name: 'forms.notifyMembers' });
    expect(toggle).toHaveAttribute('aria-checked', 'false');
  });

  test('submit untouched sends notify: false', async () => {
    const user = userEvent.setup();
    render(<CrdPostContributionDialog {...createProps} open={true} onOpenChange={vi.fn()} />);

    await user.type(screen.getByRole('textbox', { name: 'description' }), 'A description');
    await user.click(screen.getByRole('button', { name: 'callout.postCreate' }));

    await waitFor(() => expect(state.createPost).toHaveBeenCalledTimes(1));
    expect(state.createPost.mock.calls[0][0].variables).toMatchObject({ input: { notify: false } });
  });

  test('toggling the switch then submitting sends notify: true', async () => {
    const user = userEvent.setup();
    render(<CrdPostContributionDialog {...createProps} open={true} onOpenChange={vi.fn()} />);

    await user.click(await screen.findByRole('switch', { name: 'forms.notifyMembers' }));
    await user.type(screen.getByRole('textbox', { name: 'description' }), 'A description');
    await user.click(screen.getByRole('button', { name: 'callout.postCreate' }));

    await waitFor(() => expect(state.createPost).toHaveBeenCalledTimes(1));
    expect(state.createPost.mock.calls[0][0].variables).toMatchObject({ input: { notify: true } });
  });

  test('reopening after a successful create resets the switch to OFF', async () => {
    const user = userEvent.setup();
    const { rerender } = render(<CrdPostContributionDialog {...createProps} open={true} onOpenChange={vi.fn()} />);

    await user.click(await screen.findByRole('switch', { name: 'forms.notifyMembers' }));
    await user.type(screen.getByRole('textbox', { name: 'description' }), 'A description');
    await user.click(screen.getByRole('button', { name: 'callout.postCreate' }));
    await waitFor(() => expect(state.createPost).toHaveBeenCalledTimes(1));

    // Simulate the owner closing then reopening the dialog for the next contribution.
    rerender(<CrdPostContributionDialog {...createProps} open={false} onOpenChange={vi.fn()} />);
    rerender(<CrdPostContributionDialog {...createProps} open={true} onOpenChange={vi.fn()} />);

    const toggle = await screen.findByRole('switch', { name: 'forms.notifyMembers' });
    expect(toggle).toHaveAttribute('aria-checked', 'false');
  });

  test('edit mode renders no switch and the update path carries no notify key', async () => {
    const user = userEvent.setup();
    render(<CrdPostContributionDialog {...editProps} open={true} onOpenChange={vi.fn()} />);

    await screen.findByDisplayValue('Original title');
    expect(screen.queryByRole('switch', { name: 'forms.notifyMembers' })).not.toBeInTheDocument();

    await user.click(screen.getByRole('button', { name: 'callout.postSave' }));

    await waitFor(() => expect(state.updatePost).toHaveBeenCalledTimes(1));
    expect(state.updatePost.mock.calls[0][0].variables).not.toHaveProperty('sendNotification');
    expect(state.updatePost.mock.calls[0][0].variables).not.toHaveProperty('notify');
  });
});

const apolloRefusal = () =>
  new ApolloError({ graphQLErrors: [{ message: 'refused', extensions: { code: 'FORBIDDEN' } }] });

describe('CrdPostContributionDialog — native create (createPost)', () => {
  test('a response is a post of the callout response kind under the callout, its title and description its profile', async () => {
    const user = userEvent.setup();
    const onCreated = vi.fn();
    render(
      <CrdPostContributionDialog
        {...createProps}
        defaultDisplayName="My response"
        open={true}
        onOpenChange={vi.fn()}
        onCreated={onCreated}
      />
    );

    await user.type(screen.getByRole('textbox', { name: 'description' }), 'Body');
    await user.click(screen.getByRole('button', { name: 'callout.postCreate' }));

    await waitFor(() => expect(state.createPost).toHaveBeenCalledTimes(1));
    const options = state.createPost.mock.calls[0][0];
    expect(options.variables.input).toMatchObject({ parent: 'callout-1', stage: undefined, notify: false });
    expect(options.variables.input.blueprint).toMatchObject({ v: 1, root: 'post', labels: [], links: [] });
    expect(options.variables.input.blueprint.nodes).toEqual([
      {
        key: 'post',
        parent: null,
        type: 'post',
        data: { content_kind: 'text', settings: {}, response_policy: {} },
        profile: { display_name: 'My response', description: 'Body' },
        attributes: [],
      },
    ]);
    expect(options).toMatchObject({
      refetchQueries: ['SpaceTree', 'SpaceStageFeed', 'PostDetail', 'SpacePostResponses'],
      awaitRefetchQueries: true,
    });
    // No tags and no references typed: no follow-up writes.
    expect(state.updatePost).not.toHaveBeenCalled();
    expect(state.upsertLink).not.toHaveBeenCalled();
    await waitFor(() => expect(onCreated).toHaveBeenCalledWith({ id: 'post-new' }));
  });

  test('a task on a Tasks board is a task post that starts in the stage of the picked column', async () => {
    state.callout = {
      id: 'board-1',
      contentKind: 'task_board',
      responseKind: 'task',
      allowedResponseTypes: ['task'],
      content: {
        __typename: 'TaskBoardContent',
        framingKind: 'text',
        framing: null,
        columns: [
          { id: 'column-todo', name: 'To Do', sortOrder: 0 },
          { id: 'column-doing', name: 'In Progress', sortOrder: 1 },
        ],
        tasks: [],
      },
    };
    const user = userEvent.setup();
    render(
      <CrdPostContributionDialog
        mode="create"
        calloutId="board-1"
        taskColumn="In Progress"
        isTaskBoard={true}
        defaultDisplayName="A task"
        open={true}
        onOpenChange={vi.fn()}
      />
    );

    await user.click(screen.getByRole('button', { name: 'callout.taskCreate' }));

    await waitFor(() => expect(state.createPost).toHaveBeenCalledTimes(1));
    const { input } = state.createPost.mock.calls[0][0].variables;
    expect(input).toMatchObject({ parent: 'board-1', stage: 'column-doing' });
    expect(input.blueprint.nodes[0].data.content_kind).toBe('task');
  });

  test('tags and references follow up on the new post (updatePost tags, upsertLink as a reference)', async () => {
    const user = userEvent.setup();
    render(<CrdPostContributionDialog {...createProps} open={true} onOpenChange={vi.fn()} />);

    await user.click(screen.getByRole('button', { name: 'add-tag' }));
    await user.click(screen.getByRole('button', { name: 'add-reference' }));
    await user.click(screen.getByRole('button', { name: 'callout.postCreate' }));

    await waitFor(() => expect(state.upsertLink).toHaveBeenCalledTimes(1));
    expect(state.updatePost).toHaveBeenCalledWith({ variables: { id: 'post-new', tags: ['alpha'] } });
    expect(state.upsertLink).toHaveBeenCalledWith({
      variables: { owner: 'post-new', title: 'New ref', uri: 'https://example.org', description: undefined },
    });
  });

  test("a refused create shows the server's reason and leaves the dialog open", async () => {
    state.createPost.mockRejectedValue(apolloRefusal());
    const user = userEvent.setup();
    const onOpenChange = vi.fn();
    const onCreated = vi.fn();
    render(
      <CrdPostContributionDialog {...createProps} open={true} onOpenChange={onOpenChange} onCreated={onCreated} />
    );

    await user.click(screen.getByRole('button', { name: 'callout.postCreate' }));

    await waitFor(() => expect(state.notify).toHaveBeenCalledWith(expect.any(String), 'error', undefined));
    expect(onOpenChange).not.toHaveBeenCalled();
    expect(onCreated).not.toHaveBeenCalled();
    expect(state.upsertLink).not.toHaveBeenCalled();
  });
});

describe('CrdPostContributionDialog — native edit (post, updatePost, links)', () => {
  test('reads the response post and prefills its about, tags and links', async () => {
    state.post = nativePost({
      tags: ['one'],
      links: [{ id: 'link-1', title: 'Old ref', uri: 'https://old.example', description: 'About it' }],
    });
    const user = userEvent.setup();
    render(<CrdPostContributionDialog {...editProps} open={true} onOpenChange={vi.fn()} />);

    expect(await screen.findByDisplayValue('Original title')).toBeInTheDocument();
    expect(state.settingsVariables).toHaveBeenCalledWith({ id: 'post-1' }, false);

    await user.click(screen.getByRole('button', { name: 'callout.postSave' }));

    await waitFor(() => expect(state.updatePost).toHaveBeenCalledTimes(1));
    expect(state.updatePost).toHaveBeenCalledWith({
      variables: {
        id: 'post-1',
        about: { displayName: 'Original title', description: 'Original description' },
        tags: ['one'],
      },
      refetchQueries: ['PostContributionSettings'],
    });
    // The unchanged link is neither deleted nor recreated.
    expect(state.deleteLink).not.toHaveBeenCalled();
    expect(state.upsertLink).not.toHaveBeenCalled();
  });

  test('a removed reference is deleteLink and a new one upsertLink on the post', async () => {
    state.post = nativePost({
      links: [{ id: 'link-1', title: 'Old ref', uri: 'https://old.example', description: null }],
    });
    const user = userEvent.setup();
    render(<CrdPostContributionDialog {...editProps} open={true} onOpenChange={vi.fn()} />);

    await screen.findByDisplayValue('Original title');
    await user.click(screen.getByRole('button', { name: 'remove-first-reference' }));
    await user.click(screen.getByRole('button', { name: 'add-reference' }));
    await user.click(screen.getByRole('button', { name: 'callout.postSave' }));

    await waitFor(() => expect(state.updatePost).toHaveBeenCalledTimes(1));
    expect(state.deleteLink).toHaveBeenCalledWith({ variables: { id: 'link-1' } });
    expect(state.upsertLink).toHaveBeenCalledWith({
      variables: { owner: 'post-1', title: 'New ref', uri: 'https://example.org', description: undefined },
    });
  });

  test('an unchanged file reference is neither deleted nor recreated, and a new one keeps its file address', async () => {
    state.post = nativePost({
      links: [
        { id: 'link-1', title: 'Old file', uri: '/api/files/7c9e6679-7425-40de-944b-e07fc1f90ae7', description: null },
      ],
    });
    const user = userEvent.setup();
    render(<CrdPostContributionDialog {...editProps} open={true} onOpenChange={vi.fn()} />);

    await screen.findByDisplayValue('Original title');
    await user.click(screen.getByRole('button', { name: 'add-file-reference' }));
    await user.click(screen.getByRole('button', { name: 'callout.postSave' }));

    await waitFor(() => expect(state.updatePost).toHaveBeenCalledTimes(1));
    expect(state.deleteLink).not.toHaveBeenCalled();
    expect(state.upsertLink).toHaveBeenCalledTimes(1);
    expect(state.upsertLink).toHaveBeenCalledWith({
      variables: {
        owner: 'post-1',
        title: 'New file',
        uri: '/api/files/0f8fad5b-d9cb-469f-a165-70867728950e',
        description: undefined,
      },
    });
  });

  test("a refused update shows the server's reason and leaves the dialog open", async () => {
    state.updatePost.mockRejectedValue(apolloRefusal());
    const user = userEvent.setup();
    const onOpenChange = vi.fn();
    const onUpdated = vi.fn();
    render(<CrdPostContributionDialog {...editProps} open={true} onOpenChange={onOpenChange} onUpdated={onUpdated} />);

    await user.click(await screen.findByRole('button', { name: 'callout.postSave' }));

    await waitFor(() => expect(state.notify).toHaveBeenCalledWith(expect.any(String), 'error', undefined));
    expect(state.notify).not.toHaveBeenCalledWith('contribution.edit', 'success');
    expect(onUpdated).not.toHaveBeenCalled();
    expect(onOpenChange).not.toHaveBeenCalled();
  });

  test('the delete control follows the post can.delete verdict', async () => {
    state.post = nativePost({ canDelete: true });
    render(<CrdPostContributionDialog {...editProps} open={true} onOpenChange={vi.fn()} />);

    expect(await screen.findByRole('button', { name: 'callout.postDelete' })).toBeInTheDocument();
  });
});

describe('CrdPostContributionDialog — post location (space tree, movePost)', () => {
  const spaceTree = () => ({
    edges: [
      treeRow('callout-2', 'Second', 2, 'text'),
      treeRow('callout-1', 'First', 1, 'text'),
      treeRow('callout-links', 'Links', 0, 'link'),
      treeRow('board-1', 'Board', 3, 'task'),
      { node: { ...treeRow('response-9', 'A response', 0, null).node, parentPost: { id: 'callout-1' } } },
    ],
    pageInfo: { hasNextPage: false, endCursor: null },
  });

  test("lists the space's callouts collecting the response's kind, by sort order, and moves on save", async () => {
    state.post = nativePost({ canMove: true });
    state.tree = spaceTree();
    const user = userEvent.setup();
    render(<CrdPostContributionDialog {...editProps} calloutsSetId="space-1" open={true} onOpenChange={vi.fn()} />);

    const location = await screen.findByRole('combobox', { name: 'postLocation.label' });
    expect(state.treeSpace).toHaveBeenCalledWith('space-1');
    expect([...location.querySelectorAll('option')].map(option => option.textContent)).toEqual(['First', 'Second']);

    await user.selectOptions(location, 'callout-2');
    await user.click(screen.getByRole('button', { name: 'callout.postSave' }));

    await waitFor(() => expect(state.moveContribution).toHaveBeenCalledTimes(1));
    expect(state.moveContribution).toHaveBeenCalledWith({
      variables: { id: 'contribution-1', parent: 'callout-2' },
      refetchQueries: ['SpaceTree', 'SpaceStageFeed', 'PostDetail', 'SpacePostResponses'],
      awaitRefetchQueries: true,
    });
    // The in-place update runs first, so the destination never receives stale content.
    expect(state.updatePost.mock.invocationCallOrder[0]).toBeLessThan(
      state.moveContribution.mock.invocationCallOrder[0]
    );
    await waitFor(() => expect(state.notify).toHaveBeenCalledWith('postLocation.moved', 'success'));
  });

  test('without the move verdict the tree is not read and no location is offered', async () => {
    state.post = nativePost({ canMove: false });
    state.tree = spaceTree();
    render(<CrdPostContributionDialog {...editProps} calloutsSetId="space-1" open={true} onOpenChange={vi.fn()} />);

    await screen.findByDisplayValue('Original title');
    expect(state.treeSpace).not.toHaveBeenCalledWith('space-1');
    expect(screen.queryByRole('combobox', { name: 'postLocation.label' })).not.toBeInTheDocument();
  });

  test('a single callout collecting the kind offers no location', async () => {
    state.post = nativePost({ canMove: true });
    state.tree = {
      ...spaceTree(),
      edges: [treeRow('callout-1', 'First', 1, 'text'), treeRow('board-1', 'Board', 3, 'task')],
    };
    render(<CrdPostContributionDialog {...editProps} calloutsSetId="space-1" open={true} onOpenChange={vi.fn()} />);

    await screen.findByDisplayValue('Original title');
    expect(screen.queryByRole('combobox', { name: 'postLocation.label' })).not.toBeInTheDocument();
  });

  test('an unchanged location sends no move', async () => {
    state.post = nativePost({ canMove: true });
    state.tree = spaceTree();
    const user = userEvent.setup();
    render(<CrdPostContributionDialog {...editProps} calloutsSetId="space-1" open={true} onOpenChange={vi.fn()} />);

    await user.click(await screen.findByRole('button', { name: 'callout.postSave' }));

    await waitFor(() => expect(state.updatePost).toHaveBeenCalledTimes(1));
    expect(state.moveContribution).not.toHaveBeenCalled();
  });
});

describe('CrdPostContributionDialog — no save while files upload', () => {
  test('edit mode: Save is disabled and Cancel enabled while a reference file uploads', async () => {
    state.uploading = true;
    render(<CrdPostContributionDialog {...editProps} open={true} onOpenChange={vi.fn()} />);

    await screen.findByDisplayValue('Original title');
    expect(screen.getByRole('button', { name: 'callout.postSave' })).toBeDisabled();
    expect(screen.getByRole('button', { name: 'dialogs.cancel' })).toBeEnabled();
  });

  test('create mode: Create is disabled and Cancel enabled while a reference file uploads', async () => {
    state.uploading = true;
    render(<CrdPostContributionDialog {...createProps} open={true} onOpenChange={vi.fn()} />);

    expect(await screen.findByRole('button', { name: 'callout.postCreate' })).toBeDisabled();
    expect(screen.getByRole('button', { name: 'dialogs.cancel' })).toBeEnabled();
  });
});

describe('CrdPostContributionDialog — full screen on a small screen', () => {
  afterEach(() => {
    screenSize.isSmallScreen = false;
    vi.unstubAllGlobals();
  });

  const backArrow = () =>
    screen.getAllByRole('dialog').at(-1)?.querySelector('.lucide-chevron-left')?.closest('button') as HTMLButtonElement;

  const stubVisualViewport = (offsetTop: number, height: number) => {
    const viewport = Object.assign(new EventTarget(), { offsetTop, height });
    vi.stubGlobal('visualViewport', viewport);
    return viewport;
  };

  test('fills the screen and closes from a single back arrow', async () => {
    screenSize.isSmallScreen = true;
    const onOpenChange = vi.fn();
    render(<CrdPostContributionDialog {...editProps} open={true} onOpenChange={onOpenChange} />);

    const dialog = screen.getByRole('dialog');
    expect(dialog).toHaveClass(
      'inset-0',
      'max-w-none',
      'translate-x-0',
      'translate-y-0',
      'rounded-none',
      'border-none',
      // Without this the base dialog's margin below itself leaves a strip of the page showing.
      'max-h-none'
    );
    expect(dialog).not.toHaveClass('top-[50%]', 'left-[50%]', 'max-h-[90vh]', 'max-h-[calc(100dvh-2rem)]');
    expect(dialog.querySelector('.lucide-x')).toBeNull();
    expect(backArrow()).toHaveAccessibleName('calloutDialog.close');

    await userEvent.click(backArrow());
    expect(onOpenChange).toHaveBeenCalledWith(false);
  });

  test('asks before discarding unsaved changes when closed from the back arrow', async () => {
    screenSize.isSmallScreen = true;
    const user = userEvent.setup();
    const onOpenChange = vi.fn();
    render(<CrdPostContributionDialog {...editProps} open={true} onOpenChange={onOpenChange} />);

    await user.type(await screen.findByDisplayValue('Original title'), ' edited');
    await user.click(backArrow());

    expect(await screen.findByText('callout.postUnsavedCloseTitle')).toBeInTheDocument();
    expect(onOpenChange).not.toHaveBeenCalled();

    await user.click(screen.getByRole('button', { name: 'callout.postUnsavedCloseConfirm' }));
    expect(onOpenChange).toHaveBeenCalledWith(false);
  });

  test('follows the visual viewport, so the actions stay above the on-screen keyboard', () => {
    screenSize.isSmallScreen = true;
    const viewport = stubVisualViewport(0, 844);
    render(<CrdPostContributionDialog {...createProps} open={true} onOpenChange={vi.fn()} />);

    const dialog = screen.getByRole('dialog');
    expect(dialog).toHaveStyle({ top: '0px', height: '844px' });

    Object.assign(viewport, { offsetTop: 24, height: 460 });
    act(() => {
      viewport.dispatchEvent(new Event('resize'));
    });
    expect(dialog).toHaveStyle({ top: '24px', height: '460px', bottom: 'auto' });
  });

  test('wraps the actions so the submit button cannot be pushed off screen', () => {
    screenSize.isSmallScreen = true;
    render(<CrdPostContributionDialog {...createProps} open={true} onOpenChange={vi.fn()} />);

    expect(screen.getByRole('button', { name: 'callout.postCreate' }).parentElement).toHaveClass('flex-wrap');
  });

  test('closing from the back arrow over a full-screen post returns to the post', async () => {
    screenSize.isSmallScreen = true;
    const user = userEvent.setup();
    const onPostOpenChange = vi.fn();

    const PostWithEditForm = () => {
      const [editing, setEditing] = useState(false);
      return (
        <>
          <CalloutDetailDialog
            open={true}
            onOpenChange={onPostOpenChange}
            callout={{ id: 'c1', title: 'The post' }}
            commentsSlot={
              <button type="button" onClick={() => setEditing(true)}>
                edit
              </button>
            }
          />
          <CrdPostContributionDialog {...editProps} open={editing} onOpenChange={setEditing} />
        </>
      );
    };
    render(<PostWithEditForm />);
    await user.click(screen.getByRole('button', { name: 'edit' }));

    expect(screen.getByRole('dialog', { name: 'callout.editPost' })).toBeInTheDocument();
    await user.click(backArrow());

    await waitFor(() => expect(screen.queryByRole('dialog', { name: 'callout.editPost' })).not.toBeInTheDocument());
    expect(screen.getByRole('dialog', { name: 'The post' })).toBeInTheDocument();
    expect(onPostOpenChange).not.toHaveBeenCalled();
  });

  test('stays a centered box with its close button above a small screen', async () => {
    stubVisualViewport(0, 500);
    const user = userEvent.setup();
    const onOpenChange = vi.fn();
    render(<CrdPostContributionDialog {...editProps} open={true} onOpenChange={onOpenChange} />);

    const dialog = screen.getByRole('dialog');
    expect(dialog).toHaveClass('top-[50%]', 'left-[50%]', 'sm:max-w-3xl', 'max-h-[90vh]');
    expect(dialog).not.toHaveClass('inset-0');
    expect(dialog.style.height).toBe('');
    expect(screen.getByRole('button', { name: 'callout.postSave' }).parentElement).not.toHaveClass('flex-wrap');
    expect(dialog.querySelector('.lucide-chevron-left')).toBeNull();

    // The corner close button routes through the same unsaved-changes guard.
    await user.type(await screen.findByDisplayValue('Original title'), ' edited');
    await user.click(dialog.querySelector('.lucide-x')?.closest('button') as HTMLButtonElement);
    expect(await screen.findByText('callout.postUnsavedCloseTitle')).toBeInTheDocument();
    expect(onOpenChange).not.toHaveBeenCalled();
  });
});
