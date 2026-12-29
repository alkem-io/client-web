import { fireEvent, render, screen, waitFor, within } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { type ReactNode, useState } from 'react';
import { afterEach, beforeEach, describe, expect, test, vi } from 'vitest';
import { ChatPanel } from '@/crd/components/chat/ChatPanel';
import { CommentInput } from '@/crd/components/comment/CommentInput';
import { MessageComposerFields, useMessageComposer } from '@/crd/components/common/MessageComposer';
import { MarkdownEditor } from '@/crd/forms/markdown/MarkdownEditor';
import { TagsInput } from '@/crd/forms/tags-input';
import {
  AlertDialog,
  AlertDialogAction,
  AlertDialogCancel,
  AlertDialogContent,
  AlertDialogTitle,
} from '@/crd/primitives/alert-dialog';
import { Button } from '@/crd/primitives/button';
import { Dialog, DialogContent, DialogTitle } from '@/crd/primitives/dialog';
import { Popover, PopoverContent, PopoverTrigger } from '@/crd/primitives/popover';
import { Sheet, SheetContent, SheetTitle } from '@/crd/primitives/sheet';
import { dialogSubmitMarker } from './dialogSubmitShortcut';

vi.mock('react-i18next', () => ({
  useTranslation: () => ({ t: (key: string) => key }),
}));

const emulatePlatform = (platform: string) => vi.spyOn(navigator, 'platform', 'get').mockReturnValue(platform);

beforeEach(() => {
  emulatePlatform('Win32');
});

afterEach(() => {
  vi.restoreAllMocks();
});

const ctrlEnter = { key: 'Enter', code: 'Enter', ctrlKey: true };
const cmdEnter = { key: 'Enter', code: 'Enter', metaKey: true };

type FormDialogProps = {
  name?: string;
  onSubmit?: () => void;
  zIndex?: number;
  submitProps?: React.ComponentProps<typeof Button>;
  children?: ReactNode;
};

const FormDialog = ({ name = 'Form', onSubmit, zIndex, submitProps, children }: FormDialogProps) => (
  <Dialog defaultOpen={true}>
    <DialogContent aria-describedby={undefined} style={{ zIndex }}>
      <DialogTitle>{name}</DialogTitle>
      <input aria-label={`${name} field`} />
      {children}
      <Button>{name} other</Button>
      {onSubmit && (
        <Button {...dialogSubmitMarker} onClick={onSubmit} {...submitProps}>
          {name} submit
        </Button>
      )}
    </DialogContent>
  </Dialog>
);

const field = (name = 'Form') => screen.getByLabelText(`${name} field`);

describe('which key combination submits', () => {
  test.each([
    ['macOS', 'MacIntel', cmdEnter, ctrlEnter],
    ['iPadOS', 'iPad', cmdEnter, ctrlEnter],
    ['Windows', 'Win32', ctrlEnter, cmdEnter],
    ['Linux', 'Linux x86_64', ctrlEnter, cmdEnter],
  ])('on %s only its own', (_name, platform, own, other) => {
    emulatePlatform(platform);
    const onSubmit = vi.fn();
    render(<FormDialog onSubmit={onSubmit} />);

    fireEvent.keyDown(field(), other);
    expect(onSubmit).not.toHaveBeenCalled();
    fireEvent.keyDown(field(), own);
    expect(onSubmit).toHaveBeenCalledTimes(1);
  });

  test.each([
    ['Enter alone', { key: 'Enter' }],
    ['with Shift', { ...ctrlEnter, shiftKey: true }],
    ['with Alt', { ...ctrlEnter, altKey: true }],
    ['with both modifiers', { ...ctrlEnter, metaKey: true }],
    ['during IME composition', { ...ctrlEnter, isComposing: true }],
    ['a held press that started before the dialog', { ...ctrlEnter, repeat: true }],
  ])('not %s', (_name, press) => {
    const onSubmit = vi.fn();
    render(<FormDialog onSubmit={onSubmit} />);
    fireEvent.keyDown(field(), press);
    expect(onSubmit).not.toHaveBeenCalled();
  });
});

