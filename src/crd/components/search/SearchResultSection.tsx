import { Filter } from 'lucide-react';
import { type ComponentType, type ReactNode, type Ref, useEffect, useRef } from 'react';
import { useTranslation } from 'react-i18next';
import { EndSentinel } from '@/crd/components/common/EndSentinel';
import { cn } from '@/crd/lib/utils';
import { Button } from '@/crd/primitives/button';
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuTrigger,
} from '@/crd/primitives/dropdown-menu';

export type SearchFilterOption = { value: string; label: string };

export type SearchResultSectionProps = {
  ref?: Ref<HTMLElement>;
  id: string;
  icon: ComponentType<{ className?: string }>;
  label: string;
  count: number;
  filterOptions?: SearchFilterOption[];
  activeFilter?: string;
  onFilterChange?: (value: string) => void;
  hasMore: boolean;
  /** Load the next page when the section's end is in view; otherwise a Load more button loads it on click. */
  autoLoad: boolean;
  /** A page asked through Load more is on its way: the button is busy. */
  loadingMore?: boolean;
  onLoadMore: () => void;
  children: ReactNode;
};

export const SearchResultSection = ({
  ref,
  id,
  icon: Icon,
  label,
  count,
  filterOptions,
  activeFilter,
  onFilterChange,
  hasMore,
  autoLoad,
  loadingMore = false,
  onLoadMore,
  children,
}: SearchResultSectionProps) => {
  const { t } = useTranslation('crd-search');
  const activeFilterLabel = filterOptions?.find(f => f.value === activeFilter)?.label;
  const isFilterActive = activeFilter && activeFilter !== 'all';

  // The Load more button is disabled while its page loads, and leaves the page when that was the last page. Either
  // can drop focus to the document body, outside the search dialog. Once the page is in, focus goes back to the
  // button, or to the last result when the button is gone, unless the person moved it elsewhere meanwhile. Only a
  // button that had focus when it was pressed gets it back: a tap, or a mouse click in some browsers, gives it none.
  const showLoadMore = hasMore && !autoLoad;
  const listRef = useRef<HTMLUListElement>(null);
  const loadMoreRef = useRef<HTMLButtonElement>(null);
  const loadMoreHadFocus = useRef(false);
  const wasLoadingMore = useRef(false);
  useEffect(() => {
    const pageArrived = wasLoadingMore.current && !loadingMore;
    wasLoadingMore.current = loadingMore;
    if (loadingMore || !loadMoreHadFocus.current || (showLoadMore && !pageArrived)) return;
    loadMoreHadFocus.current = false;
    if (document.activeElement && document.activeElement !== document.body) return;
    if (showLoadMore) {
      loadMoreRef.current?.focus();
      return;
    }
    const results = listRef.current?.querySelectorAll<HTMLElement>('a[href], button:not([disabled])');
    results?.[results.length - 1]?.focus();
  }, [showLoadMore, loadingMore]);

  return (
    <section ref={ref} id={id} aria-label={t('search.a11y.categoryResults', { category: label })}>
      <div className="px-5 md:px-6 py-5 border-b border-border">
        {/* Header */}
        <div className="flex items-center justify-between mb-4 gap-3">
          <div className="flex items-center gap-2">
            <Icon aria-hidden="true" className="size-4 text-muted-foreground" />
            <h3 className="text-subsection-title text-foreground">{label}</h3>
            <span className="rounded-full px-2 py-px text-caption font-semibold bg-muted text-muted-foreground">
              {count}
            </span>
          </div>

          {filterOptions && filterOptions.length > 0 && onFilterChange && (
            <DropdownMenu>
              <DropdownMenuTrigger asChild={true}>
                <button
                  type="button"
                  aria-label={t('search.a11y.filterBy', { category: label })}
                  className={cn(
                    'flex items-center gap-1.5 px-2.5 py-1 rounded-md text-control border border-border',
                    'outline-none focus-visible:ring-2 focus-visible:ring-ring focus-visible:ring-offset-2',
                    isFilterActive ? 'text-primary bg-primary/10' : 'text-muted-foreground'
                  )}
                >
                  <Filter aria-hidden="true" className="size-[13px]" />
                  {activeFilterLabel}
                </button>
              </DropdownMenuTrigger>
              <DropdownMenuContent align="end" className="z-[102] w-40">
                {filterOptions.map(option => (
                  <DropdownMenuItem
                    key={option.value}
                    onSelect={() => onFilterChange(option.value)}
                    className={cn(option.value === activeFilter && 'bg-accent font-medium')}
                  >
                    {option.label}
                  </DropdownMenuItem>
                ))}
              </DropdownMenuContent>
            </DropdownMenu>
          )}
        </div>

        {/* Result grid */}
        <ul ref={listRef} className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4 list-none p-0 m-0">
          {children}
        </ul>

        <EndSentinel onVisible={hasMore && autoLoad ? onLoadMore : undefined} />
        {showLoadMore && (
          <div className="mt-4 flex justify-center">
            <Button
              ref={loadMoreRef}
              variant="outline"
              size="sm"
              aria-busy={loadingMore}
              disabled={loadingMore}
              onClick={event => {
                loadMoreHadFocus.current = document.activeElement === event.currentTarget;
                onLoadMore();
              }}
            >
              {t('search.loadMore')}
            </Button>
          </div>
        )}
      </div>
    </section>
  );
};
