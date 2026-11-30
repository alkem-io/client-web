import { ChevronsRight, Layout, Menu } from 'lucide-react';
import { type ReactNode, useEffect, useRef } from 'react';
import { createPortal } from 'react-dom';
import { useTranslation } from 'react-i18next';
import { useDragScroll } from '@/crd/hooks/useDragScroll';
import { useMediaQuery } from '@/crd/hooks/useMediaQuery';
import { cn } from '@/crd/lib/utils';
import { Button } from '@/crd/primitives/button';
import { Sheet, SheetContent, SheetHeader, SheetTitle } from '@/crd/primitives/sheet';

export type SubspaceFlowPhase = {
  id: string;
  label: string;
  description?: string;
  /** Id of this phase's configured default callout template, if any — used to pre-load the create-callout form. */
  defaultCalloutTemplateId?: string;
};

export type SubspaceFlowTabsProps = {
  phases: SubspaceFlowPhase[];
  activePhaseId: string | undefined;
  onPhaseChange: (id: string) => void;
  canEditFlow?: boolean;
  editFlowHref?: string;
  onEditFlowClick?: () => void;
  /**
   * Desktop-only: right-aligned slot on the flow-strip row (e.g. the header
   * action icons riding the sticky row). Not shown on the mobile bottom bar.
   */
  action?: ReactNode;
  /** Controlled drawer open state for the mobile hamburger menu. */
  mobileMenuOpen?: boolean;
  /** Omit to hide the bottom-bar hamburger (nothing to show in the drawer). */
  onMobileMenuOpenChange?: (open: boolean) => void;
  /** Drawer body — sidebar items, edit-flow link, etc. Composed by the consumer. */
  mobileMenuContent?: ReactNode;
  /** Drawer header label. Defaults to the `flow.menu` translation. */
  mobileMenuTitle?: string;
  /** Shown instead of the phases when there are none to list. Defaults to the `flow.emptyState` translation. */
  emptyMessage?: string;
  className?: string;
};

const TAB_LIST_CLASSES =
  'flex items-center gap-3 overflow-x-auto scrollbar-hide [-ms-overflow-style:none] [scrollbar-width:none]';

// Short (1rem) right-edge fade so the strip reads as "scrollable" without
// swallowing the last tab. Paired with a wider trailing pad on the list (see
// below) so the final phase can still be scrolled fully clear of the fade.
const TAB_LIST_FADE_CLASSES =
  '[mask-image:linear-gradient(to_right,black_calc(100%-1rem),transparent)] [-webkit-mask-image:linear-gradient(to_right,black_calc(100%-1rem),transparent)]';

/**
 * Whether the mobile fixed bottom bar renders. Without a menu and with no phases to switch
 * between it would be empty, so it is omitted; consumers use this to reserve its clearance.
 */
export const hasMobileFlowBar = (phaseCount: number, hasMenu: boolean) => hasMenu || phaseCount > 1;

export function SubspaceFlowTabs({
  phases,
  activePhaseId,
  onPhaseChange,
  canEditFlow,
  editFlowHref,
  onEditFlowClick,
  action,
  mobileMenuOpen,
  onMobileMenuOpenChange,
  mobileMenuContent,
  mobileMenuTitle,
  emptyMessage,
  className,
}: SubspaceFlowTabsProps) {
  const { t } = useTranslation('crd-subspace');
  const isMobile = useMediaQuery('(max-width: 639px)');

  // One drawer instance, always mounted and controlled by props. It is opened
  // from multiple triggers at different breakpoints: the mobile bottom-bar
  // hamburger (below, <=639px) and the tablet hamburger in `SubspaceHeader`
  // (640–1023px, wired by the consumer). At >=lg the desktop sidebar replaces
  // it and no trigger is shown — the Sheet just stays closed.
  const drawer = (
    <Sheet open={mobileMenuOpen ?? false} onOpenChange={onMobileMenuOpenChange}>
      <SheetContent side="left" closeLabel={t('a11y.close')}>
        <SheetHeader>
          <SheetTitle>{mobileMenuTitle ?? t('flow.menu')}</SheetTitle>
        </SheetHeader>
        <div className="px-4 pb-6 overflow-y-auto">{mobileMenuContent}</div>
      </SheetContent>
    </Sheet>
  );

  // Mobile renders the fixed bottom bar even with zero phases: it hosts the
  // only *visible* drawer trigger at that width (the left-edge swipe gesture
  // also opens the drawer, but it is a discoverable-by-accident enhancement,
  // not an affordance), so dropping it would strand the user with no way to
  // reach About / leads / the sidebar actions.
  if (isMobile) {
    return (
      <>
        {phases.length === 0 && <EmptyFlowState className={className} message={emptyMessage} />}
        <MobileFlowBar
          phases={phases}
          activePhaseId={activePhaseId}
          onPhaseChange={onPhaseChange}
          mobileMenuOpen={mobileMenuOpen}
          onMobileMenuOpenChange={onMobileMenuOpenChange}
        />
        {drawer}
      </>
    );
  }

  if (phases.length === 0) {
    // Keep the `action` slot (header icons incl. the tablet hamburger) on the
    // row — it is the only sidebar/drawer trigger between sm and lg.
    return (
      <>
        <div className={cn('flex items-center gap-4', className)}>
          <EmptyFlowState className="flex-1" message={emptyMessage} />
          {action && <div className="shrink-0 flex items-center">{action}</div>}
        </div>
        {drawer}
      </>
    );
  }

  return (
    <>
      <DesktopFlowStrip
        phases={phases}
        activePhaseId={activePhaseId}
        onPhaseChange={onPhaseChange}
        canEditFlow={canEditFlow}
        editFlowHref={editFlowHref}
        onEditFlowClick={onEditFlowClick}
        action={action}
        className={className}
      />
      {drawer}
    </>
  );
}