describe('where the focus can be', () => {
  test('a button, the dialog itself, or nowhere', () => {
    const onSubmit = vi.fn();
    render(<FormDialog onSubmit={onSubmit} />);

    fireEvent.keyDown(screen.getByRole('button', { name: 'Form other' }), ctrlEnter);
    fireEvent.keyDown(screen.getByRole('dialog'), ctrlEnter);
    fireEvent.keyDown(document.body, ctrlEnter);
    expect(onSubmit).toHaveBeenCalledTimes(3);
  });

  test('the submit button, which is clicked once', async () => {
    const onSubmit = vi.fn();
    render(<FormDialog onSubmit={onSubmit} />);
    screen.getByRole('button', { name: 'Form submit' }).focus();
    await userEvent.keyboard('{Control>}{Enter}{/Control}');
    expect(onSubmit).toHaveBeenCalledTimes(1);
  });

  test('a form field, whose form is submitted once', async () => {
    const onSubmit = vi.fn(event => event.preventDefault());
    render(
      <Dialog defaultOpen={true}>
        <DialogContent aria-describedby={undefined}>
          <DialogTitle>Form</DialogTitle>
          <form onSubmit={onSubmit}>
            <input aria-label="Form field" />
            <Button type="submit" {...dialogSubmitMarker}>
              Save
            </Button>
          </form>
        </DialogContent>
      </Dialog>
    );
    field().focus();
    await userEvent.keyboard('{Control>}{Enter}{/Control}');
    expect(onSubmit).toHaveBeenCalledTimes(1);
  });

  test('not a popover opened from the dialog', async () => {
    const onSubmit = vi.fn();
    render(
      <FormDialog onSubmit={onSubmit}>
        <Popover>
          <PopoverTrigger>Open popover</PopoverTrigger>
          <PopoverContent>
            <input aria-label="Popover field" />
          </PopoverContent>
        </Popover>
      </FormDialog>
    );
    await userEvent.click(screen.getByRole('button', { name: 'Open popover' }));

    fireEvent.keyDown(screen.getByLabelText('Popover field'), ctrlEnter);
    expect(onSubmit).not.toHaveBeenCalled();
    // An open popover does not count as the top dialog either.
    fireEvent.keyDown(field(), ctrlEnter);
    expect(onSubmit).toHaveBeenCalledTimes(1);
  });

  test('not the dialog itself, right after a popover opened from a part that keeps its own key', async () => {
    const onSubmit = vi.fn();
    render(
      <FormDialog onSubmit={onSubmit}>
        <div data-dialog-submit-ignore="">
          <Popover>
            <PopoverTrigger>Open popover</PopoverTrigger>
            <PopoverContent>
              <input aria-label="Popover field" />
            </PopoverContent>
          </Popover>
        </div>
      </FormDialog>
    );
    const dialog = screen.getByRole('dialog');
    await userEvent.click(screen.getByRole('button', { name: 'Open popover' }));
    await userEvent.click(screen.getByLabelText('Popover field'));

    fireEvent.keyDown(dialog, ctrlEnter);
    expect(onSubmit).not.toHaveBeenCalled();
  });

  test('not the chat panel above the dialog', () => {
    const onSubmit = vi.fn();
    const chat = (open: boolean) => (
      <>
        <FormDialog onSubmit={onSubmit} />
        <ChatPanel
          open={open}
          title="Chat"
          onClose={vi.fn()}
          closeLabel="Close"
          backLabel="Back"
          muteSoundLabel="Mute"
          unmuteSoundLabel="Unmute"
          expandLabel="Expand"
          collapseLabel="Collapse"
        >
          <input aria-label="Chat field" />
        </ChatPanel>
      </>
    );
    // Opened after the dialog, the panel pauses its focus trap.
    const { rerender } = render(chat(false));
    rerender(chat(true));
    fireEvent.keyDown(screen.getByLabelText('Chat field'), ctrlEnter);
    expect(onSubmit).not.toHaveBeenCalled();

    // A chat button that disappears on its own click, such as Back, drops the focus onto the page.
    screen.getByLabelText('Chat field').focus();
    fireEvent.keyDown(document.body, ctrlEnter);
    // A comment field with text in the dialog sends the focus to the dialog, not to what was clicked in the chat.
    fireEvent.keyDown(screen.getByRole('dialog', { name: 'Form' }), ctrlEnter);
    expect(onSubmit).not.toHaveBeenCalled();
  });
});

