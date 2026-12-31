import { act, createEvent, fireEvent, render, screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { type ReactNode, useState } from 'react';
import { afterEach, beforeEach, describe, expect, test, vi } from 'vitest';
import type { ComposerAttachment } from './types';

const screenSize = vi.hoisted(() => ({ isSmallScreen: false, isMediumScreen: false, isLargeScreen: true }));

vi.mock('@/crd/hooks/useMediaQuery', async importOriginal => ({
  ...(await importOriginal<typeof import('@/crd/hooks/useMediaQuery')>()),
  useScreenSize: () => screenSize,
}));

vi.mock('react-i18next', () => ({
  useTranslation: () => ({
    t: (key: string, opts?: { name?: string; count?: number; max?: number }) =>
      key === 'comments.charCount' ? `${opts?.count}/${opts?.max}` : opts?.name ? `${key}:${opts.name}` : key,
  }),
}));

// Radix only mounts AvatarPrimitive.Image once the browser reports the image as
// loaded, which never happens in jsdom (same approach as ChatMessageBubble.test.tsx).
vi.mock('@/crd/primitives/avatar', () => ({
  Avatar: ({ children, className }: { children: ReactNode; className?: string }) => (
    <div className={className}>{children}</div>
  ),
  AvatarImage: ({ src, alt }: { src: string; alt: string }) => <img src={src} alt={alt} />,
  AvatarFallback: ({ children, className }: { children: ReactNode; className?: string }) => (
    <span className={className}>{children}</span>
  ),
}));

const { CommentInput } = await import('./CommentInput');

const getTextarea = () => screen.getByRole('textbox') as HTMLTextAreaElement;

test('mention markup keeps its actor ID and escaped name without consuming visible characters', () => {
  // The textarea shows `hi @A]n`: seven characters.
  const draft = 'hi [@A\\]n](11111111-1111-4111-8111-111111111111)';
  const onValueChange = vi.fn();
  const props = { onSubmit: vi.fn(), onValueChange, mentionSearch: vi.fn(), maxLength: 8 };
  const { rerender } = render(<CommentInput {...props} value={draft} />);

  expect(screen.getByText('7/8')).toBeInTheDocument();
  getTextarea().setSelectionRange(7, 7);
  const insertMention = screen.getByRole('button', { name: 'comments.mention' });
  fireEvent.click(insertMention);
  expect(onValueChange).toHaveBeenCalledExactlyOnceWith(`${draft}@`);

  rerender(<CommentInput {...props} value={`${draft}@`} />);
  getTextarea().setSelectionRange(8, 8);
  fireEvent.click(insertMention);
  expect(screen.getByText('8/8')).toBeInTheDocument();
  expect(onValueChange).toHaveBeenCalledTimes(1);
});

test('a picked mention is written as the escaped name and the actor id, and shown by its name', async () => {
  const actor = '11111111-1111-4111-8111-111111111111';
  const mentionSearch = vi.fn(async () => [{ id: actor, displayName: 'Neil [x]' }]);
  const onSubmit = vi.fn();
  render(<CommentInput onSubmit={onSubmit} mentionSearch={mentionSearch} />);

  fireEvent.change(getTextarea(), { target: { value: '@ne', selectionStart: 3, selectionEnd: 3 } });
  fireEvent.select(getTextarea());
  fireEvent.click(await screen.findByText('Neil [x]'));

  expect(getTextarea().value).toBe('@Neil [x] ');
  fireEvent.keyDown(getTextarea(), { key: 'Enter' });
  expect(onSubmit).toHaveBeenCalledExactlyOnceWith(`[@Neil [x\\]](${actor})`);
});

test('a stopped send asks for the mention to be picked again, in place of any attachment error', () => {
  const props = { onSubmit: vi.fn(), mentionSearch: vi.fn(), attachmentsEnabled: true, attachmentError: 'Too big' };
  const { rerender } = render(<CommentInput {...props} />);
  expect(screen.getByRole('alert')).toHaveTextContent('Too big');

  rerender(<CommentInput {...props} mentionUnresolved={true} />);
  expect(screen.getByRole('alert')).toHaveTextContent('comments.mentionUnresolved');
});

const typeAndSubmitWithEnter = (text: string) => {
  const textarea = getTextarea();
  fireEvent.change(textarea, { target: { value: text } });
  fireEvent.keyDown(textarea, { key: 'Enter' });
};

// Mirrors the chat connector: submitting synchronously flips `disabled` on
// (isSending), and it stays on until the send settles.
const SendingHarness = ({ onSubmit, value }: { onSubmit: (content: string) => void; value?: string }) => {
  const [sending, setSending] = useState(false);
  return (
    <div>
      <button type="button" onClick={() => setSending(false)}>
        settle
      </button>
      <CommentInput
        onSubmit={content => {
          onSubmit(content);
          setSending(true);
        }}
        refocusAfterSubmit={true}
        disabled={sending}
        value={value}
      />
    </div>
  );
};

describe('CommentInput placeholder', () => {
  test.each([
    ['plain textarea', undefined],
    ['mentions textarea', vi.fn()],
  ])('%s: comment wording by default, as placeholder and accessible name', (_name, mentionSearch) => {
    render(<CommentInput onSubmit={vi.fn()} mentionSearch={mentionSearch} />);

    expect(getTextarea()).toHaveAttribute('placeholder', 'comments.addComment');
    expect(getTextarea()).toHaveAccessibleName('comments.addComment');
  });

  test.each([
    ['plain textarea', undefined],
    ['mentions textarea', vi.fn()],
  ])('%s: a surface that is not a comment thread supplies its own wording', (_name, mentionSearch) => {
    render(<CommentInput onSubmit={vi.fn()} mentionSearch={mentionSearch} placeholder="Write a message…" />);

    expect(getTextarea()).toHaveAttribute('placeholder', 'Write a message…');
    expect(getTextarea()).toHaveAccessibleName('Write a message…');
  });
});

describe('CommentInput submit label', () => {
  test('labels the send button with submitLabel', () => {
    const { unmount } = render(<CommentInput onSubmit={vi.fn()} submitLabel="Save" />);
    const save = screen.getByRole('button', { name: 'Save' });
    expect(save).toHaveAttribute('title', 'Save');
    expect(save.querySelector('svg')).toHaveClass('lucide-check');
    unmount();

    render(<CommentInput onSubmit={vi.fn()} />);
    const send = screen.getByRole('button', { name: 'comments.send' });
    expect(send).not.toHaveAttribute('title');
    expect(send.querySelector('svg')).toHaveClass('lucide-send');
  });
});

describe('CommentInput refocusAfterSubmit', () => {
  test('send button click returns focus to the textarea', () => {
    render(<CommentInput onSubmit={vi.fn()} refocusAfterSubmit={true} />);

    fireEvent.change(getTextarea(), { target: { value: 'hello' } });
    const sendButton = screen.getByRole('button', { name: 'comments.send' });
    sendButton.focus();
    fireEvent.click(sendButton);

    expect(getTextarea()).toHaveFocus();
  });

  // iOS raises the keyboard and reveals the field only for a focus made inside
  // the gesture, and only when that focus is allowed to scroll.
  test('the focus happens during the send gesture and is allowed to scroll', () => {
    const focus = vi.spyOn(HTMLTextAreaElement.prototype, 'focus');
    try {
      render(<SendingHarness onSubmit={vi.fn()} />);

      fireEvent.change(getTextarea(), { target: { value: 'hello' } });
      focus.mockClear();
      fireEvent.click(screen.getByRole('button', { name: 'comments.send' }));

      // The send is still in flight here: nothing waited for it to settle.
      expect(getTextarea()).toHaveAttribute('aria-disabled', 'true');
      expect(focus).toHaveBeenCalledTimes(1);
      expect(focus).toHaveBeenCalledWith();
    } finally {
      focus.mockRestore();
    }
  });

  test('without the prop, focus is not forced back', () => {
    render(<CommentInput onSubmit={vi.fn()} />);

    fireEvent.change(getTextarea(), { target: { value: 'hello' } });
    const sendButton = screen.getByRole('button', { name: 'comments.send' });
    sendButton.focus();
    fireEvent.click(sendButton);

    expect(getTextarea()).not.toHaveFocus();
  });
});

// jsdom moves the focus in one step, so it does not have the gap in which a dialog takes the focus back when a node
// is removed. e2e/specs/commentBoxFocus.e2e.spec.ts checks the result with Tab and clicks.
test('mentions: leaving a field with text removes nothing until the next control has the focus', async () => {
  render(<CommentInput onSubmit={vi.fn()} mentionSearch={vi.fn()} />);
  await userEvent.type(getTextarea(), 'Hello');
  const next = screen.getByRole('button', { name: 'comments.send' });
  const observer = new MutationObserver(() => {});
  observer.observe(document.body, { childList: true, subtree: true });
  const removed = () => observer.takeRecords().some(({ removedNodes }) => removedNodes.length > 0);

  fireEvent.focusOut(getTextarea(), { relatedTarget: next });
  expect(removed()).toBe(false);

  act(() => next.focus());
  expect(removed()).toBe(true);
  observer.disconnect();
});

// A natively disabled field loses focus in a browser, which on a phone drops
// the on-screen keyboard. jsdom does not blur on disable, so the attribute
// itself is what is asserted.
describe('CommentInput while a send is in flight', () => {
  test('the field keeps focus and is never natively disabled (Enter send)', () => {
    render(<SendingHarness onSubmit={vi.fn()} />);

    getTextarea().focus();
    typeAndSubmitWithEnter('hello');

    expect(getTextarea()).not.toHaveAttribute('disabled');
    expect(getTextarea()).toHaveAttribute('aria-disabled', 'true');
    expect(getTextarea()).toHaveClass('opacity-50');
    expect(getTextarea()).toHaveFocus();

    fireEvent.click(screen.getByRole('button', { name: 'settle' }));
    expect(getTextarea()).not.toHaveAttribute('disabled');
    expect(getTextarea()).not.toHaveAttribute('aria-disabled');
    expect(getTextarea()).not.toHaveClass('opacity-50');
  });

  test('the mentions field is not natively disabled either', () => {
    render(<CommentInput onSubmit={vi.fn()} mentionSearch={vi.fn()} disabled={true} />);

    expect(getTextarea()).not.toHaveAttribute('disabled');
    expect(getTextarea()).toHaveAttribute('aria-disabled', 'true');
  });

  test('Enter does not send a second time', () => {
    const onSubmit = vi.fn();
    render(<SendingHarness onSubmit={onSubmit} value="hello" />);

    fireEvent.keyDown(getTextarea(), { key: 'Enter' });
    fireEvent.keyDown(getTextarea(), { key: 'Enter' });

    expect(onSubmit).toHaveBeenCalledTimes(1);
    expect(screen.getByRole('button', { name: 'comments.send' })).toBeDisabled();
  });

  // The consumer clears the draft once the send is confirmed and restores the
  // sent text when it fails, so anything typed meanwhile would be lost.
  test('typing is ignored for a controlled draft', () => {
    const onValueChange = vi.fn();
    render(<CommentInput onSubmit={vi.fn()} disabled={true} value="sent text" onValueChange={onValueChange} />);

    fireEvent.change(getTextarea(), { target: { value: 'sent text and more' } });

    expect(onValueChange).not.toHaveBeenCalled();
    expect(getTextarea()).toHaveValue('sent text');
  });

  test('typing is ignored for a self-contained draft, and accepted again afterwards', () => {
    render(<SendingHarness onSubmit={vi.fn()} />);

    typeAndSubmitWithEnter('hello');
    expect(getTextarea()).toHaveValue('');

    fireEvent.change(getTextarea(), { target: { value: 'typed during the send' } });
    expect(getTextarea()).toHaveValue('');

    fireEvent.click(screen.getByRole('button', { name: 'settle' }));
    fireEvent.change(getTextarea(), { target: { value: 'next message' } });
    expect(getTextarea()).toHaveValue('next message');
  });
});

const ready: ComposerAttachment = { id: 'a1', name: 'photo.png', status: 'ready', mimeType: 'image/png' };
const uploading: ComposerAttachment = { id: 'a2', name: 'big.pdf', status: 'uploading', mimeType: 'application/pdf' };
const failed: ComposerAttachment = { id: 'a3', name: 'broken.png', status: 'error', mimeType: 'image/png' };

describe('CommentInput attachments', () => {
  test('imagesOnly renders the image button with the "Add image" name and image chips', () => {
    const { container } = render(
      <CommentInput onSubmit={vi.fn()} attachmentsEnabled={true} imagesOnly={true} attachments={[ready]} />
    );
    const button = screen.getByRole('button', { name: 'comments.attachments.addImage' });
    expect(button.querySelector('svg')).toHaveClass('lucide-image-plus');
    expect(screen.queryByRole('button', { name: 'comments.attachments.attach' })).not.toBeInTheDocument();
    const chip = screen.getByText('photo.png').closest('li') as HTMLElement;
    expect(chip.querySelector('svg')).toHaveClass('lucide-image');
    expect(container.querySelector('.lucide-paperclip')).toBeNull();
  });

  test('without imagesOnly the paperclip button and label are unchanged', () => {
    render(<CommentInput onSubmit={vi.fn()} attachmentsEnabled={true} attachments={[ready]} />);
    const button = screen.getByRole('button', { name: 'comments.attachments.attach' });
    expect(button.querySelector('svg')).toHaveClass('lucide-paperclip');
    expect(screen.queryByRole('button', { name: 'comments.attachments.addImage' })).not.toBeInTheDocument();
    const chip = screen.getByText('photo.png').closest('li') as HTMLElement;
    expect(chip.querySelector('svg')).toHaveClass('lucide-paperclip');
  });

  test('does not render the attach affordance unless attachments are enabled', () => {
    render(<CommentInput onSubmit={vi.fn()} />);
    expect(screen.queryByRole('button', { name: 'comments.attachments.attach' })).not.toBeInTheDocument();
  });

  test('picking files reports them to onAttachFiles', () => {
    const onAttachFiles = vi.fn();
    const { container } = render(
      <CommentInput onSubmit={vi.fn()} attachmentsEnabled={true} onAttachFiles={onAttachFiles} />
    );
    const fileInput = container.querySelector('input[type="file"]') as HTMLInputElement;
    const file = new File(['x'], 'a.png', { type: 'image/png' });
    fireEvent.change(fileInput, { target: { files: [file] } });
    expect(onAttachFiles).toHaveBeenCalledWith([file]);
  });

  test('renders a chip per staged attachment and removes on click', async () => {
    const onRemoveAttachment = vi.fn();
    render(
      <CommentInput
        onSubmit={vi.fn()}
        attachmentsEnabled={true}
        attachments={[ready]}
        onRemoveAttachment={onRemoveAttachment}
      />
    );
    expect(screen.getByText('photo.png')).toBeInTheDocument();
    await userEvent.click(screen.getByRole('button', { name: 'comments.attachments.removeAttachment:photo.png' }));
    expect(onRemoveAttachment).toHaveBeenCalledWith('a1');
  });

  // The consumer snapshots the ready document ids BEFORE awaiting the send
  // mutation, so a removal accepted mid-send drops the chip while the message
  // still ships that attachment — the user sees one thing and the room gets
  // another. `disabled` is the in-flight-send signal ChatThreadView passes down.
  test('attachment removal is blocked while a send is in flight', async () => {
    const onRemoveAttachment = vi.fn();
    render(
      <CommentInput
        onSubmit={vi.fn()}
        disabled={true}
        attachmentsEnabled={true}
        attachments={[ready]}
        onRemoveAttachment={onRemoveAttachment}
      />
    );

    const remove = screen.getByRole('button', { name: 'comments.attachments.removeAttachment:photo.png' });
    expect(remove).toBeDisabled();
    await userEvent.click(remove);
    expect(onRemoveAttachment).not.toHaveBeenCalled();
  });

  // An aria-label describes the spinner but does not announce its insertion.
  // `<output>` carries an implicit role="status" + aria-live="polite", so the
  // chip appearing mid-upload is actually read out.
  test('an in-flight upload is announced through a live region, not just labelled', () => {
    render(<CommentInput onSubmit={vi.fn()} attachmentsEnabled={true} attachments={[uploading]} />);
    expect(screen.getByRole('status', { name: 'comments.attachments.uploading' })).toBeInTheDocument();
  });

  test('send is enabled for an attachment-only message (no text) once ready', async () => {
    const onSubmit = vi.fn();
    render(<CommentInput onSubmit={onSubmit} attachmentsEnabled={true} attachments={[ready]} />);
    const send = screen.getByRole('button', { name: 'comments.send' });
    expect(send).toBeEnabled();
    await userEvent.click(send);
    expect(onSubmit).toHaveBeenCalledWith('');
  });

  test('send is blocked while an attachment is still uploading', () => {
    render(<CommentInput onSubmit={vi.fn()} attachmentsEnabled={true} attachments={[uploading]} />);
    expect(screen.getByRole('button', { name: 'comments.send' })).toBeDisabled();
  });

  test('surfaces a validation/upload error as an alert', () => {
    render(<CommentInput onSubmit={vi.fn()} attachmentsEnabled={true} attachmentError="Too big" />);
    expect(screen.getByRole('alert')).toHaveTextContent('Too big');
  });

  test('shows the microphone beside the attach control only when onStartVoiceMessage is given', () => {
    const queryMicrophone = () => screen.queryByRole('button', { name: 'comments.attachments.recordVoice' });
    const onStartVoiceMessage = vi.fn();
    const props = { onSubmit: vi.fn(), attachmentsEnabled: true };
    const { rerender } = render(<CommentInput {...props} />);
    expect(queryMicrophone()).not.toBeInTheDocument();

    rerender(<CommentInput {...props} onStartVoiceMessage={onStartVoiceMessage} />);
    fireEvent.click(screen.getByRole('button', { name: 'comments.attachments.recordVoice' }));
    expect(onStartVoiceMessage).toHaveBeenCalledTimes(1);

    rerender(<CommentInput {...props} onStartVoiceMessage={onStartVoiceMessage} disabled={true} />);
    expect(queryMicrophone()).toBeDisabled();

    rerender(<CommentInput {...props} onStartVoiceMessage={onStartVoiceMessage} attachmentsEnabled={false} />);
    expect(queryMicrophone()).not.toBeInTheDocument();
  });

  describe('a failed attachment remains available for explicit retry', () => {
    test('Send submits with the failed file still selected', () => {
      const onSubmit = vi.fn();
      render(<CommentInput onSubmit={onSubmit} attachmentsEnabled={true} attachments={[ready, failed]} />);
      fireEvent.click(screen.getByRole('button', { name: 'comments.send' }));
      expect(onSubmit).toHaveBeenCalledWith('');
      expect(screen.getByText('broken.png')).toBeInTheDocument();
    });

    test('Enter also allows an explicit retry', () => {
      const onSubmit = vi.fn();
      render(<CommentInput onSubmit={onSubmit} attachmentsEnabled={true} attachments={[failed]} value="here you go" />);
      fireEvent.keyDown(screen.getByRole('textbox'), { key: 'Enter' });
      expect(onSubmit).toHaveBeenCalledWith('here you go');
    });

    test('the failed file is marked failed in text, not by colour alone', () => {
      render(<CommentInput onSubmit={vi.fn()} attachmentsEnabled={true} attachments={[ready, failed]} />);
      const [readyChip, failedChip] = screen.getAllByRole('listitem');
      expect(failedChip).toHaveTextContent('comments.attachments.failed');
      expect(readyChip).not.toHaveTextContent('comments.attachments.failed');
    });

    test('busy sending disables retry and removal', () => {
      render(<CommentInput onSubmit={vi.fn()} attachmentsEnabled={true} attachments={[failed]} disabled={true} />);
      expect(screen.getByRole('button', { name: 'comments.send' })).toBeDisabled();
      expect(screen.getByRole('button', { name: /comments.attachments.removeAttachment/ })).toBeDisabled();
    });
  });
});

describe('CommentInput drop and paste', () => {
  const image = new File(['png'], 'image.png', { type: 'image/png' });
  const fileTransfer = (files: File[]) => ({ types: ['Files'], files, dropEffect: 'none' });
  const clipboard = (files: File[], types: string[] = files.length ? ['Files'] : []) => ({
    files,
    types,
    getData: () => '',
  });
  // jsdom has no DragEvent, so relatedTarget can't come through the event init.
  const dragLeaveTo = (relatedTarget: Element) => {
    const event = createEvent.dragLeave(getTextarea(), { dataTransfer: fileTransfer([]) });
    Object.defineProperty(event, 'relatedTarget', { value: relatedTarget });
    fireEvent(getTextarea(), event);
  };

  test('dropping files feeds them to onAttachFiles without navigating away', () => {
    const onAttachFiles = vi.fn();
    render(<CommentInput onSubmit={vi.fn()} attachmentsEnabled={true} onAttachFiles={onAttachFiles} />);

    const transfer = fileTransfer([image]);
    expect(fireEvent.dragOver(getTextarea(), { dataTransfer: transfer })).toBe(false);
    expect(transfer.dropEffect).toBe('copy');
    expect(fireEvent.drop(getTextarea(), { dataTransfer: transfer })).toBe(false);

    expect(onAttachFiles).toHaveBeenCalledTimes(1);
    expect(onAttachFiles).toHaveBeenCalledWith([image]);
  });

  test('shows the drop target while files are dragged over the composer', () => {
    render(<CommentInput onSubmit={vi.fn()} attachmentsEnabled={true} onAttachFiles={vi.fn()} />);

    fireEvent.dragEnter(getTextarea(), { dataTransfer: fileTransfer([]) });
    expect(screen.getByText('comments.attachments.dropHint')).toBeInTheDocument();

    // Moving between the composer's own children keeps it.
    dragLeaveTo(screen.getByRole('button', { name: 'comments.send' }));
    expect(screen.getByText('comments.attachments.dropHint')).toBeInTheDocument();

    dragLeaveTo(document.body);
    expect(screen.queryByText('comments.attachments.dropHint')).not.toBeInTheDocument();

    fireEvent.dragOver(getTextarea(), { dataTransfer: fileTransfer([]) });
    fireEvent.drop(getTextarea(), { dataTransfer: fileTransfer([image]) });
    expect(screen.queryByText('comments.attachments.dropHint')).not.toBeInTheDocument();
  });

  test('a text drag is left to the textarea', () => {
    const onAttachFiles = vi.fn();
    render(<CommentInput onSubmit={vi.fn()} attachmentsEnabled={true} onAttachFiles={onAttachFiles} />);

    const transfer = { types: ['text/plain'], files: [], dropEffect: 'none' };
    expect(fireEvent.dragOver(getTextarea(), { dataTransfer: transfer })).toBe(true);
    expect(fireEvent.drop(getTextarea(), { dataTransfer: transfer })).toBe(true);
    expect(onAttachFiles).not.toHaveBeenCalled();
    expect(screen.queryByText('comments.attachments.dropHint')).not.toBeInTheDocument();
  });

  test('while a send is in flight a drop is refused, not swallowed', () => {
    const onAttachFiles = vi.fn();
    render(<CommentInput onSubmit={vi.fn()} disabled={true} attachmentsEnabled={true} onAttachFiles={onAttachFiles} />);

    const transfer = fileTransfer([image]);
    expect(fireEvent.dragOver(getTextarea(), { dataTransfer: transfer })).toBe(false);
    expect(transfer.dropEffect).toBe('none');
    expect(screen.queryByText('comments.attachments.dropHint')).not.toBeInTheDocument();
    fireEvent.drop(getTextarea(), { dataTransfer: transfer });
    expect(onAttachFiles).not.toHaveBeenCalled();
  });

  test('without attachments enabled the composer does not handle drops or file pastes', () => {
    const onAttachFiles = vi.fn();
    render(<CommentInput onSubmit={vi.fn()} onAttachFiles={onAttachFiles} />);

    expect(fireEvent.dragOver(getTextarea(), { dataTransfer: fileTransfer([image]) })).toBe(true);
    expect(fireEvent.drop(getTextarea(), { dataTransfer: fileTransfer([image]) })).toBe(true);
    expect(fireEvent.paste(getTextarea(), { clipboardData: clipboard([image]) })).toBe(true);
    expect(onAttachFiles).not.toHaveBeenCalled();
  });

  test('pasting a screenshot adds it once and keeps the draft text', () => {
    const onAttachFiles = vi.fn();
    const onValueChange = vi.fn();
    render(
      <CommentInput
        onSubmit={vi.fn()}
        attachmentsEnabled={true}
        onAttachFiles={onAttachFiles}
        value="look at this"
        onValueChange={onValueChange}
      />
    );

    expect(fireEvent.paste(getTextarea(), { clipboardData: clipboard([image]) })).toBe(false);

    expect(onAttachFiles).toHaveBeenCalledTimes(1);
    expect(onAttachFiles).toHaveBeenCalledWith([image]);
    expect(onValueChange).not.toHaveBeenCalled();
    expect(getTextarea()).toHaveValue('look at this');
  });

  test('an image paste does not reach document-level paste handlers (react-mentions)', () => {
    const documentPaste = vi.fn();
    document.addEventListener('paste', documentPaste);
    try {
      render(<CommentInput onSubmit={vi.fn()} attachmentsEnabled={true} onAttachFiles={vi.fn()} />);
      fireEvent.paste(getTextarea(), { clipboardData: clipboard([image]) });
      expect(documentPaste).not.toHaveBeenCalled();

      fireEvent.paste(getTextarea(), { clipboardData: clipboard([], ['text/plain']) });
      expect(documentPaste).toHaveBeenCalledTimes(1);
    } finally {
      document.removeEventListener('paste', documentPaste);
    }
  });

  test('ordinary text paste is left to the textarea', () => {
    const onAttachFiles = vi.fn();
    render(<CommentInput onSubmit={vi.fn()} attachmentsEnabled={true} onAttachFiles={onAttachFiles} />);

    expect(fireEvent.paste(getTextarea(), { clipboardData: clipboard([], ['text/plain', 'text/html']) })).toBe(true);
    expect(onAttachFiles).not.toHaveBeenCalled();
  });

  test('rich text copied with a bitmap (Office) pastes as text', () => {
    const onAttachFiles = vi.fn();
    render(<CommentInput onSubmit={vi.fn()} attachmentsEnabled={true} onAttachFiles={onAttachFiles} />);

    const officeClipboard = clipboard([image], ['text/plain', 'text/html', 'text/rtf', 'Files']);
    expect(fireEvent.paste(getTextarea(), { clipboardData: officeClipboard })).toBe(true);
    expect(onAttachFiles).not.toHaveBeenCalled();
  });

  test('while a send is in flight a pasted image is not consumed', () => {
    const onAttachFiles = vi.fn();
    render(<CommentInput onSubmit={vi.fn()} disabled={true} attachmentsEnabled={true} onAttachFiles={onAttachFiles} />);

    expect(fireEvent.paste(getTextarea(), { clipboardData: clipboard([image]) })).toBe(true);
    expect(onAttachFiles).not.toHaveBeenCalled();
  });
});

// iOS Safari zooms the page in on focus when a field's text is under 16px. The
// composer (chat and comments) must use 16px text on iOS; jsdom does not
// apply Tailwind, so the classes are what is asserted.
describe('CommentInput iOS font size', () => {
  test('plain textarea uses 16px text on iOS', () => {
    render(<CommentInput onSubmit={vi.fn()} />);

    expect(getTextarea()).toHaveClass('text-body', 'ios:text-base');
  });

  test('mentions textarea inherits 16px text on iOS from its wrapper', () => {
    render(<CommentInput onSubmit={vi.fn()} mentionSearch={vi.fn()} />);

    const wrapper = getTextarea().closest('.ios\\:text-base');
    expect(wrapper).not.toBeNull();
    expect(wrapper).toHaveClass('text-body');
  });
});

// jsdom has no layout, so the input and dialog rects are stubbed and the inline
// style is what is asserted. The numbers below follow from the input's top: the
// list's bottom edge sits 4px above it, and the list never reaches the top 72px,
// where the site and dialog headers paint over it.
describe('CommentInput mention list placement', () => {
  const stubTop = (element: Element, top: number, bottom = top + 30) =>
    vi.spyOn(element, 'getBoundingClientRect').mockReturnValue({ top, bottom } as DOMRect);
  const mentionSearch = vi.fn(async () => [{ id: 'u1', displayName: 'Neil' }]);

  const openList = async () => {
    fireEvent.change(getTextarea(), { target: { value: '@ne', selectionStart: 3, selectionEnd: 3 } });
    // react-mentions runs the query from the select event a real keystroke also fires.
    fireEvent.select(getTextarea());
    const name = await screen.findByText('Neil');
    return name.closest('.overflow-y-auto') as HTMLElement;
  };

  beforeEach(() => {
    screenSize.isSmallScreen = true;
  });

  afterEach(() => {
    screenSize.isSmallScreen = false;
    vi.restoreAllMocks();
    vi.unstubAllGlobals();
  });

  test('on a small screen the list is anchored from the input top, not from 100vh', async () => {
    stubTop(HTMLTextAreaElement.prototype, 400);
    render(<CommentInput onSubmit={vi.fn()} mentionSearch={mentionSearch} />);

    const { style } = await openList();

    expect(style.position).toBe('fixed');
    expect(style.top).toBe('396px');
    expect(style.transform).toBe('translateY(-100%)');
    expect(style.bottom).toBe('');
    expect(style.cssText).not.toContain('vh');
  });

  test('inside a dialog the anchor is converted to the dialog coordinates, without a portal', async () => {
    stubTop(HTMLTextAreaElement.prototype, 500);
    const { container } = render(
      <div data-slot="dialog-content">
        <CommentInput onSubmit={vi.fn()} mentionSearch={mentionSearch} />
      </div>
    );
    const dialog = container.querySelector('[data-slot="dialog-content"]') as HTMLElement;
    stubTop(dialog, 100);

    const list = await openList();

    expect(list.style.top).toBe('396px');
    expect(dialog).toContainElement(list);
  });

  test('with room above the input the list keeps its full height', async () => {
    stubTop(HTMLTextAreaElement.prototype, 500);
    render(<CommentInput onSubmit={vi.fn()} mentionSearch={mentionSearch} />);

    const { style } = await openList();

    expect(style.maxHeight).toBe('min(14rem, 424px)');
  });

  test('with little room above the input the list opens below it, clear of the text', async () => {
    stubTop(HTMLTextAreaElement.prototype, 170);
    vi.stubGlobal('visualViewport', { offsetTop: 0, height: 500 });
    render(<CommentInput onSubmit={vi.fn()} mentionSearch={mentionSearch} />);

    const { style } = await openList();

    expect(style.top).toBe('204px');
    expect(style.transform).toBe('');
    expect(style.maxHeight).toBe('min(14rem, 292px)');
  });

  test('below the input, the list height stops at the keyboard inside a dialog too', async () => {
    stubTop(HTMLTextAreaElement.prototype, 120);
    vi.stubGlobal('visualViewport', { offsetTop: 40, height: 300 });
    const { container } = render(
      <div data-slot="dialog-content">
        <CommentInput onSubmit={vi.fn()} mentionSearch={mentionSearch} />
      </div>
    );
    stubTop(container.querySelector('[data-slot="dialog-content"]') as HTMLElement, 20, 800);

    const { style } = await openList();

    expect(style.top).toBe('134px');
    expect(style.maxHeight).toBe('min(14rem, 182px)');
  });

  test.each([
    [220, '216px', 'translateY(-100%)'],
    [219, '253px', ''],
  ])('with the input at %ipx the list needs 144px above it to open there', async (top, listTop, transform) => {
    stubTop(HTMLTextAreaElement.prototype, top);
    vi.stubGlobal('visualViewport', { offsetTop: 0, height: 844 });
    render(<CommentInput onSubmit={vi.fn()} mentionSearch={mentionSearch} />);

    const { style } = await openList();

    expect(style.top).toBe(listTop);
    expect(style.transform).toBe(transform);
  });

  test('a tall input with the keyboard up leaves more room above, so the list stays there', async () => {
    stubTop(HTMLTextAreaElement.prototype, 180, 300);
    vi.stubGlobal('visualViewport', { offsetTop: 0, height: 300 });
    render(<CommentInput onSubmit={vi.fn()} mentionSearch={mentionSearch} />);

    const { style } = await openList();

    expect(style.top).toBe('176px');
    expect(style.transform).toBe('translateY(-100%)');
    expect(style.maxHeight).toBe('min(14rem, 104px)');
  });

  test('room above is measured from the visible area when iOS has panned the page', async () => {
    stubTop(HTMLTextAreaElement.prototype, 300, 332);
    vi.stubGlobal('visualViewport', { offsetTop: 250, height: 332 });
    render(<CommentInput onSubmit={vi.fn()} mentionSearch={mentionSearch} />);

    const { style } = await openList();

    expect(style.top).toBe('336px');
    expect(style.transform).toBe('');
    expect(style.maxHeight).toBe('min(14rem, 242px)');
  });

  test('below the input, a short dialog limits the list height so it is not clipped', async () => {
    stubTop(HTMLTextAreaElement.prototype, 422);
    vi.stubGlobal('visualViewport', { offsetTop: 0, height: 844 });
    const { container } = render(
      <div data-slot="dialog-content">
        <CommentInput onSubmit={vi.fn()} mentionSearch={mentionSearch} />
      </div>
    );
    stubTop(container.querySelector('[data-slot="dialog-content"]') as HTMLElement, 272, 572);

    const { style } = await openList();

    expect(style.top).toBe('184px');
    expect(style.maxHeight).toBe('min(14rem, 112px)');
  });

  test.each([
    ['on a small screen', true],
    ['from 640px up', false],
  ])('%s the list wrapper sits above the z-10 author links of a post and its comments', async (_name, small) => {
    screenSize.isSmallScreen = small;
    stubTop(HTMLTextAreaElement.prototype, 400);
    render(<CommentInput onSubmit={vi.fn()} mentionSearch={mentionSearch} />);

    const list = await openList();

    expect(list.parentElement?.style.zIndex).toBe('30');
  });

  test('from 640px up the list has no inline positioning', async () => {
    screenSize.isSmallScreen = false;
    render(<CommentInput onSubmit={vi.fn()} mentionSearch={mentionSearch} />);

    const list = await openList();

    expect(list.getAttribute('style')).toBeNull();
    expect(list).toHaveClass('max-h-72', 'w-72');
  });

  test('from 640px up the list is never wider than a narrow input, so a chat panel does not clip it', async () => {
    screenSize.isSmallScreen = false;
    vi.spyOn(HTMLTextAreaElement.prototype, 'offsetWidth', 'get').mockReturnValue(190);
    render(<CommentInput onSubmit={vi.fn()} mentionSearch={mentionSearch} />);

    const list = await openList();

    expect(list.style.maxWidth).toBe('190px');
  });
});

describe('CommentInput height', () => {
  const LINE_HEIGHT = 20;
  const PADDING = 8;
  // Five whole rows plus the vertical padding, which scrollHeight includes.
  const MAX_HEIGHT = `${LINE_HEIGHT * 5 + PADDING}px`;
  const longDraft = Array.from({ length: 9 }, (_, i) => `line ${i + 1}`).join('\n');

  // jsdom has no layout: the content height follows the number of lines, and
  // the computed line height is fixed.
  beforeEach(() => {
    vi.spyOn(HTMLTextAreaElement.prototype, 'scrollHeight', 'get').mockImplementation(function (
      this: HTMLTextAreaElement
    ) {
      return this.value.split('\n').length * LINE_HEIGHT + PADDING;
    });
    const getComputedStyle = window.getComputedStyle.bind(window);
    vi.spyOn(window, 'getComputedStyle').mockImplementation((element, pseudo) => {
      const style = getComputedStyle(element, pseudo);
      return element instanceof HTMLTextAreaElement
        ? ({
            ...style,
            lineHeight: `${LINE_HEIGHT}px`,
            paddingTop: `${PADDING / 2}px`,
            paddingBottom: `${PADDING / 2}px`,
            getPropertyValue: style.getPropertyValue.bind(style),
          } as CSSStyleDeclaration)
        : style;
    });
  });

  afterEach(() => {
    vi.restoreAllMocks();
  });

  test('mentions: past five rows the text layer and the textarea share one capped height and the textarea scrolls', () => {
    render(<CommentInput onSubmit={vi.fn()} mentionSearch={vi.fn()} value={longDraft} />);

    const textarea = getTextarea();
    // react-mentions renders its text layer as the textarea's previous sibling;
    // that layer is what gives the field its height.
    const highlighter = textarea.previousElementSibling as HTMLElement;
    expect(textarea.style.height).toBe(MAX_HEIGHT);
    expect(highlighter.style.height).toBe(MAX_HEIGHT);
    expect(textarea.style.overflowY).toBe('auto');
  });

  test('mentions: a short draft sizes the text layer to its content', () => {
    render(<CommentInput onSubmit={vi.fn()} mentionSearch={vi.fn()} value={'one\ntwo'} />);

    const textarea = getTextarea();
    const highlighter = textarea.previousElementSibling as HTMLElement;
    expect(textarea.style.height).toBe(`${2 * LINE_HEIGHT + PADDING}px`);
    expect(highlighter.style.height).toBe(textarea.style.height);
    expect(textarea.style.overflowY).toBe('hidden');
  });

  test('mentions: shortening or clearing a long draft shrinks the text layer and the textarea', () => {
    // In a browser the mentions textarea is stretched over its container
    // (top/bottom 0), and the container takes its height from the text layer.
    // So the measured height can never fall below the layer's explicit height.
    vi.spyOn(HTMLTextAreaElement.prototype, 'scrollHeight', 'get').mockImplementation(function (
      this: HTMLTextAreaElement
    ) {
      const content = this.value.split('\n').length * LINE_HEIGHT + PADDING;
      const layer = this.previousElementSibling as HTMLElement | null;
      const layerHeight = Number.parseFloat(layer?.style.height ?? '') || 0;
      return Math.max(content, layerHeight);
    });
    const props = { onSubmit: vi.fn(), mentionSearch: vi.fn() };
    const { rerender } = render(<CommentInput {...props} value={longDraft} />);

    const textarea = getTextarea();
    const highlighter = textarea.previousElementSibling as HTMLElement;
    expect(textarea.style.height).toBe(MAX_HEIGHT);
    expect(highlighter.style.height).toBe(MAX_HEIGHT);

    rerender(<CommentInput {...props} value={'one\ntwo'} />);
    expect(textarea.style.height).toBe(`${2 * LINE_HEIGHT + PADDING}px`);
    expect(highlighter.style.height).toBe(textarea.style.height);
    expect(textarea.style.overflowY).toBe('hidden');

    rerender(<CommentInput {...props} value={longDraft} />);
    rerender(<CommentInput {...props} value="" />);
    expect(textarea.style.height).toBe(`${LINE_HEIGHT + PADDING}px`);
    expect(highlighter.style.height).toBe(textarea.style.height);
  });

  test('mentions: resizing a long draft keeps the scroll position of the textarea and the text layer', () => {
    // In a browser, releasing the heights to measure lets the content fit, and
    // layout clamps the scroll of both layers back to the top.
    vi.spyOn(HTMLTextAreaElement.prototype, 'scrollHeight', 'get').mockImplementation(function (
      this: HTMLTextAreaElement
    ) {
      const layer = this.previousElementSibling as HTMLElement | null;
      if (this.style.height === 'auto') this.scrollTop = 0;
      if (layer?.style.height === 'auto') layer.scrollTop = 0;
      return this.value.split('\n').length * LINE_HEIGHT + PADDING;
    });
    const props = { onSubmit: vi.fn(), mentionSearch: vi.fn() };
    const { rerender } = render(<CommentInput {...props} value={longDraft} />);

    const textarea = getTextarea();
    const highlighter = textarea.previousElementSibling as HTMLElement;
    // The reader is at the end of the draft, where they are typing.
    textarea.scrollTop = 80;
    rerender(<CommentInput {...props} value={`${longDraft}!`} />);

    expect(textarea.scrollTop).toBe(80);
    expect(highlighter.scrollTop).toBe(80);
  });

  test('plain textarea: past five rows it caps its own height and scrolls', () => {
    render(<CommentInput onSubmit={vi.fn()} value={longDraft} />);

    const textarea = getTextarea();
    expect(textarea.style.height).toBe(MAX_HEIGHT);
    expect(textarea.style.overflowY).toBe('auto');
  });
});
