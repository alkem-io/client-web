import { X } from 'lucide-react';
import { type ReactNode, type Ref, useLayoutEffect } from 'react';
import { useTranslation } from 'react-i18next';
import { useCombinedRefs } from '@/crd/lib/useCombinedRefs';
import { cn } from '@/crd/lib/utils';
import { Dialog, DialogContentRaw, DialogOverlay, DialogPortal, DialogTitle } from '@/crd/primitives/dialog';

type MemoEditorShellProps = {
  open: boolean;
  fullscreen?: boolean;
  onClose: () => void;
  title: ReactNode;
  titleExtra?: ReactNode;
  headerActions?: ReactNode;
  children: ReactNode;
  footer?: ReactNode;
  className?: string;
  contentRef?: Ref<HTMLDivElement>;
  onMounted?: (focusTarget: HTMLElement) => void;
};

export function MemoEditorShell({
  open,
  fullscreen,
  onClose,
  title,
  titleExtra,
  headerActions,
  children,
  footer,
  className,
  contentRef,
  onMounted,
}: MemoEditorShellProps) {
  const { t } = useTranslation('crd-space');
  const editorContentRef = useCombinedRefs<HTMLDivElement | null>(null, contentRef, element => {
    if (element) onMounted?.(element);
  });

  useLayoutEffect(() => {
    const element = editorContentRef.current;
    if (element) onMounted?.(element);
  }, [editorContentRef, onMounted]);

  return (
    <Dialog
      open={open}
      onOpenChange={isOpen => {
        if (!isOpen) onClose();
      }}
    >
      <DialogPortal>
        <DialogOverlay className="z-[60] bg-background/80 backdrop-blur-sm" />
        <DialogContentRaw
          ref={editorContentRef}
          // The editor has no description text; Radix's opt-out keeps its missing-description warning quiet.
          aria-describedby={undefined}
          onInteractOutside={e => e.preventDefault()}
          onPointerDownOutside={e => e.preventDefault()}
          onEscapeKeyDown={e => {
            e.preventDefault();
            onClose();
          }}
          className={cn(
            'fixed z-[60] bg-background flex flex-col',
            fullscreen
              ? 'inset-0'
              : 'top-[50%] left-[50%] translate-x-[-50%] translate-y-[-50%] max-w-[95vw] max-h-[90vh] w-full h-[85vh] rounded-lg border shadow-lg',
            className
          )}
        >
          {/* Header */}
          <div className="flex items-center gap-2 px-4 py-2 border-b border-border shrink-0">
            {/* Radix's DialogTitle labels the dialog (as WhiteboardEditorShell does); a hand-made id is not seen by its check. */}
            <DialogTitle asChild={true}>
              <div className="flex-1 min-w-0 flex items-center gap-2">
                {title}
                {titleExtra}
              </div>
            </DialogTitle>
            <div className="flex items-center gap-1 shrink-0">
              {headerActions}
              <button
                type="button"
                onClick={onClose}
                className="rounded-sm opacity-70 ring-offset-background transition-opacity hover:opacity-100 focus:outline-none focus:ring-2 focus:ring-ring focus:ring-offset-2 cursor-pointer p-1"
                aria-label={t('memo.close')}
              >
                <X className="size-5" />
              </button>
            </div>
          </div>

          {/* Body: editor (children is the CollaborativeMarkdownEditor) */}
          <div className="flex-1 min-h-0 relative">{children}</div>

          {/* Footer */}
          {footer && <div className="shrink-0">{footer}</div>}
        </DialogContentRaw>
      </DialogPortal>
    </Dialog>
  );
}