describe('which dialog submits', () => {
  test('only the one opened last, from inside another', async () => {
    const onOuter = vi.fn();
    const onInner = vi.fn();
    const Stack = () => {
      const [open, setOpen] = useState(false);
      return (
        <>
          <AlertDialog open={open} onOpenChange={setOpen}>
            <AlertDialogContent aria-describedby={undefined}>
              <AlertDialogTitle>Confirm</AlertDialogTitle>
              <AlertDialogCancel>No</AlertDialogCancel>
              <AlertDialogAction {...dialogSubmitMarker} onClick={onInner}>
                Yes
              </AlertDialogAction>
            </AlertDialogContent>
          </AlertDialog>
          <FormDialog onSubmit={onOuter}>
            <button type="button" onClick={() => setOpen(true)}>
              Open
            </button>
          </FormDialog>
        </>
      );
    };
    render(<Stack />);
    await userEvent.click(screen.getByRole('button', { name: 'Open' }));
    expect(screen.getByRole('button', { name: 'No' })).toHaveFocus();
    await userEvent.keyboard('{Control>}{Enter}{/Control}');

    expect(onInner).toHaveBeenCalledTimes(1);
    expect(onOuter).not.toHaveBeenCalled();
    await waitFor(() => expect(screen.queryByRole('alertdialog')).toBeNull());

    fireEvent.keyDown(field(), ctrlEnter);
    expect(onOuter).toHaveBeenCalledTimes(1);
  });

  test('the raised one, not a later one hidden behind it', () => {
    const onRaised = vi.fn();
    const onHidden = vi.fn();
    render(
      <>
        <FormDialog name="Raised" onSubmit={onRaised} zIndex={90} />
        <FormDialog name="Hidden" onSubmit={onHidden} zIndex={50} />
      </>
    );
    fireEvent.keyDown(field('Hidden'), ctrlEnter);
    expect(onRaised).not.toHaveBeenCalled();
    fireEvent.keyDown(field('Raised'), ctrlEnter);
    expect(onRaised).toHaveBeenCalledTimes(1);
    expect(onHidden).not.toHaveBeenCalled();
  });

  test('none when the top one has no submit button', () => {
    const onSubmit = vi.fn();
    render(
      <>
        <FormDialog onSubmit={onSubmit} />
        <FormDialog name="Read-only" />
      </>
    );
    fireEvent.keyDown(field('Read-only'), ctrlEnter);
    fireEvent.keyDown(document.body, ctrlEnter);
    expect(onSubmit).not.toHaveBeenCalled();
  });

  test('none when its submit button is collapsed out of sight', () => {
    const onSubmit = vi.fn();
    render(
      <FormDialog>
        <div hidden={true}>
          <Button {...dialogSubmitMarker} onClick={onSubmit}>
            Collapsed submit
          </Button>
        </div>
      </FormDialog>
    );

    fireEvent.keyDown(field(), ctrlEnter);

    expect(onSubmit).not.toHaveBeenCalled();
  });

  test('a sheet', () => {
    const onSubmit = vi.fn();
    render(
      <Sheet defaultOpen={true}>
        <SheetContent aria-describedby={undefined} closeLabel="Close">
          <SheetTitle>Sheet</SheetTitle>
          <Button {...dialogSubmitMarker} onClick={onSubmit}>
            Save
          </Button>
        </SheetContent>
      </Sheet>
    );
    fireEvent.keyDown(screen.getByRole('dialog'), ctrlEnter);
    expect(onSubmit).toHaveBeenCalledTimes(1);
  });
});

