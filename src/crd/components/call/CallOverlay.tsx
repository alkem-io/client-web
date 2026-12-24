import { ExternalLinkIcon, XIcon } from 'lucide-react';
import type { ReactNode } from 'react';
import { ConfirmationDialog } from '@/crd/components/dialogs/ConfirmationDialog';
import { useMediaQuery } from '@/crd/hooks/useMediaQuery';
import { useVisibleViewportArea } from '@/crd/hooks/useVisibleViewportArea';
import { OverlayLayerContext } from '@/crd/lib/overlayLayer';
import { Dialog, DialogContentRaw, DialogOverlay, DialogPortal, DialogTitle } from '@/crd/primitives/dialog';

export const callHeaderIconButtonClass =
  'flex size-8 items-center justify-center rounded-md text-muted-foreground hover:bg-accent hover:text-accent-foreground focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring';

type CallOverlayConfirm = {
  open: boolean;
  title: string;
  description: string;
  confirmLabel: string;
  cancelLabel: string;
  onConfirm: () => void;
  onCancel: () => void;
};

/** A link to the call UI's license and corresponding source, opened in a new tab; it needs both labels. */
type CallOverlayLicenseLink =
  | {
      licenseHref: string;
      licenseLabel: string;
      /** Screen-reader hint that the license link opens a new tab. */
      licenseNewTabLabel: string;
    }
  | { licenseHref?: undefined; licenseLabel?: string; licenseNewTabLabel?: string };

type CallOverlayProps = CallOverlayLicenseLink & {
  open: boolean;
  /** Accessible name of the overlay. */
  label: string;
  closeLabel: string;
  /** The close button or Escape; the consumer decides whether to confirm first. */
  onRequestClose: () => void;
  /** Set while Escape has something to close before the call itself: it then does this instead. */
  onEscape?: () => void;
  /** Shown above the overlay when closing needs a confirmation. */
  confirm?: CallOverlayConfirm;
  /** Controls shown in the top bar, just before close. */
  headerActions?: ReactNode;
  /** Shown with the call: a sibling of the call region, never around it, so the call UI stays mounted in place. */
  sidePanel?: ReactNode;
  /** The side panel is mounted but not shown. */
  sidePanelHidden?: boolean;
  /** The call UI itself. */
  children: ReactNode;
};

/**
 * The surface a call lives in, above everything else: the full viewport on
 * small screens, a large centred window over a dimmed backdrop on wider ones.
 * A click on the backdrop does nothing — leaving a call is never an accident.
 */
export function CallOverlay({
  open,
  label,
  closeLabel,
  onRequestClose,
  onEscape,
  licenseHref,
  licenseLabel,
  licenseNewTabLabel,
  confirm,
  headerActions,
  sidePanel,
  sidePanelHidden,
  children,
}: CallOverlayProps) {
  // Below 56rem the call's own controls do not fit beside the side panel, so the panel covers the call (`CallChatPanel`).
  const isTooNarrowForBoth = useMediaQuery('not all and (min-width: 56rem)');
  const sidePanelCoversCall = isTooNarrowForBoth && Boolean(sidePanel) && !sidePanelHidden;
  // Below `md` the window is full screen as well: follow the visible area so the panel's composer stays above the
  // on-screen keyboard.
  const isFullScreen = useMediaQuery('not all and (min-width: 48rem)');
  const visibleArea = useVisibleViewportArea(open && isFullScreen && sidePanelCoversCall);
  return (
    <>
      <Dialog
        open={open}
        onOpenChange={next => {
          // Only Escape gets here: a press outside is ignored, and the close button asks by itself.
          if (!next) {
            (onEscape ?? onRequestClose)();
          }
        }}
      >
        <DialogPortal>
          <DialogOverlay className="z-[80]" />
          <DialogContentRaw
            aria-describedby={undefined}
            data-testid="call-overlay"
            onInteractOutside={event => event.preventDefault()}
            style={visibleArea ? { ...visibleArea, bottom: 'auto' } : undefined}
            className="fixed inset-0 z-[80] flex flex-col overflow-hidden bg-background md:inset-auto md:top-1/2 md:left-1/2 md:h-[90vh] md:w-[90vw] md:-translate-x-1/2 md:-translate-y-1/2 md:rounded-lg md:border md:border-border md:shadow-lg"
          >
            <div className="flex h-10 shrink-0 items-center justify-between border-b border-border px-3">
              <DialogTitle className="text-body-emphasis">{label}</DialogTitle>
              <div className="flex items-center gap-2">
                {licenseHref && (
                  <a
                    href={licenseHref}
                    aria-label={`${licenseLabel} (${licenseNewTabLabel})`}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="inline-flex items-center gap-1 rounded-md px-2 text-caption text-muted-foreground underline-offset-4 hover:text-foreground hover:underline focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring"
                  >
                    {licenseLabel}
                    <ExternalLinkIcon aria-hidden="true" className="size-3" />
                  </a>
                )}
                {headerActions}
                <button
                  type="button"
                  aria-label={closeLabel}
                  onClick={onRequestClose}
                  data-testid="call-overlay-close"
                  className={callHeaderIconButtonClass}
                >
                  <XIcon aria-hidden="true" className="size-4" />
                </button>
              </div>
            </div>
            <div className="relative flex min-h-0 flex-1">
              {/* Moving or remounting the call UI reloads it and drops the call: this region only changes width. */}
              {/* Covered, it is out of sight: keyboard and assistive technology must not reach its controls. */}
              <div inert={sidePanelCoversCall} data-testid="call-region" className="min-w-0 flex-1">
                {children}
              </div>
              {/* What the panel opens is portalled out of this window, so it needs a layer above it. */}
              <OverlayLayerContext value="z-[90]">{sidePanel}</OverlayLayerContext>
            </div>
          </DialogContentRaw>
        </DialogPortal>
      </Dialog>
      {confirm && (
        <ConfirmationDialog
          open={confirm.open}
          onOpenChange={next => {
            if (!next) {
              confirm.onCancel();
            }
          }}
          title={confirm.title}
          description={confirm.description}
          confirmLabel={confirm.confirmLabel}
          cancelLabel={confirm.cancelLabel}
          variant="destructive"
          onConfirm={confirm.onConfirm}
        />
      )}
    </>
  );
}
