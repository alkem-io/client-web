import { ChevronDown, ChevronRight } from 'lucide-react';
import { useState } from 'react';
import { useTranslation } from 'react-i18next';
import { cn } from '@/crd/lib/utils';
import { Collapsible, CollapsibleContent, CollapsibleTrigger } from '@/crd/primitives/collapsible';
import type { CompactSpaceCardData } from './CompactSpaceCard';
import { CompactSpaceCard, CompactSpaceCardSkeleton } from './CompactSpaceCard';
import { HomeSpacePlaceholder } from './HomeSpacePlaceholder';

type CollapsibleSpaceSectionProps = {
  title: string;
  items: CompactSpaceCardData[];
  /** Maximum cards shown, counting the empty-pin slot when present. Default 4. */
  maxVisible?: number;
  defaultExpanded?: boolean;
  loading?: boolean;
  /** When set, an empty home-space pin slot is rendered first (Section 1 with no home Space). */
  emptyPinSlot?: { settingsHref: string };
  /** When provided and the total item count exceeds `maxVisible`, a "show more" trigger is shown. */
  showMore?: { onShowMore: () => void };
  /** Invoked when the home-space pin badge on a card is activated. */
  onPinClick?: () => void;
  /** Opens a space inside the app; see `CompactSpaceCard`. */
  onSpaceClick?: (href: string) => void;
  className?: string;
};

// Below md: one horizontal scroll strip, the next card peeking in. md and up: the grid.
const SPACE_STRIP_CLASS =
  '-m-1 flex gap-3 [scrollbar-width:none] [&::-webkit-scrollbar]:hidden overflow-x-auto p-1 *:w-48 *:shrink-0 md:m-0 md:grid md:grid-cols-2 md:gap-4 md:overflow-visible md:p-0 md:*:w-auto lg:grid-cols-4';

export function CollapsibleSpaceSection({
  title,
  items,
  maxVisible = 4,
  defaultExpanded = true,
  loading,
  emptyPinSlot,
  showMore,
  onPinClick,
  onSpaceClick,
  className,
}: CollapsibleSpaceSectionProps) {
  const { t } = useTranslation('crd-dashboard');
  const [open, setOpen] = useState(defaultExpanded);

  // The empty-pin placeholder occupies one of the row's slots, so the space cards
  // fill the remainder — mirrors the RecentSpaces row behaviour.
  const slotsForCards = Math.max(0, maxVisible - (emptyPinSlot ? 1 : 0));
  const visibleItems = items.slice(0, slotsForCards);
  const showMoreVisible = !!showMore && items.length > slotsForCards;

  return (
    <section className={cn('space-y-4', className)}>
      <Collapsible open={open} onOpenChange={setOpen}>
        <CollapsibleTrigger className="group flex w-full items-center justify-between gap-2 rounded-sm focus-visible:ring-2 focus-visible:ring-ring focus-visible:outline-none">
          <h2 className="text-subsection-title">{title}</h2>
          <ChevronDown
            className="size-5 text-muted-foreground transition-transform duration-200 group-data-[state=open]:rotate-180"
            aria-hidden="true"
          />
        </CollapsibleTrigger>

        <CollapsibleContent className="pt-4">
          {/* biome-ignore lint/a11y/noRedundantRoles: Tailwind preflight removes list-style */}
          {/* biome-ignore lint/a11y/useSemanticElements: role="list" restores list semantics after the Tailwind reset */}
          <ul role="list" className={SPACE_STRIP_CLASS}>
            {loading ? (
              // biome-ignore lint/suspicious/noArrayIndexKey: skeleton placeholders
              Array.from({ length: maxVisible }).map((_, i) => (
                <li key={i}>
                  <CompactSpaceCardSkeleton />
                </li>
              ))
            ) : (
              <>
                {emptyPinSlot && (
                  <li>
                    <HomeSpacePlaceholder settingsHref={emptyPinSlot.settingsHref} />
                  </li>
                )}
                {visibleItems.map(item => (
                  <li key={item.id}>
                    <CompactSpaceCard
                      {...item}
                      onPinClick={item.isHomeSpace ? onPinClick : undefined}
                      onClick={onSpaceClick}
                    />
                  </li>
                ))}
              </>
            )}
          </ul>

          {showMoreVisible && (
            <div className="mt-4 flex justify-center">
              <button
                type="button"
                onClick={showMore.onShowMore}
                className="inline-flex items-center gap-1.5 rounded-md border border-border px-4 py-2 text-control transition-colors hover:bg-accent focus-visible:ring-2 focus-visible:ring-ring focus-visible:outline-none"
              >
                {t('nonActivity.showMore', { count: items.length })}
                <ChevronRight className="size-4" aria-hidden="true" />
              </button>
            </div>
          )}
        </CollapsibleContent>
      </Collapsible>
    </section>
  );
}
