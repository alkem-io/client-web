import { render, screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { type ReactNode, useEffect } from 'react';
import { afterEach, describe, expect, test, vi } from 'vitest';
import { ConfirmationDialog } from '@/crd/components/dialogs/ConfirmationDialog';
import { Dialog, DialogContent, DialogTitle } from '@/crd/primitives/dialog';
import { DropdownMenu, DropdownMenuContent, DropdownMenuTrigger } from '@/crd/primitives/dropdown-menu';
import { HoverCard, HoverCardContent, HoverCardTrigger } from '@/crd/primitives/hover-card';
import { Popover, PopoverContent, PopoverTrigger } from '@/crd/primitives/popover';
import { Tooltip, TooltipContent, TooltipTrigger } from '@/crd/primitives/tooltip';
import { CallOverlay } from './CallOverlay';

vi.mock('react-i18next', () => ({ useTranslation: () => ({ t: (key: string) => key }) }));

const baseProps = { label: 'Call', closeLabel: 'Close call' };

describe('CallOverlay', () => {
  test('renders the call UI inside a named dialog while open', () => {
    render(
      <CallOverlay {...baseProps} open={true} onRequestClose={vi.fn()}>
        <p>call ui</p>
      </CallOverlay>
    );
    expect(screen.getByRole('dialog', { name: 'Call' })).toBeInTheDocument();
    expect(screen.getByText('call ui')).toBeInTheDocument();
  });

  test('links to the call UI license in a new tab, and says so to screen readers', () => {
    render(
      <CallOverlay
        {...baseProps}
        open={true}
        onRequestClose={vi.fn()}
        licenseHref="/element-call/SOURCE.html"
        licenseLabel="Open-source license"
        licenseNewTabLabel="opens in a new tab"
      >
        <p>call ui</p>
      </CallOverlay>
    );
    const link = screen.getByRole('link', { name: 'Open-source license (opens in a new tab)' });
    expect(link).toHaveAttribute('href', '/element-call/SOURCE.html');
    expect(link).toHaveAttribute('target', '_blank');
    expect(link).toHaveAttribute('rel', 'noopener noreferrer');
  });

  test('shows no license link without a license page', () => {
    render(
      <CallOverlay {...baseProps} open={true} onRequestClose={vi.fn()}>
        <p>call ui</p>
      </CallOverlay>
    );
    expect(screen.queryByRole('link')).not.toBeInTheDocument();
  });

  test('renders nothing while closed', () => {
    render(
      <CallOverlay {...baseProps} open={false} onRequestClose={vi.fn()}>
        <p>call ui</p>
      </CallOverlay>
    );
    expect(screen.queryByText('call ui')).not.toBeInTheDocument();
  });

  test('the close button and Escape ask the consumer to close', async () => {
    const onRequestClose = vi.fn();
    const user = userEvent.setup({ pointerEventsCheck: 0 });
    render(
      <CallOverlay {...baseProps} open={true} onRequestClose={onRequestClose}>
        <p>call ui</p>
      </CallOverlay>
    );
    await user.click(screen.getByRole('button', { name: 'Close call' }));
    expect(onRequestClose).toHaveBeenCalledTimes(1);
    await user.keyboard('{Escape}');
    expect(onRequestClose).toHaveBeenCalledTimes(2);
  });

  describe('the on-screen keyboard, and a call the side panel covers', () => {
    afterEach(() => {
      vi.restoreAllMocks();
      vi.unstubAllGlobals();
    });

    test.each([
      ['a full-screen window with the side panel stays above it', 40, <p key="chat">chat</p>, false, '460px', true],
      ['a full-screen window with the side panel hidden is left alone', 40, <p key="chat">chat</p>, true, '', false],
      ['a full-screen window without the side panel is left alone', 40, undefined, false, '', false],
      ['a centred window too narrow for both keeps its size', 50, <p key="chat">chat</p>, false, '', true],
      ['a window with room for both is left alone', 56, <p key="chat">chat</p>, false, '', false],
    ])('%s', (_case, widthInRem, sidePanel, sidePanelHidden, height, covered) => {
      const { matchMedia } = window;
      vi.spyOn(window, 'matchMedia').mockImplementation(query => {
        const minWidth = Number(/^not all and \(min-width: (\d+)rem\)$/.exec(query)?.[1]);
        return Object.assign(matchMedia(query), { matches: widthInRem < minWidth });
      });
      vi.stubGlobal('visualViewport', Object.assign(new EventTarget(), { offsetTop: 24, height: 460 }));
      render(
        <CallOverlay
          {...baseProps}
          open={true}
          onRequestClose={vi.fn()}
          sidePanel={sidePanel}
          sidePanelHidden={sidePanelHidden}
        >
          <p>call ui</p>
        </CallOverlay>
      );
      expect(screen.getByTestId('call-overlay').style.height).toBe(height);
      // Only a call the panel covers is taken out of reach; beside the panel it stays usable.
      expect(screen.getByTestId('call-region').hasAttribute('inert')).toBe(covered);
    });
  });

  const renderWithConfirm = () => {
    const onConfirm = vi.fn();
    const onCancel = vi.fn();
    const props = { title: 'Leave call?', description: 'You will leave the call.', confirmLabel: 'Leave call' };
    const ui = (confirmOpen: boolean) => (
      <CallOverlay
        {...baseProps}
        open={true}
        onRequestClose={vi.fn()}
        confirm={{ ...props, cancelLabel: 'Stay in call', open: confirmOpen, onConfirm, onCancel }}
      >
        <p>call ui</p>
      </CallOverlay>
    );
    const { rerender } = render(ui(false));
    // The confirmation opens on top of an overlay that is already showing, as it does in use.
    rerender(ui(true));
    return { onConfirm, onCancel, user: userEvent.setup({ pointerEventsCheck: 0 }) };
  };

  test('shows the leave confirmation when asked and reports the choice', async () => {
    const { onConfirm, user } = renderWithConfirm();
    expect(screen.getByRole('alertdialog', { name: 'Leave call?' })).toBeInTheDocument();
    await user.click(screen.getByRole('button', { name: 'Leave call' }));
    expect(onConfirm).toHaveBeenCalledTimes(1);
  });

  test('cancelling the confirmation keeps the call', async () => {
    const { onConfirm, onCancel, user } = renderWithConfirm();
    await user.click(screen.getByRole('button', { name: 'Stay in call' }));
    expect(onCancel).toHaveBeenCalled();
    expect(onConfirm).not.toHaveBeenCalled();
    expect(screen.getByText('call ui')).toBeInTheDocument();
  });

  test('toggling the side panel leaves the call UI mounted, in the same place in the page', () => {
    const onMount = vi.fn();
    const CallUi = () => {
      useEffect(() => onMount(), []);
      return <iframe title="call ui" />;
    };
    const ui = (sidePanel?: ReactNode) => (
      <CallOverlay {...baseProps} open={true} onRequestClose={vi.fn()} sidePanel={sidePanel}>
        <CallUi />
      </CallOverlay>
    );
    const { rerender } = render(ui());
    const frame = screen.getByTitle('call ui');
    // The same node taken out and put back would reload the frame, so removals count too.
    const observer = new MutationObserver(() => {});
    observer.observe(document.body, { childList: true, subtree: true });

    for (let i = 0; i < 2; i++) {
      rerender(ui(<p>chat</p>));
      expect(screen.getByText('chat').contains(frame)).toBe(false);
      rerender(ui());
      expect(screen.queryByText('chat')).not.toBeInTheDocument();
    }

    const moved = observer.takeRecords().flatMap(record => [...record.removedNodes, ...record.addedNodes]);
    observer.disconnect();
    expect(moved.length).toBeGreaterThan(0);
    expect(moved.some(node => node.contains(frame))).toBe(false);
    expect(screen.getByTitle('call ui')).toBe(frame);
    expect(onMount).toHaveBeenCalledTimes(1);
  });

  test('header actions sit before the close button', () => {
    render(
      <CallOverlay
        {...baseProps}
        open={true}
        onRequestClose={vi.fn()}
        headerActions={<button type="button">Chat</button>}
      >
        <p>call ui</p>
      </CallOverlay>
    );
    expect(
      screen.getAllByRole('button').map(button => button.getAttribute('aria-label') ?? button.textContent)
    ).toEqual(['Chat', 'Close call']);
  });

  describe('what the side panel opens', () => {
    const popups: [name: string, slot: string, popup: ReactNode][] = [
      [
        'menu',
        'dropdown-menu-content',
        <DropdownMenu key="menu" open={true}>
          <DropdownMenuTrigger>open</DropdownMenuTrigger>
          <DropdownMenuContent>popup</DropdownMenuContent>
        </DropdownMenu>,
      ],
      [
        'popover',
        'popover-content',
        <Popover key="popover" open={true}>
          <PopoverTrigger>open</PopoverTrigger>
          <PopoverContent>popup</PopoverContent>
        </Popover>,
      ],
      [
        'hover card',
        'hover-card-content',
        <HoverCard key="hover-card" open={true}>
          <HoverCardTrigger>open</HoverCardTrigger>
          <HoverCardContent>popup</HoverCardContent>
        </HoverCard>,
      ],
      [
        'tooltip',
        'tooltip-content',
        <Tooltip key="tooltip" open={true}>
          <TooltipTrigger>open</TooltipTrigger>
          <TooltipContent>popup</TooltipContent>
        </Tooltip>,
      ],
      [
        'dialog',
        'dialog-content',
        <Dialog key="dialog" open={true}>
          <DialogContent aria-describedby={undefined}>
            <DialogTitle>popup</DialogTitle>
          </DialogContent>
        </Dialog>,
      ],
      [
        'confirmation backdrop',
        'alert-dialog-overlay',
        <ConfirmationDialog
          key="confirmation"
          open={true}
          onOpenChange={vi.fn()}
          title="popup"
          description="popup"
          confirmLabel="Delete"
          onConfirm={vi.fn()}
        />,
      ],
    ];
    const popupIn = (slot: string) => document.querySelector(`[data-slot="${slot}"]`);

    test.each(popups)('a %s shows above the call window, and keeps its layer elsewhere', (_name, slot, popup) => {
      const { unmount } = render(
        <CallOverlay {...baseProps} open={true} onRequestClose={vi.fn()} sidePanel={popup}>
          <p>call ui</p>
        </CallOverlay>
      );
      expect(popupIn(slot)).toHaveClass('z-[90]');
      expect(popupIn(slot)).not.toHaveClass('z-50');
      unmount();

      render(popup);
      expect(popupIn(slot)).toHaveClass('z-50');
    });
  });
});
