import * as DialogPrimitive from '@radix-ui/react-dialog';
import { XIcon } from 'lucide-react';
import * as React from 'react';

import { OverlayLayerContext } from '@/crd/lib/overlayLayer';
import { cn } from '@/crd/lib/utils';

/**
 * Marker attribute for fixed overlays that live OUTSIDE the Radix dialog layer
 * (e.g. the cookie-consent banner) but must not dismiss an open modal when
 * clicked: Radix treats any pointer-down outside its layer as a backdrop
 * dismiss. Tag the overlay's root element with this attribute and dialog
 * content ignores interactions originating from it — a generic escape hatch,
 * no overlay-specific knowledge in the dialog.
 */
export const DIALOG_DISMISS_IGNORE_ATTR = 'data-dialog-dismiss-ignore';

type InteractOutsideHandler = React.ComponentPropsWithoutRef<typeof DialogPrimitive.Content>['onInteractOutside'];

const isInDismissIgnored = (node: EventTarget | null) =>
  node instanceof Element && node.closest(`[${DIALOG_DISMISS_IGNORE_ATTR}]`) !== null;

// A press is judged by where it started. On touch, Radix runs its outside check on the
// click that follows the tap, when the pressed element may already be gone (a Back
// button that removes itself) and no longer sits inside its marked overlay.
const pressesStartedInIgnored = new WeakSet<Event>();
if (typeof document !== 'undefined') {
  document.addEventListener(
    'pointerdown',
    event => {
      if (isInDismissIgnored(event.target)) pressesStartedInIgnored.add(event);
    },
    true
  );
}

const guardInteractOutside =
  (userHandler: InteractOutsideHandler): NonNullable<InteractOutsideHandler> =>
  event => {
    if (pressesStartedInIgnored.has(event.detail.originalEvent) || isInDismissIgnored(event.target)) {
      event.preventDefault();
      return;
    }
    userHandler?.(event);
  };

function Dialog({ ...props }: React.ComponentProps<typeof DialogPrimitive.Root>) {
  return <DialogPrimitive.Root data-slot="dialog" {...props} />;
}

function DialogTrigger({ ...props }: React.ComponentProps<typeof DialogPrimitive.Trigger>) {
  return <DialogPrimitive.Trigger data-slot="dialog-trigger" {...props} />;
}

function DialogPortal({ ...props }: React.ComponentProps<typeof DialogPrimitive.Portal>) {
  return <DialogPrimitive.Portal data-slot="dialog-portal" {...props} />;
}

function DialogClose({ ...props }: React.ComponentProps<typeof DialogPrimitive.Close>) {
  return <DialogPrimitive.Close data-slot="dialog-close" {...props} />;
}

const DialogOverlay = React.forwardRef<
  React.ElementRef<typeof DialogPrimitive.Overlay>,
  React.ComponentPropsWithoutRef<typeof DialogPrimitive.Overlay>
>(({ className, ...props }, ref) => {
  const layer = React.useContext(OverlayLayerContext);
  return (
    <DialogPrimitive.Overlay
      ref={ref}
      data-slot="dialog-overlay"
      className={cn(
        'data-[state=open]:animate-in data-[state=closed]:animate-out data-[state=closed]:fade-out-0 data-[state=open]:fade-in-0 fixed inset-0 z-50 bg-black/50',
        layer,
        className
      )}
      {...props}
    />
  );
});
DialogOverlay.displayName = DialogPrimitive.Overlay.displayName;

/**
 * Raw Radix Dialog.Content wrapper without default styling or close button.
 * Use when a composite needs full control over header/footer layout and keyboard/outside-click handlers
 * (e.g. blocking modals, fullscreen editor shells). Consumers must render their own close control and
 * wrap the trigger in `Dialog` + `DialogPortal` + `DialogOverlay`.
 */
const DialogContentRaw = React.forwardRef<
  React.ElementRef<typeof DialogPrimitive.Content>,
  React.ComponentPropsWithoutRef<typeof DialogPrimitive.Content>
>(({ className, onInteractOutside, ...props }, ref) => (
  <DialogPrimitive.Content
    ref={ref}
    data-slot="dialog-content-raw"
    className={cn('pointer-events-auto', className)}
    onInteractOutside={guardInteractOutside(onInteractOutside)}
    {...props}
  />
));
DialogContentRaw.displayName = 'DialogContentRaw';

