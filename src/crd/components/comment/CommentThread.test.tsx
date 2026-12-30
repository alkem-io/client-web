import { act, fireEvent, render, screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { type ComponentProps, useState } from 'react';
import { beforeAll, describe, expect, test, vi } from 'vitest';
import type { ContributorPreviewData } from '@/crd/components/contributor/ContributorHoverCard';
import { dialogSubmitMarker } from '@/crd/lib/dialogSubmitShortcut';
import { Dialog, DialogContent, DialogTitle } from '@/crd/primitives/dialog';
import type { CommentData } from './types';

vi.mock('react-i18next', () => ({
  useTranslation: () => ({
    t: (key: string, opts?: { name?: string; time?: string }) => {
      const detail = opts?.name ?? opts?.time;
      return detail ? `${key}:${detail}` : key;
    },
  }),
}));

// Shared jsdom-safe avatar double from src/crd/primitives/__mocks__/avatar.tsx.
vi.mock('@/crd/primitives/avatar');

const { CommentThread } = await import('./CommentThread');

const comment: CommentData = {
  id: 'c1',
  author: { id: 'u1', name: 'Alice Smith' },
  content: 'hello there',
  timestamp: '2m ago',
  timestampMs: 1000,
  reactions: [],
  canDelete: false,
};

const noop = () => {};

type ThreadProps = Partial<Parameters<typeof CommentThread>[0]>;
const renderThread = (props: ThreadProps = {}) =>
  render(
    <CommentThread
      comments={[comment]}
      onReply={noop}
      onDelete={noop}
      onAddReaction={noop}
      onRemoveReaction={noop}
      {...props}
    />
  );

const openReply = () => fireEvent.click(screen.getByRole('button', { name: 'comments.reply' }));
const replyBox = () => screen.queryByRole('textbox', { name: 'comments.addComment' });
const submitReply = (text: string) => {
  const textarea = replyBox() as HTMLTextAreaElement;
  fireEvent.change(textarea, { target: { value: text } });
  fireEvent.keyDown(textarea, { key: 'Enter' });
};

const deferred = <T,>() => {
  let resolve!: (value: T) => void;
  const promise = new Promise<T>(res => {
    resolve = res;
  });
  return { promise, resolve };
};

const imageReply = { attachmentsEnabled: true, imagesOnly: true };

describe('CommentThread reply composer', () => {
  // The reply input scrolls itself into view on open; jsdom has no layout.
  beforeAll(() => {
    Element.prototype.scrollIntoView = vi.fn();
  });

  test('reports the open reply target on open and undefined on close', () => {
    const onReplyTargetChange = vi.fn();
    renderThread({ onReplyTargetChange });
    expect(onReplyTargetChange).not.toHaveBeenCalled();
    openReply();
    expect(onReplyTargetChange).toHaveBeenLastCalledWith('c1');
    openReply();
    expect(onReplyTargetChange).toHaveBeenLastCalledWith(undefined);
  });

  test('with reply input props, keeps the reply box open until onReply resolves, then closes it', async () => {
    const pending = deferred<boolean>();
    const onReply = vi.fn(() => pending.promise);
    renderThread({ onReply, replyInputProps: imageReply });
    openReply();
    submitReply('a reply');
    expect(onReply).toHaveBeenCalledWith('c1', 'a reply');
    expect(replyBox()).toBeInTheDocument();
    await act(async () => {
      pending.resolve(true);
      await pending.promise;
    });
    expect(replyBox()).not.toBeInTheDocument();
  });

  test('with reply input props, keeps the box open when onReply resolves false', async () => {
    const pending = deferred<boolean>();
    renderThread({ onReply: () => pending.promise, replyInputProps: imageReply });
    openReply();
    submitReply('a reply');
    await act(async () => {
      pending.resolve(false);
      await pending.promise;
    });
    expect(replyBox()).toBeInTheDocument();
  });

  test('reply toggles are ignored while replyTogglesLocked is set', () => {
    const onReplyTargetChange = vi.fn();
    const older: CommentData = { ...comment, id: 'c0', content: 'older', timestampMs: 500 };
    const props: ThreadProps = { comments: [comment, older], onReplyTargetChange, replyInputProps: imageReply };
    const { rerender } = renderThread(props);
    const rerenderThread = (replyTogglesLocked: boolean) =>
      rerender(
        <CommentThread
          comments={[comment]}
          onReply={noop}
          onDelete={noop}
          onAddReaction={noop}
          onRemoveReaction={noop}
          {...props}
          replyTogglesLocked={replyTogglesLocked}
        />
      );
    const replyButtons = () => screen.getAllByRole('button', { name: 'comments.reply' });
    // Newest first: c1, then c0.
    fireEvent.click(replyButtons()[0]);
    rerenderThread(true);
    // Opening another comment's reply while locked is ignored...
    fireEvent.click(replyButtons()[1]);
    expect(onReplyTargetChange).toHaveBeenLastCalledWith('c1');
    expect(document.getElementById('comment-reply-input-c0')).toBeNull();
    // ...and so is closing the open box.
    fireEvent.click(replyButtons()[0]);
    expect(onReplyTargetChange).toHaveBeenLastCalledWith('c1');
    expect(document.getElementById('comment-reply-input-c1')).toBeInTheDocument();
    rerenderThread(false);
    fireEvent.click(replyButtons()[1]);
    expect(onReplyTargetChange).toHaveBeenLastCalledWith('c0');
    expect(document.getElementById('comment-reply-input-c0')).toBeInTheDocument();
  });

  test('with reply input props, a synchronous void onReply still closes the box', async () => {
    const onReply = vi.fn();
    renderThread({ onReply, replyInputProps: imageReply });
    openReply();
    submitReply('a reply');
    await act(async () => {
      await Promise.resolve();
    });
    expect(onReply).toHaveBeenCalledWith('c1', 'a reply');
    expect(replyBox()).not.toBeInTheDocument();
  });

  test('without reply input props the box closes on submit, without waiting for onReply', () => {
    const pending = deferred<boolean>();
    const onReply = vi.fn(() => pending.promise);
    renderThread({ onReply });
    openReply();
    submitReply('a reply');
    expect(onReply).toHaveBeenCalledExactlyOnceWith('c1', 'a reply');
    expect(replyBox()).not.toBeInTheDocument();
    // Toggles are never held back, and a reopened box starts empty.
    openReply();
    expect(replyBox()).toHaveValue('');
  });
});

describe('CommentThread onMessageContributor', () => {
  test('is forwarded to replies, not only to top-level comments', async () => {
    const preview: ContributorPreviewData = {
      id: 'u2',
      type: 'user',
      name: 'Bob Builder',
      href: '/user/bob',
      canMessage: true,
    };
    const reply: CommentData = {
      ...comment,
      id: 'c2',
      parentId: 'c1',
      timestampMs: 2000,
      author: { id: 'u2', name: 'Bob Builder', profileUrl: '/user/bob', preview },
    };
    const onMessageContributor = vi.fn();
    renderThread({ comments: [comment, reply], onMessageContributor });

    await userEvent.hover(screen.getByRole('link', { name: 'Bob Builder' }));
    await userEvent.click(await screen.findByRole('button', { name: 'contributors.card.message' }));
    expect(onMessageContributor).toHaveBeenCalledWith(preview);
  });
});

describe('CommentThread editing', () => {
  beforeAll(() => {
    Element.prototype.scrollIntoView = vi.fn();
  });

  const root: CommentData = { ...comment, canEdit: true, canDelete: true };
  const reply: CommentData = {
    ...comment,
    id: 'c2',
    parentId: 'c1',
    content: 'a reply',
    timestampMs: 2000,
    canEdit: true,
  };

  // Holds the edited text the way the page does: filled in when an editor opens.
  const EditableThread = ({
    comments,
    editInputProps,
    onDialogSubmit,
    ...props
  }: Partial<ComponentProps<typeof CommentThread>> &
    Pick<ComponentProps<typeof CommentThread>, 'comments'> & { onDialogSubmit?: () => void }) => {
    const [text, setText] = useState('');
    return (
      <Dialog defaultOpen={true}>
        <DialogContent aria-describedby={undefined}>
          <DialogTitle>Post</DialogTitle>
          <CommentThread
            comments={comments}
            onReply={noop}
            onDelete={noop}
            onAddReaction={noop}
            onRemoveReaction={noop}
            onEdit={async () => true}
            onEditTargetChange={id => setText(comments.find(item => item.id === id)?.content ?? '')}
            editInputProps={{ value: text, onValueChange: setText, ...editInputProps }}
            {...props}
          />
          <button type="button" {...dialogSubmitMarker} onClick={onDialogSubmit}>
            Submit form
          </button>
        </DialogContent>
      </Dialog>
    );
  };

  const editButtons = () => screen.queryAllByRole('button', { name: 'comments.edit' });
  const editor = () => screen.queryByRole('textbox', { name: 'comments.editing' });
  const dialog = () => screen.queryByRole('dialog', { name: 'Post' });

  test('the submit shortcut of the dialog around it stays out, in the editor and after cancelling it', async () => {
    const onDialogSubmit = vi.fn();
    render(<EditableThread comments={[root]} onDialogSubmit={onDialogSubmit} />);
    await userEvent.click(editButtons()[0]);
    const cancel = screen.getByRole('button', { name: 'comments.editCancel' });
    fireEvent.keyDown(cancel, { key: 'Enter', ctrlKey: true });

    await userEvent.click(cancel);
    expect(editor()).not.toBeInTheDocument();
    fireEvent.keyDown(document.activeElement ?? document.body, { key: 'Enter', ctrlKey: true });
    expect(onDialogSubmit).not.toHaveBeenCalled();
  });

  test('Edit is offered on comments and replies that can be edited, and on no other', () => {
    const others: CommentData = { ...comment, id: 'c3', canDelete: true };
    const { rerender } = render(<EditableThread comments={[others]} />);
    expect(screen.getByRole('button', { name: 'comments.delete' })).toBeInTheDocument();
    expect(editButtons()).toHaveLength(0);
    rerender(<EditableThread comments={[others, root, reply]} />);
    expect(editButtons()).toHaveLength(2);
    rerender(<EditableThread comments={[others, { ...root, isDeleted: true }]} />);
    expect(editButtons()).toHaveLength(0);
  });

  test.each([
    ['comment', 0, 'c1', 'hello there'],
    ['reply', 1, 'c2', 'a reply'],
  ])('a %s is edited in place and saved, and focus returns to Edit', async (_kind, index, id, text) => {
    const onEdit = vi.fn(async () => true);
    render(<EditableThread comments={[root, reply]} onEdit={onEdit} />);
    await userEvent.click(editButtons()[index]);
    const field = editor() as HTMLTextAreaElement;
    expect(field).toHaveValue(text);
    expect(field).toHaveFocus();
    expect(field.selectionStart).toBe(text.length);
    expect(screen.queryByText(text, { selector: 'p' })).not.toBeInTheDocument();

    await userEvent.type(field, ', changed');
    await userEvent.click(screen.getByRole('button', { name: 'comments.editSave' }));
    expect(onEdit).toHaveBeenCalledExactlyOnceWith(id, `${text}, changed`);
    expect(editor()).not.toBeInTheDocument();
    expect(editButtons()[index]).toHaveFocus();
  });

  test('a save that fails keeps the editor and its text', async () => {
    render(<EditableThread comments={[root]} onEdit={async () => false} />);
    await userEvent.click(editButtons()[0]);
    await userEvent.type(editor() as HTMLElement, '!{Enter}');
    expect(editor()).toHaveValue('hello there!');
    expect(editor()).toHaveFocus();
  });

  test('a blank text cannot be saved', async () => {
    const onEdit = vi.fn(async () => true);
    render(<EditableThread comments={[root]} onEdit={onEdit} />);
    await userEvent.click(editButtons()[0]);
    await userEvent.clear(editor() as HTMLElement);
    await userEvent.type(editor() as HTMLElement, '  {Enter}');
    expect(screen.getByRole('button', { name: 'comments.editSave' })).toBeDisabled();
    expect(onEdit).not.toHaveBeenCalled();
  });

  test.each([
    ['Cancel', () => userEvent.click(screen.getByRole('button', { name: 'comments.editCancel' }))],
    ['Escape', () => userEvent.keyboard('{Escape}')],
  ])('%s leaves the comment as it was and the dialog open, and focus returns to Edit', async (_name, leave) => {
    const onEdit = vi.fn(async () => true);
    render(<EditableThread comments={[root]} onEdit={onEdit} />);
    await userEvent.click(editButtons()[0]);
    await userEvent.type(editor() as HTMLElement, ' and more');
    await leave();
    expect(editor()).not.toBeInTheDocument();
    expect(screen.getByText('hello there')).toBeInTheDocument();
    expect(onEdit).not.toHaveBeenCalled();
    expect(dialog()).toBeInTheDocument();
    expect(editButtons()[0]).toHaveFocus();
    // With the editor closed, Escape is the dialog's again.
    await userEvent.keyboard('{Escape}');
    expect(dialog()).not.toBeInTheDocument();
  });

  test('Escape with the mention list open closes that list and keeps the edit', async () => {
    const mentionSearch = vi.fn(async () => [{ id: 'u2', displayName: 'Neil' }]);
    render(<EditableThread comments={[root]} mentionSearch={mentionSearch} />);
    await userEvent.click(editButtons()[0]);
    const field = editor() as HTMLElement;
    await userEvent.type(field, ' @ne');
    await screen.findByText('Neil');
    // react-mentions reads the keyCode, which user-event leaves out.
    fireEvent.keyDown(field, { key: 'Escape', keyCode: 27 });
    expect(screen.queryByText('Neil')).not.toBeInTheDocument();
    expect(editor()).toHaveValue('hello there @ne');
    await userEvent.keyboard('{Escape}');
    expect(editor()).not.toBeInTheDocument();
    expect(dialog()).toBeInTheDocument();
  });

  test('Escape with the emoji picker opened by mouse closes the picker and keeps the edit', async () => {
    render(<EditableThread comments={[root]} />);
    await userEvent.click(editButtons()[0]);
    const trigger = screen.getByRole('button', { name: 'comments.reactions.add' });
    await userEvent.click(trigger);
    expect(trigger).toHaveAttribute('aria-expanded', 'true');
    trigger.focus();
    await userEvent.keyboard('{Escape}');
    expect(trigger).toHaveAttribute('aria-expanded', 'false');
    expect(editor()).toHaveValue('hello there');
    expect(dialog()).toBeInTheDocument();
  });

  test('Escape while an input method composes text keeps the edit and the dialog', async () => {
    render(<EditableThread comments={[root]} />);
    await userEvent.click(editButtons()[0]);
    fireEvent.keyDown(editor() as HTMLElement, { key: 'Escape', isComposing: true });
    expect(editor()).toHaveValue('hello there');
    expect(dialog()).toBeInTheDocument();
  });

  test('a confirmed save leaves focus where the author has moved it', async () => {
    const pending = deferred<boolean>();
    render(<EditableThread comments={[root, reply]} onEdit={() => pending.promise} />);
    await userEvent.click(editButtons()[0]);
    await userEvent.type(editor() as HTMLElement, '!{Enter}');
    const [elsewhere] = editButtons();
    elsewhere.focus();
    await act(async () => pending.resolve(true));
    expect(editor()).not.toBeInTheDocument();
    expect(elsewhere).toHaveFocus();
  });

  test('while an edit is being saved the editor can be neither left nor moved to another comment', async () => {
    const { rerender } = render(<EditableThread comments={[root, reply]} />);
    await userEvent.click(editButtons()[0]);
    rerender(<EditableThread comments={[root, reply]} editInputProps={{ disabled: true }} />);
    expect(screen.getByRole('button', { name: 'comments.editCancel' })).toBeDisabled();
    await userEvent.keyboard('{Escape}');
    await userEvent.click(editButtons()[0]);
    expect(editor()).toHaveValue('hello there');
    expect(dialog()).toBeInTheDocument();
  });

  test('opening another editor closes the first: one comment is edited at a time', async () => {
    render(<EditableThread comments={[root, reply]} />);
    await userEvent.click(editButtons()[0]);
    await userEvent.click(editButtons()[0]);
    expect(editor()).toHaveValue('a reply');
    expect(editor()).toHaveFocus();
    expect(screen.getByText('hello there')).toBeInTheDocument();
  });

  test('the editor takes no files', async () => {
    render(<EditableThread comments={[root]} />);
    await userEvent.click(editButtons()[0]);
    expect(screen.queryByRole('button', { name: /comments\.attachments/ })).not.toBeInTheDocument();
  });

  test('an edited comment says so, with the time for keyboard and assistive technology', async () => {
    const { rerender } = renderThread();
    expect(screen.queryByText('comments.edited')).not.toBeInTheDocument();
    rerender(
      <CommentThread
        comments={[{ ...comment, editedAt: '1m ago' }]}
        onReply={noop}
        onDelete={noop}
        onAddReaction={noop}
        onRemoveReaction={noop}
      />
    );
    const label = screen.getByRole('button', { name: 'comments.editedAt:1m ago' });
    expect(label).toHaveTextContent('comments.edited');
    act(() => label.focus());
    expect(await screen.findByRole('tooltip')).toHaveTextContent('comments.editedAt:1m ago');
  });
});
