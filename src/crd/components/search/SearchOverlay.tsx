import { Loader2, Search } from 'lucide-react';
import type { ComponentType, UIEvent } from 'react';
import { useEffect, useRef, useState } from 'react';
import { createPortal } from 'react-dom';
import { useTranslation } from 'react-i18next';
import { useScreenSize } from '@/crd/hooks/useMediaQuery';
import { claimEscape } from '@/crd/lib/claimEscape';
import { cn } from '@/crd/lib/utils';
import { Button } from '@/crd/primitives/button';
import {
  type SearchCategoryId,
  SearchCategorySidebar,
  type SearchFilterId,
  type SidebarCategory,
} from './SearchCategorySidebar';
import type { SearchFilterOption } from './SearchResultSection';
import { SearchResultSection } from './SearchResultSection';
import { type SearchScopeData, SearchTagInput } from './SearchTagInput';

export type SearchOverlayState = 'empty' | 'loading' | 'results' | 'no-results' | 'unavailable';

export type SearchOverlayCategory = {
  id: SearchCategoryId;
  label: string;
  icon: ComponentType<{ className?: string }>;
  count: number;
  filterOptions?: SearchFilterOption[];
  activeFilter: string;
  onFilterChange: (value: string) => void;
  hasMore: boolean;
  autoLoad: boolean;
  /** A page asked through Load more is on its way. */
  loadingMore?: boolean;
  onLoadMore: () => void;
  children: React.ReactNode;
};

export type SearchOverlayProps = {
  isOpen: boolean;
  onClose: () => void;
  state: SearchOverlayState;
  tags: string[];
  inputValue: string;
  onInputChange: (value: string) => void;
  onTagAdd: (term: string) => void;
  onTagRemove: (index: number) => void;
  maxTags: number;
  scope?: SearchScopeData;
  onScopeChange?: (scope: 'all' | string) => void;
  categories: SearchOverlayCategory[];
  /** All categories including those with 0 results, shown in the sidebar; their counts sum to the results found. */
  allSidebarCategories: SidebarCategory[];
  disclaimer: string;
  noResultsTerms: string;
  /** The search's refusal, shown in the 'unavailable' state (the server does not serve it, or refused it). */
  unavailableMessage?: string;
  onSearchAll?: () => void;
};