const DialogContent = React.forwardRef<
  React.ElementRef<typeof DialogPrimitive.Content>,
  React.ComponentPropsWithoutRef<typeof DialogPrimitive.Content> & {
    closeLabel?: string;
    /** Optional className for the overlay — escape hatch for stacking fixes (e.g. when this dialog is opened on top of another z-[60] dialog like the whiteboard editor). */
    overlayClassName?: string;
    /** Suppress the built-in top-right close — for dialogs whose content already provides its own close control. */
    hideClose?: boolean;
  }
>(({ className, children, closeLabel, overlayClassName, hideClose, onInteractOutside, ...props }, ref) => {
  const layer = React.useContext(OverlayLayerContext);
  return (
    <DialogPortal>
      <DialogOverlay className={overlayClassName} />
      <DialogPrimitive.Content
        ref={ref}
        data-slot="dialog-content"
        onInteractOutside={guardInteractOutside(onInteractOutside)}
        className={cn(
          'bg-background data-[state=open]:animate-in data-[state=closed]:animate-out data-[state=closed]:fade-out-0 data-[state=open]:fade-in-0 data-[state=closed]:zoom-out-95 data-[state=open]:zoom-in-95 fixed top-[50%] left-[50%] z-50 grid w-full max-w-[calc(100%-2rem)] translate-x-[-50%] translate-y-[-50%] gap-4 rounded-lg border p-6 shadow-lg duration-200 sm:max-w-lg max-h-[calc(100dvh-2rem)] overflow-y-auto',
          layer,
          className
        )}
        {...props}
      >
        {children}
        {!hideClose && (
          <DialogPrimitive.Close
            className="ring-offset-background focus:ring-ring data-[state=open]:bg-accent data-[state=open]:text-muted-foreground absolute top-4 right-4 rounded-xs opacity-70 transition-opacity hover:opacity-100 focus:ring-2 focus:ring-offset-2 focus:outline-hidden disabled:pointer-events-none cursor-pointer [&_svg]:pointer-events-none [&_svg]:shrink-0 [&_svg:not([class*='size-'])]:size-4"
            aria-label={closeLabel}
          >
            <XIcon />
          </DialogPrimitive.Close>
        )}
      </DialogPrimitive.Content>
    </DialogPortal>
  );
});
DialogContent.displayName = DialogPrimitive.Content.displayName;

function DialogHeader({ className, ...props }: React.ComponentProps<'div'>) {
  return (
    <div
      data-slot="dialog-header"
      className={cn('flex flex-col gap-2 text-center sm:text-left', className)}
      {...props}
    />
  );
}

function DialogFooter({ className, ...props }: React.ComponentProps<'div'>) {
  return (
    <div
      data-slot="dialog-footer"
      className={cn('flex flex-col-reverse gap-2 sm:flex-row sm:justify-end', className)}
      {...props}
    />
  );
}

const DialogTitle = React.forwardRef<
  React.ElementRef<typeof DialogPrimitive.Title>,
  React.ComponentPropsWithoutRef<typeof DialogPrimitive.Title>
>(({ className, ...props }, ref) => (
  <DialogPrimitive.Title
    ref={ref}
    data-slot="dialog-title"
    className={cn('text-subsection-title leading-none', className)}
    {...props}
  />
));
DialogTitle.displayName = DialogPrimitive.Title.displayName;

const DialogDescription = React.forwardRef<
  React.ElementRef<typeof DialogPrimitive.Description>,
  React.ComponentPropsWithoutRef<typeof DialogPrimitive.Description>
>(({ className, ...props }, ref) => (
  <DialogPrimitive.Description
    ref={ref}
    data-slot="dialog-description"
    className={cn('text-muted-foreground text-body', className)}
    {...props}
  />
));
DialogDescription.displayName = DialogPrimitive.Description.displayName;

export {
  Dialog,
  DialogClose,
  DialogContent,
  DialogContentRaw,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogOverlay,
  DialogPortal,
  DialogTitle,
  DialogTrigger,
};
