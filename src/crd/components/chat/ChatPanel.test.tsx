import { act, render, screen, within } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { type ComponentProps, useState } from 'react';
import { afterEach, beforeEach, describe, expect, test, vi } from 'vitest';
import { handleAppBack } from '@/core/appMode/appBack';
import { SearchOverlay } from '@/crd/components/search/SearchOverlay';
import { Dialog, DialogContent, DialogTitle } from '@/crd/primitives/dialog';
import { TooltipProvider } from '@/crd/primitives/tooltip';
import { CallControls } from './CallControls';
import { ChatOptionsMenu } from './ChatOptionsMenu';
import { ChatPanel } from './ChatPanel';
import { ChatSettingsMenu } from './ChatSettingsMenu';

const screenSize = { isSmallScreen: false, isMediumScreen: false, isLargeScreen: true };
vi.mock('@/crd/hooks/useMediaQuery', () => ({ useScreenSize: () => screenSize }));

const baseProps: ComponentProps<typeof ChatPanel> = {
  open: true,
  title: 'Design team',
  onClose: () => {},
  closeLabel: 'Close chat',
  backLabel: 'Back to conversations',
  muteSoundLabel: 'Mute chat sound',
  unmuteSoundLabel: 'Unmute chat sound',
  expandLabel: 'Expand chat',
  collapseLabel: 'Collapse chat',
  children: <div>body</div>,
};

const renderPanel = (props: Partial<ComponentProps<typeof ChatPanel>> = {}) =>
  render(<ChatPanel {...baseProps} {...props} />);

const settingsMenu: ComponentProps<typeof ChatPanel>['settingsMenu'] = toggles => (
  <ChatSettingsMenu
    {...toggles}
    label="Notification settings"
    statusLabel="Set status"
    onEditStatus={vi.fn()}
    notificationSettingsLabel="Notification settings"
    onOpenNotificationSettings={vi.fn()}
  />
);

const headerControlNames = () =>
  within(screen.getByRole('banner'))
    .getAllByRole('button')
    .map(button => button.getAttribute('aria-label') ?? button.textContent);

const back = () => {
  let consumed = false;
  act(() => {
    consumed = handleAppBack();
  });
  return consumed;
};

const OpenDialog = () => {
  const [open, setOpen] = useState(true);
  return (
    <Dialog open={open} onOpenChange={setOpen}>
      <DialogContent aria-describedby={undefined}>
        <DialogTitle>Group settings</DialogTitle>
      </DialogContent>
    </Dialog>
  );
};