export function SearchOverlay({
  isOpen,
  onClose,
  state,
  tags,
  inputValue,
  onInputChange,
  onTagAdd,
  onTagRemove,
  maxTags,
  scope,
  onScopeChange,
  categories,
  allSidebarCategories,
  disclaimer,
  noResultsTerms,
  unavailableMessage,
  onSearchAll,
}: SearchOverlayProps) {
  const { t } = useTranslation('crd-search');
  const { isSmallScreen } = useScreenSize();
  const [visible, setVisible] = useState(false);
  const [selected, setSelected] = useState<SearchFilterId>('all');
  // The section in view while All is selected; null at the top of the pane.
  const [scrolledId, setScrolledId] = useState<SearchCategoryId | null>(null);
  const sectionRefs = useRef<Record<string, HTMLElement | null>>({});
  const resultsRef = useRef<HTMLDivElement>(null);
  const dialogRef = useRef<HTMLDivElement>(null);
  const previouslyFocusedRef = useRef<HTMLElement | null>(null);

  // Capture the element that had focus before the dialog opened, restore on close
  useEffect(() => {
    if (isOpen) {
      previouslyFocusedRef.current = document.activeElement as HTMLElement | null;
    } else if (previouslyFocusedRef.current) {
      previouslyFocusedRef.current.focus();
      previouslyFocusedRef.current = null;
    }
  }, [isOpen]);

  // Animate in on mount
  useEffect(() => {
    if (isOpen) {
      requestAnimationFrame(() => {
        requestAnimationFrame(() => {
          setVisible(true);
        });
      });
    } else {
      setVisible(false);
      setSelected('all');
      setScrolledId(null);
    }
  }, [isOpen]);

  // Escape key + focus trap
  useEffect(() => {
    if (!isOpen) return;

    const handleKeyDown = (e: KeyboardEvent) => {
      if (claimEscape(e)) {
        onClose();
        return;
      }

      if (e.key === 'Tab') {
        const dialog = dialogRef.current;
        if (!dialog) return;

        const focusable = dialog.querySelectorAll<HTMLElement>(
          'a[href], button:not([disabled]), input:not([disabled]), textarea:not([disabled]), select:not([disabled]), [tabindex]:not([tabindex="-1"])'
        );
        if (focusable.length === 0) return;

        const first = focusable[0];
        const last = focusable[focusable.length - 1];

        if (e.shiftKey && document.activeElement === first) {
          e.preventDefault();
          last.focus();
        } else if (!e.shiftKey && document.activeElement === last) {
          e.preventDefault();
          first.focus();
        }
      }
    };

    document.addEventListener('keydown', handleKeyDown);
    return () => document.removeEventListener('keydown', handleKeyDown);
  }, [isOpen, onClose]);

  // Results are shown afresh in a new pane at its top, so the border goes back to All.
  if (state !== 'results' && scrolledId !== null) setScrolledId(null);

  if (!isOpen) return null;

  const resultCount = allSidebarCategories.reduce((sum, c) => sum + c.count, 0);
  const statusMessage =
    state === 'loading'
      ? t('search.loading')
      : state === 'no-results'
        ? t('search.a11y.noResultsFound')
        : state === 'results'
          ? t('search.a11y.resultsFound', { count: resultCount })
          : state === 'unavailable'
            ? (unavailableMessage ?? '')
            : '';

  const shownCategories = selected === 'all' ? categories : categories.filter(category => category.id === selected);
  const visibleId: SearchFilterId = selected === 'all' ? (scrolledId ?? 'all') : selected;

  // The section in view is the last one whose top is within 120px of the pane's top, or the last one at the bottom.
  const handleScroll = (event: UIEvent<HTMLElement>) => {
    if (selected !== 'all') return;
    const pane = event.currentTarget;
    if (pane.scrollTop === 0) {
      setScrolledId(null);
      return;
    }
    const atBottom = pane.scrollTop + pane.clientHeight >= pane.scrollHeight - 1;
    const line = pane.getBoundingClientRect().top + 120;
    let currentId: SearchCategoryId | null = null;
    for (const category of shownCategories) {
      const section = sectionRefs.current[category.id];
      if (section && (atBottom || section.getBoundingClientRect().top <= line)) {
        currentId = category.id;
      }
    }
    setScrolledId(currentId);
  };

  const handleSelect = (id: SearchFilterId) => {
    setSelected(id);
    setScrolledId(null);
    if (resultsRef.current) {
      resultsRef.current.scrollTop = 0;
    }
  };

  const content = (
    <>
      {/* Backdrop */}
      <div
        className={cn(
          'keep-dark fixed inset-0 z-[100] bg-primary/50 backdrop-blur-sm transition-opacity duration-200',
          visible ? 'opacity-100' : 'opacity-0'
        )}
        onClick={onClose}
        aria-hidden="true"
      />

      {/* Overlay container */}
      <div className="fixed inset-0 z-[101] grid grid-cols-12 gap-6 px-6 md:px-8 py-[5vh] max-md:p-0 pointer-events-none">
        {/* Content panel */}
        <div
          ref={dialogRef}
          role="dialog"
          aria-modal="true"
          aria-label={t('search.a11y.platformSearch')}
          className={cn(
            'col-span-12 lg:col-start-2 lg:col-span-10 max-md:col-span-12',
            'flex flex-col overflow-hidden pointer-events-auto',
            'bg-popover shadow-lg',
            // Full screen on a small screen, like the chat panel: no card edges around the page.
            isSmallScreen ? 'rounded-none' : 'border border-border rounded-xl',
            'transition-all duration-200 ease-out',
            visible ? 'opacity-100 scale-100 translate-y-0' : 'opacity-0 scale-[0.97] translate-y-2.5'
          )}
        >
          {/* Top bar */}
          <SearchTagInput
            tags={tags}
            inputValue={inputValue}
            onInputChange={onInputChange}
            onTagAdd={onTagAdd}
            onTagRemove={onTagRemove}
            maxTags={maxTags}
            minLength={2}
            scope={scope}
            onScopeChange={onScopeChange}
            onClose={onClose}
          />

          <div
            aria-live="polite"
            aria-atomic="true"
            className={state === 'results' ? 'px-5 md:px-6 pt-3 text-label text-muted-foreground' : 'sr-only'}
          >
            {statusMessage}
          </div>

          {/* Body */}
          <div className="flex-1 min-h-0 overflow-hidden">
            {state === 'empty' && (
              <div className="flex items-center justify-center p-8">
                <div className="text-center">
                  <div className="inline-flex items-center justify-center rounded-full bg-secondary size-12 mb-3">
                    <Search aria-hidden="true" className="size-[22px] text-muted-foreground" />
                  </div>
                  <p className="text-subsection-title mb-1.5 text-foreground">{t('search.emptyTitle')}</p>
                  <p className="text-body text-muted-foreground">{t('search.emptyDescription')}</p>
                </div>
              </div>
            )}

            {state === 'loading' && (
              <output aria-label={t('search.loading')} className="flex flex-col items-center justify-center p-8 gap-3">
                <Loader2 aria-hidden="true" className="size-7 text-primary animate-spin" />
                <p className="text-body text-muted-foreground">{t('search.loading')}</p>
              </output>
            )}

            {state === 'unavailable' && (
              <div className="flex items-center justify-center p-8">
                <p role="alert" className="text-body text-muted-foreground text-center">
                  {unavailableMessage}
                </p>
              </div>
            )}

            {state === 'no-results' && (
              <div className="flex items-center justify-center p-8">
                <div className="text-center">
                  <div className="inline-flex items-center justify-center rounded-full bg-secondary size-12 mb-3">
                    <Search aria-hidden="true" className="size-[22px] text-muted-foreground" />
                  </div>
                  <p className="text-subsection-title mb-1.5 text-foreground">
                    {t('search.noResultsTitle', { terms: noResultsTerms })}
                  </p>
                  <p className="text-body text-muted-foreground mb-4">{t('search.noResultsSuggestion')}</p>
                  {onSearchAll && (
                    <Button variant="outline" size="sm" onClick={onSearchAll}>
                      {t('search.searchAllSpaces')}
                    </Button>
                  )}
                </div>
              </div>
            )}

            {state === 'results' && (
              <div className="grid grid-cols-10 gap-0 min-h-0 overflow-hidden h-full">
                {/* Sidebar on a wide screen, category tabs on a small one */}
                <div className="col-span-10 md:col-span-2">
                  <SearchCategorySidebar
                    categories={allSidebarCategories}
                    allCount={resultCount}
                    selectedId={selected}
                    visibleId={visibleId}
                    onSelect={handleSelect}
                  />
                </div>

                {/* Results pane */}
                <section
                  ref={resultsRef}
                  className="col-span-10 md:col-span-8 overflow-y-auto"
                  onScroll={handleScroll}
                  aria-label={t('search.a11y.searchResults')}
                >
                  {/* Disclaimer banner */}
                  <div className="px-5 md:px-6 pt-4">
                    <p className="rounded-lg px-3 py-2 text-body text-muted-foreground bg-secondary">{disclaimer}</p>
                  </div>

                  {/* Category sections */}
                  {shownCategories.map(category => (
                    <SearchResultSection
                      key={category.id}
                      ref={el => {
                        sectionRefs.current[category.id] = el;
                      }}
                      id={`search-section-${category.id}`}
                      icon={category.icon}
                      label={category.label}
                      count={category.count}
                      filterOptions={category.filterOptions}
                      activeFilter={category.activeFilter}
                      onFilterChange={category.onFilterChange}
                      hasMore={category.hasMore}
                      autoLoad={category.autoLoad}
                      loadingMore={category.loadingMore}
                      onLoadMore={category.onLoadMore}
                    >
                      {category.children}
                    </SearchResultSection>
                  ))}
                  {shownCategories.length === 0 && (
                    <p className="px-5 md:px-6 py-5 text-body text-muted-foreground">
                      {t('search.a11y.noResultsFound')}
                    </p>
                  )}
                </section>
              </div>
            )}
          </div>
        </div>
      </div>
    </>
  );

  return createPortal(content, document.body);
}
