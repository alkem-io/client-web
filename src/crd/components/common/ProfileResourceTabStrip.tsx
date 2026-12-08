import { useEffect, useRef } from 'react';
import { scrollIntoViewHorizontally } from '@/crd/lib/scrollIntoViewHorizontally';
import { cn } from '@/crd/lib/utils';

/**
 * Shared resource-tab union for the profile pages (User + Organization).
 * Both use the same tabs, in this order: Leading (only when the profile leads
 * something), Member of (always), Other Resources (only when there are any).
 */
export type ResourceTabKey = 'leading' | 'memberOf' | 'otherResources';

export type ProfileResourceTab = {
  key: ResourceTabKey;
  label: string;
};

export type ProfileResourceTabStripProps = {
  tabs: ProfileResourceTab[];
  activeTab: ResourceTabKey;
  onSelectTab: (next: ResourceTabKey) => void;
  ariaLabel: string;
  className?: string;
};

/**
 * Sticky horizontal tab strip used at the top of the right column on the
 * User and Organization profile pages. Keyboard-navigable per FR-111
 * (Tab into the strip, Left/Right arrows between tabs, Enter to activate).
 * On viewports below `md` the strip is horizontally scrollable; the active
 * tab auto-scrolls into view on mount and on every tab change.
 */
export function ProfileResourceTabStrip({
  tabs,
  activeTab,
  onSelectTab,
  ariaLabel,
  className,
}: ProfileResourceTabStripProps) {
  const scrollRef = useRef<HTMLDivElement | null>(null);
  const buttonRefs = useRef<Record<string, HTMLButtonElement | null>>({});

  useEffect(() => {
    const active = buttonRefs.current[activeTab];
    if (active && scrollRef.current) {
      scrollIntoViewHorizontally(active);
    }
  }, [activeTab]);

  const handleKeyDown = (event: React.KeyboardEvent<HTMLDivElement>) => {
    const idx = tabs.findIndex(tab => tab.key === activeTab);
    if (idx === -1) return;
    if (event.key === 'ArrowRight' || event.key === 'ArrowLeft') {
      event.preventDefault();
      const next = event.key === 'ArrowRight' ? (idx + 1) % tabs.length : (idx - 1 + tabs.length) % tabs.length;
      onSelectTab(tabs[next].key);
      buttonRefs.current[tabs[next].key]?.focus();
    }
  };

  return (
    <div
      className={cn(
        'sticky top-16 z-10 bg-background/95 backdrop-blur supports-[backdrop-filter]:bg-background/60 pt-4 pb-2 mb-8 -mx-4 px-4 md:mx-0 md:px-0 border-b border-border/40',
        className
      )}
    >
      <div
        ref={scrollRef}
        role="tablist"
        aria-label={ariaLabel}
        onKeyDown={handleKeyDown}
        className="flex items-center gap-6 overflow-x-auto no-scrollbar"
      >
        {tabs.map(tab => {
          const isActive = tab.key === activeTab;
          return (
            <button
              key={tab.key}
              type="button"
              role="tab"
              aria-selected={isActive}
              tabIndex={isActive ? 0 : -1}
              ref={el => {
                buttonRefs.current[tab.key] = el;
              }}
              onClick={() => onSelectTab(tab.key)}
              className={cn(
                'text-body-emphasis border-b-2 pb-2 whitespace-nowrap transition-colors outline-none focus-visible:ring-2 focus-visible:ring-ring',
                isActive
                  ? 'border-primary text-foreground'
                  : 'border-transparent text-muted-foreground hover:text-foreground'
              )}
            >
              {tab.label}
            </button>
          );
        })}
      </div>
    </div>
  );
}