describe('ChatPanel', () => {
  beforeEach(() => {
    screenSize.isSmallScreen = false;
    document.body.style.overflow = '';
  });
  afterEach(() => {
    document.body.style.overflow = '';
  });

  describe('header', () => {
    test.each([
      ['a desktop', false],
      ['a phone', true],
    ])('on %s the back button shows the unread count of other chats, up to 9+, and nothing at zero', (_name, small) => {
      screenSize.isSmallScreen = small;
      const onBack = () => {};
      const { rerender } = renderPanel({ onBack, backUnreadCount: 3 });
      // Named by backLabel alone: the badge is not read out a second time.
      const button = screen.getByRole('button', { name: 'Back to conversations' });
      expect(button).toHaveTextContent(/^3$/);

      rerender(<ChatPanel {...baseProps} onBack={onBack} backUnreadCount={10} />);
      expect(button).toHaveTextContent(/^9\+$/);

      rerender(<ChatPanel {...baseProps} onBack={onBack} backUnreadCount={0} />);
      expect(button).toHaveTextContent(/^$/);
      expect(button.querySelector('[data-slot="chat-unread-badge"]')).toBeNull();
    });

    test('the sound toggle shows the current state, is named after what a press does, and calls the handler', async () => {
      const onToggleSound = vi.fn();
      const { rerender } = renderPanel({ onToggleSound, soundMuted: false });

      const mute = screen.getByRole('button', { name: 'Mute chat sound' });
      expect(mute.querySelector('.lucide-volume-2')).not.toBeNull();
      await userEvent.click(mute);
      expect(onToggleSound).toHaveBeenCalledOnce();

      rerender(<ChatPanel {...baseProps} onToggleSound={onToggleSound} soundMuted={true} />);
      const unmute = screen.getByRole('button', { name: 'Unmute chat sound' });
      expect(unmute.querySelector('.lucide-volume-x')).not.toBeNull();
      expect(screen.queryByRole('button', { name: 'Mute chat sound' })).toBeNull();
    });

    test('there is no sound toggle without a handler', () => {
      renderPanel();

      expect(screen.queryByRole('button', { name: /chat sound/ })).toBeNull();
    });

    test('every header control is enlarged on phones and keeps its compact size from the sm breakpoint', () => {
      renderPanel({
        onBack: vi.fn(),
        headerActions: (
          <TooltipProvider>
            <CallControls label="Start call" onStart={vi.fn()} />
          </TooltipProvider>
        ),
        optionsMenu: toggles => (
          <TooltipProvider>
            <ChatOptionsMenu
              {...toggles}
              label="Chat options"
              pinned={false}
              pinLabel="Pin"
              onTogglePin={vi.fn()}
              muted={false}
              muteLabel="Mute"
              onToggleMute={vi.fn()}
              settingsLabel="Chat settings"
              onOpenSettings={vi.fn()}
              leaveLabel="Leave chat"
              onLeave={vi.fn()}
              statusLabel="Set status"
              onEditStatus={vi.fn()}
              notificationSettingsLabel="Notification settings"
              onOpenNotificationSettings={vi.fn()}
            />
          </TooltipProvider>
        ),
      });

      const desktopIconSizeByControl: Record<string, string> = {
        'Back to conversations': 'sm:size-5',
        'Start call': 'sm:size-5',
        'Chat options': 'sm:size-5',
        'Close chat': 'sm:size-5',
      };

      const buttons = within(screen.getByRole('banner')).getAllByRole('button');
      expect(buttons.map(button => button.getAttribute('aria-label')).sort()).toEqual(
        Object.keys(desktopIconSizeByControl).sort()
      );
      for (const button of buttons) {
        expect(button).toHaveClass('size-9', 'sm:size-8');
        expect(button.querySelector('svg')).toHaveClass(
          'size-6',
          desktopIconSizeByControl[button.getAttribute('aria-label') ?? '']
        );
      }
    });

    test('the gear is enlarged on phones and keeps its compact size from the sm breakpoint', () => {
      renderPanel({ settingsMenu });
      const gear = screen.getByRole('button', { name: 'Notification settings' });
      expect(gear).toHaveClass('size-9', 'sm:size-8');
      expect(gear.querySelector('svg')).toHaveClass('size-6', 'sm:size-5');
    });

    test('shows the settings control only when the consumer passes one, just before close', () => {
      const { rerender } = renderPanel();
      expect(screen.queryByRole('button', { name: 'Settings' })).not.toBeInTheDocument();
      rerender(<ChatPanel {...baseProps} settingsMenu={() => <button type="button">Settings</button>} />);
      const buttons = within(screen.getByRole('banner')).getAllByRole('button');
      expect(buttons.slice(-2).map(button => button.textContent || button.getAttribute('aria-label'))).toEqual([
        'Settings',
        'Close chat',
      ]);
    });

    test('shows a line under the title only when the consumer passes one', () => {
      const { rerender } = renderPanel();
      const header = screen.getByRole('banner');
      expect(header).toHaveTextContent(/^Design team$/);
      rerender(<ChatPanel {...baseProps} subtitle={<button type="button">In a workshop</button>} />);
      expect(within(header).getByRole('button', { name: 'In a workshop' })).toBeInTheDocument();
      expect(within(header).getByText('Design team')).toBeInTheDocument();
    });

    test('shows the banner directly under the header, above the notice and the body', () => {
      renderPanel({ banner: <div data-testid="call-banner" />, notice: <div data-testid="notice" /> });
      const header = screen.getByRole('banner');
      const banner = screen.getByTestId('call-banner');
      expect(header.contains(banner)).toBe(false);
      expect(header.nextElementSibling).toBe(banner);
      expect(banner.nextElementSibling).toBe(screen.getByTestId('notice'));
    });

    test('the name gives way before any header control does, with or without a line under it', () => {
      const { rerender } = renderPanel({ onTitleClick: vi.fn(), headerActions: <button type="button">Call</button> });
      // Layout is not computed here: this pins the classes that let the name shrink and keep the controls whole.
      const nameBlock = () => screen.getByText('Design team').parentElement;
      expect(nameBlock()).toHaveClass('w-0', 'min-w-8', 'flex-1', 'text-subsection-title');
      expect(screen.getByRole('button', { name: 'Call' }).parentElement).toHaveClass('shrink-0');

      rerender(<ChatPanel {...baseProps} onTitleClick={vi.fn()} subtitle="In a workshop" />);
      expect(nameBlock()).toHaveClass('w-0', 'min-w-8');
      expect(nameBlock()).toHaveTextContent('In a workshop');
    });

    test('the title is plain text when there is no title action', () => {
      renderPanel({ titleAvatar: <span data-testid="title-avatar" /> });
      expect(screen.queryByRole('button', { name: /Design team/ })).not.toBeInTheDocument();
      expect(screen.getByText('Design team')).toBeInTheDocument();
    });

    test('with a title action, the avatar and title become one button that names the title and the action', async () => {
      const onTitleClick = vi.fn();
      renderPanel({
        titleAvatar: <span data-testid="title-avatar" />,
        onTitleClick,
        titleActionLabel: 'Group settings',
      });
      const button = screen.getByRole('button', { name: /^Design team\W+Group settings$/ });
      expect(button).toContainElement(screen.getByTestId('title-avatar'));

      await userEvent.setup().click(screen.getByTestId('title-avatar'));
      expect(onTitleClick).toHaveBeenCalledTimes(1);
    });
  });

  describe('thread header at the collapsed width', () => {
    test('expand moves into the settings menu, which never lists the sound, and the item expands the panel', async () => {
      const user = userEvent.setup({ pointerEventsCheck: 0 });
      renderPanel({ onBack: vi.fn(), settingsMenu });
      expect(headerControlNames()).toEqual(['Back to conversations', 'Notification settings', 'Close chat']);

      await user.click(screen.getByRole('button', { name: 'Notification settings' }));
      expect(screen.getAllByRole('menuitem').map(item => item.textContent)).toEqual([
        'Expand chat',
        'Set status',
        'Notification settings',
      ]);
      await user.click(screen.getByRole('menuitem', { name: 'Expand chat' }));

      expect(screen.getByRole('dialog', { name: 'Design team' })).toHaveAttribute('data-expanded', 'true');
      expect(headerControlNames()).toEqual([
        'Back to conversations',
        'Collapse chat',
        'Notification settings',
        'Close chat',
      ]);
    });

    test('on a small screen the menu gets no expand item', async () => {
      screenSize.isSmallScreen = true;
      renderPanel({ onBack: vi.fn(), settingsMenu });

      await userEvent
        .setup({ pointerEventsCheck: 0 })
        .click(screen.getByRole('button', { name: 'Notification settings' }));
      expect(screen.getAllByRole('menuitem').map(item => item.textContent)).toEqual([
        'Set status',
        'Notification settings',
      ]);
    });

    test('the conversation list keeps its own expand and sound icons', async () => {
      renderPanel({ onToggleSound: vi.fn(), settingsMenu });
      expect(headerControlNames()).toEqual(['Expand chat', 'Mute chat sound', 'Notification settings', 'Close chat']);
      expect(screen.getByRole('button', { name: 'Expand chat' }).querySelector('svg')).toHaveClass(
        'size-6',
        'sm:size-4'
      );

      await userEvent
        .setup({ pointerEventsCheck: 0 })
        .click(screen.getByRole('button', { name: 'Notification settings' }));
      expect(screen.getAllByRole('menuitem').map(item => item.textContent)).toEqual([
        'Set status',
        'Notification settings',
      ]);
    });

    test('without a settings menu, a thread keeps its expand and sound icons', () => {
      renderPanel({ onBack: vi.fn(), onToggleSound: vi.fn() });
      expect(headerControlNames()).toEqual(['Back to conversations', 'Expand chat', 'Mute chat sound', 'Close chat']);
    });
  });

  describe('expand / collapse', () => {
    test('expands to a centered dialog and collapses back with the same keyboard-operable button', async () => {
      const user = userEvent.setup();
      renderPanel();
      const dialog = screen.getByRole('dialog', { name: 'Design team' });
      expect(dialog).toHaveAttribute('data-expanded', 'false');

      const toggle = screen.getByRole('button', { name: 'Expand chat' });
      toggle.focus();
      await user.keyboard('{Enter}');

      expect(dialog).toHaveAttribute('data-expanded', 'true');
      expect(dialog.className).toContain('-translate-x-1/2');
      expect(toggle).toHaveAccessibleName('Collapse chat');
      expect(toggle).toHaveFocus();

      await user.keyboard(' ');
      expect(dialog).toHaveAttribute('data-expanded', 'false');
      expect(toggle).toHaveAccessibleName('Expand chat');
    });

    test('dims the page behind the expanded panel, like other dialogs, and a click on it collapses the panel', async () => {
      const user = userEvent.setup();
      renderPanel();
      expect(document.querySelector('[data-slot="chat-backdrop"]')).not.toBeInTheDocument();
      await user.click(screen.getByRole('button', { name: 'Expand chat' }));
      const backdrop = document.querySelector('[data-slot="chat-backdrop"]');
      expect(backdrop).toHaveClass('bg-black/50');
      await user.click(backdrop as Element);
      expect(screen.getByRole('dialog', { name: 'Design team' })).toHaveAttribute('data-expanded', 'false');
      expect(document.querySelector('[data-slot="chat-backdrop"]')).not.toBeInTheDocument();
    });

    test('has no backdrop full-screen on a small screen', () => {
      screenSize.isSmallScreen = true;
      renderPanel();
      expect(document.querySelector('[data-slot="chat-backdrop"]')).not.toBeInTheDocument();
    });

    test('tells assistive technology whether the panel is expanded', async () => {
      renderPanel();
      const toggle = screen.getByRole('button', { name: 'Expand chat' });
      expect(toggle).toHaveAttribute('aria-expanded', 'false');
      await userEvent.setup().click(toggle);
      expect(toggle).toHaveAttribute('aria-expanded', 'true');
    });

    test('keeps the same body element across the toggle, so the open thread and its state survive', async () => {
      renderPanel({ children: <input aria-label="draft" defaultValue="unsent text" /> });
      const input = screen.getByRole('textbox', { name: 'draft' });
      await userEvent.setup().click(screen.getByRole('button', { name: 'Expand chat' }));
      expect(screen.getByRole('textbox', { name: 'draft' })).toBe(input);
      expect(input).toHaveValue('unsent text');
    });

    test('has no expand control on a small screen, where the panel is already full-screen', () => {
      screenSize.isSmallScreen = true;
      renderPanel();
      expect(screen.queryByRole('button', { name: 'Expand chat' })).not.toBeInTheDocument();
    });
  });

  describe('page scroll behind the panel', () => {
    test('leaves the page scrollable while the panel is the small floating window', () => {
      renderPanel();
      expect(document.body.style.overflow).toBe('');
    });

    test('locks page scroll while expanded and restores the previous value on collapse', async () => {
      document.body.style.overflow = 'scroll';
      const user = userEvent.setup();
      renderPanel();
      await user.click(screen.getByRole('button', { name: 'Expand chat' }));
      expect(document.body.style.overflow).toBe('hidden');
      await user.click(screen.getByRole('button', { name: 'Collapse chat' }));
      expect(document.body.style.overflow).toBe('scroll');
    });

    test('locks page scroll while the panel covers a small screen and releases it on close', () => {
      screenSize.isSmallScreen = true;
      const { rerender } = renderPanel();
      expect(document.body.style.overflow).toBe('hidden');
      rerender(<ChatPanel {...baseProps} open={false} />);
      expect(document.body.style.overflow).toBe('');
    });

    test('leaves <html> alone, so a dialog that locks <body> does not reset the page scroll', async () => {
      renderPanel();
      await userEvent.setup().click(screen.getByRole('button', { name: 'Expand chat' }));
      expect(document.documentElement.style.overflow).toBe('');
    });

    test('releases the lock when the panel unmounts while expanded', async () => {
      const { unmount } = renderPanel();
      await userEvent.setup().click(screen.getByRole('button', { name: 'Expand chat' }));
      unmount();
      expect(document.body.style.overflow).toBe('');
    });
  });
  describe('Escape and the app Back button', () => {
    test('on a small screen, steps back from the thread instead of closing', () => {
      screenSize.isSmallScreen = true;
      const onBack = vi.fn();
      const onClose = vi.fn();
      renderPanel({ onBack, onClose });
      expect(back()).toBe(true);
      expect(onBack).toHaveBeenCalledTimes(1);
      expect(onClose).not.toHaveBeenCalled();
    });

    test('on a small screen without a thread open, closes the panel', () => {
      screenSize.isSmallScreen = true;
      const onClose = vi.fn();
      renderPanel({ onClose });
      expect(back()).toBe(true);
      expect(onClose).toHaveBeenCalledTimes(1);
    });

    test('leaves Escape to the page while the panel is the floating desktop card', () => {
      const onBack = vi.fn();
      const onClose = vi.fn();
      renderPanel({ onBack, onClose });
      expect(back()).toBe(false);
      expect(onBack).not.toHaveBeenCalled();
      expect(onClose).not.toHaveBeenCalled();
    });

    test('closes the expanded desktop panel', async () => {
      const onClose = vi.fn();
      renderPanel({ onClose });
      await userEvent.setup().click(screen.getByRole('button', { name: 'Expand chat' }));
      expect(back()).toBe(true);
      expect(onClose).toHaveBeenCalledTimes(1);
    });

    test('a dialog opened from inside the chat closes first, then the thread steps back', () => {
      screenSize.isSmallScreen = true;
      const onBack = vi.fn();
      const onClose = vi.fn();
      renderPanel({ onBack, onClose, children: <OpenDialog /> });
      expect(screen.getByRole('dialog', { name: 'Group settings' })).toBeInTheDocument();

      expect(back()).toBe(true);
      expect(screen.queryByRole('dialog', { name: 'Group settings' })).not.toBeInTheDocument();
      expect(onBack).not.toHaveBeenCalled();
      expect(onClose).not.toHaveBeenCalled();

      expect(back()).toBe(true);
      expect(onBack).toHaveBeenCalledTimes(1);
      expect(onClose).not.toHaveBeenCalled();
    });

    test('search opened over the expanded panel closes first, the panel stays', async () => {
      const onClose = vi.fn();
      const onSearchClose = vi.fn();
      renderPanel({ onClose });
      await userEvent.setup().click(screen.getByRole('button', { name: 'Expand chat' }));
      render(
        <SearchOverlay
          isOpen={true}
          onClose={onSearchClose}
          state="empty"
          tags={[]}
          inputValue=""
          onInputChange={() => {}}
          onTagAdd={() => {}}
          onTagRemove={() => {}}
          maxTags={5}
          categories={[]}
          allSidebarCategories={[]}
          disclaimer=""
          noResultsTerms=""
        />
      );
      expect(back()).toBe(true);
      expect(onSearchClose).toHaveBeenCalledTimes(1);
      expect(onClose).not.toHaveBeenCalled();
    });

    test('stops listening once the panel no longer covers the page', () => {
      screenSize.isSmallScreen = true;
      const onClose = vi.fn();
      const { rerender } = renderPanel({ onClose });
      rerender(<ChatPanel {...baseProps} onClose={onClose} open={false} />);
      expect(back()).toBe(false);
      expect(onClose).not.toHaveBeenCalled();
    });
  });

  // The on-screen keyboard shrinks the visual viewport, not the layout viewport
  // a fixed panel is pinned to, so the composer at the bottom would sit behind it.
  describe('on-screen keyboard', () => {
    const stubVisualViewport = (offsetTop: number, height: number) => {
      const viewport = Object.assign(new EventTarget(), { offsetTop, height });
      vi.stubGlobal('visualViewport', viewport);
      return viewport;
    };

    afterEach(() => {
      vi.unstubAllGlobals();
    });

    test('on a small screen the panel follows the visible area above the keyboard', () => {
      screenSize.isSmallScreen = true;
      const viewport = stubVisualViewport(0, 844);
      renderPanel();

      const panel = screen.getByRole('dialog');
      expect(panel).toHaveStyle({ top: '0px', height: '844px', bottom: 'auto' });

      Object.assign(viewport, { offsetTop: 24, height: 460 });
      act(() => {
        viewport.dispatchEvent(new Event('resize'));
      });
      expect(panel).toHaveStyle({ top: '24px', height: '460px', bottom: 'auto' });
    });

    test('on a small screen an opaque sheet behind the panel hides the page under and around the keyboard', () => {
      screenSize.isSmallScreen = true;
      stubVisualViewport(24, 460);
      renderPanel();

      const underlay = document.querySelector('[data-slot="chat-underlay"]');
      expect(underlay).toHaveAttribute('aria-hidden', 'true');
      expect(underlay).toHaveClass('fixed', 'inset-x-0', '-top-[100vh]', '-bottom-[100vh]', 'bg-card');
      expect(underlay?.compareDocumentPosition(screen.getByRole('dialog'))).toBe(Node.DOCUMENT_POSITION_FOLLOWING);
    });

    test('the floating and expanded desktop panels have no such sheet', async () => {
      renderPanel();
      expect(document.querySelector('[data-slot="chat-underlay"]')).not.toBeInTheDocument();
      await userEvent.setup().click(screen.getByRole('button', { name: 'Expand chat' }));
      expect(document.querySelector('[data-slot="chat-underlay"]')).not.toBeInTheDocument();
    });

    test('the floating desktop card is left where its classes put it', () => {
      const viewport = stubVisualViewport(0, 500);
      const addEventListener = vi.spyOn(viewport, 'addEventListener');
      renderPanel();

      expect(screen.getByRole('dialog').getAttribute('style')).toBeNull();
      expect(addEventListener).not.toHaveBeenCalled();
    });
  });
});