describe('one press has one effect', () => {
  test.each([
    ['disabled', { disabled: true }],
    ['busy', { 'aria-busy': true }],
  ])('none while the submit button is %s', (_name, submitProps) => {
    const onSubmit = vi.fn();
    const onFieldKeyDown = vi.fn();
    render(
      <FormDialog onSubmit={onSubmit} submitProps={submitProps}>
        <textarea aria-label="Text" onKeyDown={onFieldKeyDown} />
      </FormDialog>
    );
    fireEvent.keyDown(screen.getByLabelText('Text'), ctrlEnter);
    expect(onSubmit).not.toHaveBeenCalled();
    expect(onFieldKeyDown).not.toHaveBeenCalled();
  });

  test('holding the keys submits once and leaves the dialog it opened alone', () => {
    const onSubmit = vi.fn();
    const onFollowUp = vi.fn();
    const Flow = () => {
      const [submitted, setSubmitted] = useState(false);
      return (
        <>
          <FormDialog
            onSubmit={() => {
              onSubmit();
              setSubmitted(true);
            }}
          />
          {submitted && <FormDialog name="Follow-up" onSubmit={onFollowUp} />}
        </>
      );
    };
    render(<Flow />);
    fireEvent.keyDown(field(), ctrlEnter);
    // `false` means the default was prevented, so the focused button is not pressed by the browser either.
    expect(fireEvent.keyDown(field('Follow-up'), { ...ctrlEnter, repeat: true })).toBe(false);
    expect(fireEvent.keyDown(document.body, { key: 'Enter', repeat: true })).toBe(false);
    expect(onSubmit).toHaveBeenCalledTimes(1);
    expect(onFollowUp).not.toHaveBeenCalled();

    fireEvent.keyDown(field('Follow-up'), ctrlEnter);
    expect(onFollowUp).toHaveBeenCalledTimes(1);
  });

  test('a markdown field gets no line break', async () => {
    const onSubmit = vi.fn();
    const { rerender } = render(
      <FormDialog onSubmit={onSubmit}>
        <MarkdownEditor value="Hello" onChange={vi.fn()} />
      </FormDialog>
    );
    const paragraph = await screen.findByText('Hello');
    const editor = paragraph.closest<HTMLElement>('[contenteditable="true"]') as HTMLElement;
    const lineBreaks = () => editor.querySelectorAll('br:not(.ProseMirror-trailingBreak)').length;

    fireEvent.keyDown(editor, ctrlEnter);
    expect(onSubmit).toHaveBeenCalledTimes(1);
    expect(lineBreaks()).toBe(0);

    // Without a submit button in the dialog the editor keeps its own shortcut.
    rerender(
      <FormDialog>
        <MarkdownEditor value="Hello" onChange={vi.fn()} />
      </FormDialog>
    );
    fireEvent.keyDown(editor, ctrlEnter);
    expect(lineBreaks()).toBe(1);
  });

  test('a message field does not send on its own, with either modifier', async () => {
    emulatePlatform('MacIntel');
    const onSubmit = vi.fn();
    const onSendMessage = vi.fn().mockResolvedValue(undefined);
    const Composer = () => (
      <MessageComposerFields
        composer={useMessageComposer({ onSendMessage, onSent: vi.fn() })}
        notice=""
        placeholder=""
      />
    );
    render(
      <FormDialog onSubmit={onSubmit}>
        <Composer />
      </FormDialog>
    );
    const message = within(screen.getByRole('dialog')).getByLabelText('common.messagePopover.ariaLabel');
    await userEvent.type(message, 'Hi');
    fireEvent.keyDown(message, ctrlEnter);
    expect(onSubmit).not.toHaveBeenCalled();
    fireEvent.keyDown(message, cmdEnter);
    expect(onSubmit).toHaveBeenCalledTimes(1);
    expect(onSendMessage).not.toHaveBeenCalled();
  });

  describe.each([
    ['with mentions', { mentionSearch: vi.fn().mockResolvedValue([]) }],
    ['without mentions', {}],
  ])('a comment box %s', (_name, commentProps) => {
    const renderCommentDialog = async () => {
      const onSubmit = vi.fn();
      const onComment = vi.fn();
      render(
        <FormDialog onSubmit={onSubmit}>
          <CommentInput onSubmit={onComment} placeholder="Comment" {...commentProps} />
        </FormDialog>
      );
      await userEvent.type(screen.getByLabelText('Comment'), 'Nice');
      return { onSubmit, onComment };
    };

    test.each(['Comment', 'comments.send'])(
      'posts its comment once from %s, and a second press leaves the dialog alone',
      async label => {
        const { onSubmit, onComment } = await renderCommentDialog();
        screen.getByLabelText(label).focus();
        await userEvent.keyboard('{Control>}{Enter}{/Control}');
        expect(onComment).toHaveBeenCalledTimes(1);
        await userEvent.keyboard('{Control>}{Enter}{/Control}');
        expect(onComment).toHaveBeenCalledTimes(1);
        expect(onSubmit).not.toHaveBeenCalled();
      }
    );

    test('leaves the dialog alone from its other buttons', async () => {
      const { onSubmit, onComment } = await renderCommentDialog();
      fireEvent.keyDown(screen.getByLabelText('comments.reactions.add'), ctrlEnter);
      expect(onSubmit).not.toHaveBeenCalled();
      expect(onComment).not.toHaveBeenCalled();
    });

    test('leaves the dialog alone when the focus falls from it to the dialog or the page', async () => {
      const { onSubmit, onComment } = await renderCommentDialog();
      const dialog = screen.getByRole('dialog');

      dialog.focus();
      await userEvent.keyboard('{Control>}{Enter}{/Control}');
      fireEvent.keyDown(document.body, ctrlEnter);
      expect(onSubmit).not.toHaveBeenCalled();
      expect(onComment).not.toHaveBeenCalled();

      field().focus();
      dialog.focus();
      await userEvent.keyboard('{Control>}{Enter}{/Control}');
      expect(onSubmit).toHaveBeenCalledTimes(1);
    });

    test('gives the key back once another control is clicked, also when a click does not focus it', async () => {
      const { onSubmit } = await renderCommentDialog();
      const dialog = screen.getByRole('dialog');
      dialog.focus();

      fireEvent.pointerDown(dialog);
      fireEvent.keyDown(dialog, ctrlEnter);
      expect(onSubmit).not.toHaveBeenCalled();

      fireEvent.pointerDown(field());
      fireEvent.keyDown(dialog, ctrlEnter);
      expect(onSubmit).toHaveBeenCalledTimes(1);
    });
  });
});

test('a field that commits on blur is part of what is submitted, as with a mouse click', async () => {
  const onSubmit = vi.fn();
  const TagsDialog = () => {
    const [tags, setTags] = useState<string[]>([]);
    return (
      <FormDialog onSubmit={() => onSubmit(tags)}>
        <TagsInput value={tags} onChange={setTags} placeholder="Tags" />
      </FormDialog>
    );
  };
  render(<TagsDialog />);
  await userEvent.type(screen.getByLabelText('Tags'), 'half-typed');
  await userEvent.keyboard('{Control>}{Enter}{/Control}');
  expect(onSubmit).toHaveBeenCalledExactlyOnceWith(['half-typed']);
});