function EmptyFlowState({ className, message }: { className?: string; message?: string }) {
  const { t } = useTranslation('crd-subspace');
  return (
    <div
      className={cn('flex items-center justify-center py-6 border-2 border-dashed border-border rounded-lg', className)}
    >
      <p className="text-body text-muted-foreground">{message ?? t('flow.emptyState')}</p>
    </div>
  );
}

function FlowArrow() {
  return <ChevronsRight className="w-3.5 h-3.5 text-muted-foreground/40 mt-[3px] shrink-0" aria-hidden="true" />;
}

function DesktopFlowStrip({
  phases,
  activePhaseId,
  onPhaseChange,
  canEditFlow,
  editFlowHref,
  onEditFlowClick,
  action,
  className,
}: {
  phases: SubspaceFlowPhase[];
  activePhaseId: string | undefined;
  onPhaseChange: (id: string) => void;
  canEditFlow?: boolean;
  editFlowHref?: string;
  onEditFlowClick?: () => void;
  action?: ReactNode;
  className?: string;
}) {
  const { t } = useTranslation('crd-subspace');
  const activeTabRef = useRef<HTMLLIElement>(null);
  const dragScroll = useDragScroll<HTMLDivElement>();

  useEffect(() => {
    activeTabRef.current?.scrollIntoView({ behavior: 'smooth', block: 'nearest', inline: 'center' });
  }, [activePhaseId]);

  return (
    <div className={cn('flex items-center gap-4', className)}>
      {canEditFlow &&
        (editFlowHref ? (
          <Button
            variant="ghost"
            size="icon"
            className="shrink-0 h-8 w-8 rounded-md text-muted-foreground hover:text-foreground hover:bg-muted"
            aria-label={t('flow.editFlow')}
            asChild={true}
          >
            <a href={editFlowHref}>
              <Layout className="w-4 h-4" aria-hidden="true" />
            </a>
          </Button>
        ) : (
          <Button
            variant="ghost"
            size="icon"
            className="shrink-0 h-8 w-8 rounded-md text-muted-foreground hover:text-foreground hover:bg-muted"
            aria-label={t('flow.editFlow')}
            onClick={onEditFlowClick}
          >
            <Layout className="w-4 h-4" aria-hidden="true" />
          </Button>
        ))}

      {/* A single phase leaves nothing to navigate between: drop the strip, keep the actions. */}
      {phases.length > 1 && (
        <nav className="flex-1 min-w-0" aria-label={t('a11y.flowTabs')}>
          <div
            ref={dragScroll.ref}
            onPointerDown={dragScroll.onPointerDown}
            className={cn(
              'overflow-x-auto scrollbar-hide [-ms-overflow-style:none] [scrollbar-width:none] cursor-grab',
              !!action && TAB_LIST_FADE_CLASSES
            )}
          >
            {/* Trailing pad wider than the 1rem fade so the last phase can be
              scrolled fully clear of the gradient instead of fading under it. */}
            {/* biome-ignore lint/a11y/noRedundantRoles: Tailwind preflight removes list-style */}
            {/* biome-ignore lint/a11y/useSemanticElements: role="list" needed to restore semantics after Tailwind reset */}
            <ul role="list" className={cn('flex items-center gap-3', !!action && 'pr-8')}>
              {phases.map((phase, index) => {
                const isActive = phase.id === activePhaseId;
                return (
                  <li
                    key={phase.id}
                    ref={isActive ? activeTabRef : undefined}
                    className="inline-flex items-start shrink-0"
                  >
                    {index > 0 && (
                      <span className="mr-3" aria-hidden="true">
                        <FlowArrow />
                      </span>
                    )}
                    <button
                      type="button"
                      onClick={() => onPhaseChange(phase.id)}
                      aria-current={isActive ? 'page' : undefined}
                      aria-label={t('flow.phaseTab', { name: phase.label })}
                      className={cn(
                        'pb-2 transition-all duration-200 whitespace-nowrap border-b-2 select-none rounded-sm focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring focus-visible:ring-offset-2',
                        isActive
                          ? 'border-primary text-primary font-semibold'
                          : 'border-transparent text-muted-foreground hover:text-foreground hover:border-muted font-medium'
                      )}
                    >
                      {phase.label}
                    </button>
                  </li>
                );
              })}
            </ul>
          </div>
        </nav>
      )}

      {action && <div className="shrink-0 flex items-center ml-auto">{action}</div>}
    </div>
  );
}

