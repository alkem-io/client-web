import { Loader2, XIcon } from 'lucide-react';
import type { MouseEvent, ReactElement, ReactNode } from 'react';
import { useTranslation } from 'react-i18next';
import { dialogSubmitMarker } from '@/crd/lib/dialogSubmitShortcut';
import { cn } from '@/crd/lib/utils';
import {
  AlertDialog,
  AlertDialogAction,
  AlertDialogCancel,
  AlertDialogContent,
  AlertDialogDescription,
  AlertDialogFooter,
  AlertDialogHeader,
  AlertDialogTitle,
  AlertDialogTrigger,
} from '@/crd/primitives/alert-dialog';

/**
 * ConfirmationDialog — two shapes in one component.
 *
 * 1. Confirm variant (default/destructive) — legacy shape. 2 buttons: Cancel + Confirm.
 *    Existing callers continue to work unchanged.
 *
 * 2. Discard variant — 3-button "Save / Discard & leave / Cancel" shape used by the
 *    CRD Space Settings Layout tab when the admin tries to navigate away with an
 *    unsaved buffer (spec 045 FR-026).
 */

type ConfirmationDialogConfirmProps = {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  title: string;
  description: string;
  confirmLabel: string;
  /** Trigger for dialogs that restore focus to the opener on close. */
  trigger?: ReactElement;
  /** Moves the focus once the dialog has closed, for one opened without a `trigger` (e.g. from a menu item). */
  onCloseAutoFocus?: () => void;
  cancelLabel?: string;
  /**
   * Called with the confirm click. The dialog closes right after it returns, unless the handler calls
   * `event.preventDefault()` — an async confirm does that to stay open (with `loading`) until it settles.
   */
  onConfirm: (event: MouseEvent<HTMLButtonElement>) => void;
  onCancel?: () => void;
  variant?: 'default' | 'destructive';
  loading?: boolean;
  /** Disables the confirm action independently of `loading` (e.g. a typed-name guard that hasn't matched yet). */
  confirmDisabled?: boolean;
  /** Optional structured body rendered beneath the description (e.g. a content list). */
  children?: ReactNode;
  /** Show an X close control in the title bar — closes via the cancel path (no action performed). */
  showCloseButton?: boolean;
  /** Escape hatch to raise the dialog above a custom overlay (e.g. the fullscreen task board). */
  overlayClassName?: string;
  contentClassName?: string;
};

type ConfirmationDialogDiscardProps = {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  variant: 'discard';
  title: string;
  description: string;
  saveLabel: string;
  discardLabel: string;
  cancelLabel?: string;
  onSave: () => void;
  onDiscard: () => void;
  onCancel?: () => void;
  loading?: boolean;
  /** Disables Save while the buffered changes are invalid; Discard and Cancel stay available. */
  saveDisabled?: boolean;
};

type ConfirmationDialogProps = ConfirmationDialogConfirmProps | ConfirmationDialogDiscardProps;

function isDiscardVariant(props: ConfirmationDialogProps): props is ConfirmationDialogDiscardProps {
  return 'variant' in props && props.variant === 'discard';
}

export function ConfirmationDialog(props: ConfirmationDialogProps) {
  const { t } = useTranslation('crd-space');

  if (isDiscardVariant(props)) {
    const {
      open,
      onOpenChange,
      title,
      description,
      saveLabel,
      discardLabel,
      cancelLabel,
      onSave,
      onDiscard,
      onCancel,
      loading = false,
      saveDisabled = false,
    } = props;

    const handleCancel = () => {
      onCancel?.();
      onOpenChange(false);
    };

    return (
      <AlertDialog open={open} onOpenChange={onOpenChange}>
        {/* The z-[90] is necessary to ensure the dialog appears above other dialogs (memos, whiteboards) that have z-[60]. */}
        <AlertDialogContent className="z-[90]">
          <AlertDialogHeader>
            <AlertDialogTitle>{title}</AlertDialogTitle>
            <AlertDialogDescription>{description}</AlertDialogDescription>
          </AlertDialogHeader>
          <AlertDialogFooter>
            <AlertDialogCancel onClick={handleCancel} disabled={loading}>
              {cancelLabel ?? t('dialogs.cancel')}
            </AlertDialogCancel>
            <AlertDialogAction
              onClick={onDiscard}
              disabled={loading}
              aria-busy={loading}
              className={cn('bg-destructive text-destructive-foreground hover:bg-destructive/90')}
            >
              {discardLabel}
            </AlertDialogAction>
            {/* Save is the safe default action — rendered last and auto-focused so Enter triggers onSave, not
                onDiscard. A disabled Save cannot take focus, so Radix falls back to Cancel. */}
            <AlertDialogAction
              {...dialogSubmitMarker}
              onClick={onSave}
              disabled={loading || saveDisabled}
              aria-busy={loading}
              autoFocus={!saveDisabled}
            >
              {saveLabel}
            </AlertDialogAction>
          </AlertDialogFooter>
        </AlertDialogContent>
      </AlertDialog>
    );
  }

  const {
    open,
    onOpenChange,
    title,
    description,
    confirmLabel,
    trigger,
    onCloseAutoFocus,
    cancelLabel,
    onConfirm,
    onCancel,
    variant = 'default',
    loading = false,
    confirmDisabled = false,
    children,
    showCloseButton = false,
    overlayClassName,
    contentClassName,
  } = props;

  const handleCancel = () => {
    onCancel?.();
    onOpenChange(false);
  };

  return (
    <AlertDialog open={open} onOpenChange={onOpenChange}>
      {trigger && <AlertDialogTrigger asChild={true}>{trigger}</AlertDialogTrigger>}
      {/* The z-[90] is necessary to ensure the dialog appears above some other dialogs like memos or whiteboards that have z-[60]. */}
      <AlertDialogContent
        overlayClassName={overlayClassName}
        className={cn('z-[90]', contentClassName)}
        onCloseAutoFocus={onCloseAutoFocus}
      >
        {showCloseButton && (
          <button
            type="button"
            onClick={handleCancel}
            disabled={loading}
            aria-label={t('dialogs.close')}
            className="ring-offset-background focus-visible:ring-ring absolute top-4 right-4 cursor-pointer rounded-xs opacity-70 transition-opacity hover:opacity-100 focus-visible:ring-2 focus-visible:ring-offset-2 focus-visible:outline-hidden disabled:pointer-events-none [&_svg]:pointer-events-none [&_svg]:size-4 [&_svg]:shrink-0"
          >
            <XIcon aria-hidden="true" />
          </button>
        )}
        <AlertDialogHeader>
          <AlertDialogTitle>{title}</AlertDialogTitle>
          <AlertDialogDescription>{description}</AlertDialogDescription>
        </AlertDialogHeader>
        {children}
        <AlertDialogFooter>
          <AlertDialogCancel onClick={handleCancel} disabled={loading}>
            {cancelLabel ?? t('dialogs.cancel')}
          </AlertDialogCancel>
          <AlertDialogAction
            {...dialogSubmitMarker}
            onClick={onConfirm}
            disabled={loading || confirmDisabled}
            aria-busy={loading}
            className={cn(
              variant === 'destructive' && 'bg-destructive text-destructive-foreground hover:bg-destructive/90'
            )}
          >
            {loading && <Loader2 aria-hidden="true" className="mr-1.5 size-4 animate-spin" />}
            {confirmLabel}
          </AlertDialogAction>
        </AlertDialogFooter>
      </AlertDialogContent>
    </AlertDialog>
  );
}