function MobileFlowBar({
  phases,
  activePhaseId,
  onPhaseChange,
  mobileMenuOpen,
  onMobileMenuOpenChange,
}: {
  phases: SubspaceFlowPhase[];
  activePhaseId: string | undefined;
  onPhaseChange: (id: string) => void;
  mobileMenuOpen?: boolean;
  onMobileMenuOpenChange?: (open: boolean) => void;
}) {
  const { t } = useTranslation('crd-subspace');
  const activeTabRef = useRef<HTMLLIElement>(null);

  useEffect(() => {
    activeTabRef.current?.scrollIntoView({ behavior: 'smooth', block: 'nearest', inline: 'center' });
  }, [activePhaseId]);

  if (!hasMobileFlowBar(phases.length, !!onMobileMenuOpenChange)) {
    return null;
  }

  return (
    <>
      {createPortal(
        <nav
          className="fixed bottom-[var(--cookie-banner-height,0px)] left-0 right-0 z-40 bg-background border-t border-border"
          aria-label={t('a11y.bottomBar')}
        >
          <div className="flex items-center h-14">
            {onMobileMenuOpenChange && (
              <>
                <button
                  type="button"
                  onClick={() => onMobileMenuOpenChange(true)}
                  className="shrink-0 px-4 h-full flex items-center justify-center text-muted-foreground hover:text-foreground focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring focus-visible:ring-inset"
                  aria-label={t('a11y.openMenu')}
                  aria-haspopup="dialog"
                  aria-expanded={mobileMenuOpen ?? false}
                >
                  <Menu className="w-5 h-5" aria-hidden="true" />
                </button>
                <div className="w-px h-6 bg-border" aria-hidden="true" />
              </>
            )}
            {/* A single phase leaves nothing to navigate between; the menu button stays. */}
            {phases.length > 1 && (
              // biome-ignore lint/a11y/noRedundantRoles: Tailwind preflight removes list-style
              // biome-ignore lint/a11y/useSemanticElements: role="list" needed to restore semantics after Tailwind reset
              <ul role="list" className={cn(TAB_LIST_CLASSES, 'flex-1 min-w-0 px-3')}>
                {phases.map(phase => {
                  const isActive = phase.id === activePhaseId;
                  return (
                    <li
                      key={phase.id}
                      ref={isActive ? activeTabRef : undefined}
                      className="inline-flex items-center shrink-0"
                    >
                      <button
                        type="button"
                        onClick={() => onPhaseChange(phase.id)}
                        aria-current={isActive ? 'page' : undefined}
                        aria-label={t('flow.phaseTab', { name: phase.label })}
                        className={cn(
                          'whitespace-nowrap py-2 px-1 transition-colors rounded-sm focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring',
                          isActive ? 'text-primary font-semibold' : 'text-muted-foreground hover:text-foreground'
                        )}
                      >
                        {phase.label}
                      </button>
                    </li>
                  );
                })}
              </ul>
            )}
          </div>
        </nav>,
        document.body
      )}
    </>
  );
}
