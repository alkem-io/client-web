import { FolderOpen, Search, SlidersHorizontal, X } from 'lucide-react';
import { useEffect, useRef, useState } from 'react';
import { useTranslation } from 'react-i18next';
import { ContentUnavailable } from '@/crd/components/common/ContentUnavailable';
import { EndSentinel } from '@/crd/components/common/EndSentinel';
import { ProgressiveGrid } from '@/crd/components/common/ProgressiveGrid';
import type { SpaceCardData, SpaceCardParent } from '@/crd/components/space/SpaceCard';
import { SpaceCard, SpaceCardSkeleton } from '@/crd/components/space/SpaceCard';
import { TagsInput } from '@/crd/forms/tags-input';
import { contentColumnClass } from '@/crd/lib/contentColumn';
import { cn } from '@/crd/lib/utils';
import { Badge } from '@/crd/primitives/badge';
import { Button } from '@/crd/primitives/button';
import {
  DropdownMenu,
  DropdownMenuCheckboxItem,
  DropdownMenuContent,
  DropdownMenuLabel,
  DropdownMenuSeparator,
  DropdownMenuTrigger,
} from '@/crd/primitives/dropdown-menu';

export type SpacesFilterValue = 'all' | 'member';

export type SpaceTypeFilter = 'all' | 'spaces' | 'subspaces';
export type SpacePrivacyFilter = 'all' | 'public' | 'private';

export type SpaceExplorerProps = {
  spaces: SpaceCardData[];
  loading: boolean;
  hasMore?: boolean;
  searchTerms?: string[];
  membershipFilter?: SpacesFilterValue;
  authenticated?: boolean;
  loadingSearchResults?: boolean;
  /** How many results the search has in total; undefined while not searching or when the server did not count. */
  searchTotal?: number;
  /** The Type the search filtered by on the server, so searchTotal counts only that Type; absent: every Type. */
  searchTotalType?: SpaceTypeFilter;
  /** The Type the explorer shows, reported whenever it changes, so a search can ask the server for that Type. */
  onTypeFilterChange?: (typeFilter: SpaceTypeFilter) => void;
  unavailable?: boolean;
  onSearchTermsChange?: (terms: string[]) => void;
  onMembershipFilterChange?: (filter: SpacesFilterValue) => void;
  onLoadMore: () => Promise<void>;
  /** Opens a space inside the app. Without it a card is a plain link and the browser loads the page anew. */
  onSpaceClick?: (space: SpaceCardData) => void;
  onParentClick?: (parent: SpaceCardParent) => void;
  /** Reports how many cards the grid fits per row, whenever that changes, so the consumer sizes batches in whole rows. */
  onColumnsChange?: (columns: number) => void;
  /** Override the card grid column classes. Default: auto-fill responsive grid. */
  gridClassName?: string;
  className?: string;
  /** Config feature lazy-loading (S30-LAZY-LOAD-FLAG): rows mount at the fold and images load in view. */
  lazyLoading?: boolean;
};

const SKELETON_COUNT = 6;
const DEFAULT_SEARCH_TERMS: string[] = [];

const filterLabelClassName = 'text-badge uppercase tracking-[0.08em] text-muted-foreground';

export function SpaceExplorer({
  spaces,
  loading,
  hasMore,
  searchTerms = DEFAULT_SEARCH_TERMS,
  membershipFilter = 'all',
  authenticated,
  loadingSearchResults,
  searchTotal,
  searchTotalType = 'all',
  onTypeFilterChange,
  unavailable,
  onSearchTermsChange,
  onMembershipFilterChange,
  onLoadMore,
  onSpaceClick,
  onParentClick,
  onColumnsChange,
  gridClassName,
  className,
  lazyLoading,
}: SpaceExplorerProps) {
  const { t } = useTranslation(['crd-exploreSpaces', 'crd-common']);
  const [loadingMore, setLoadingMore] = useState(false);
  // The skeleton grid and the card grid share the column template; measure whichever is on screen.
  const [gridElement, setGridElement] = useState<HTMLElement | null>(null);
  useEffect(() => {
    if (!gridElement || !onColumnsChange || typeof ResizeObserver === 'undefined') {
      return;
    }
    let reported = 0;
    const observer = new ResizeObserver(() => {
      const columns = getComputedStyle(gridElement).gridTemplateColumns.split(' ').filter(Boolean).length;
      if (columns > 0 && columns !== reported) {
        reported = columns;
        onColumnsChange(columns);
      }
    });
    observer.observe(gridElement);
    return () => observer.disconnect();
  }, [gridElement, onColumnsChange]);
  const [continuationError, setContinuationError] = useState<Error>();
  const inFlight = useRef(false);

  const loadNextPage = () => {
    if (inFlight.current) return;
    inFlight.current = true;
    setLoadingMore(true);
    void onLoadMore()
      .catch(cause => setContinuationError(cause instanceof Error ? cause : new Error('Explorer continuation failed')))
      .finally(() => {
        inFlight.current = false;
        setLoadingMore(false);
      });
  };

  const gridCols = gridClassName ?? 'grid-cols-[repeat(auto-fill,minmax(280px,1fr))]';
  const cardsListClassName = cn('grid gap-6 list-none p-0 m-0', gridCols);

  // Client-side filters. undefined = the user hasn't picked a Type: "Spaces only" while browsing, "All" while
  // searching (#10405).
  const [chosenTypeFilter, setTypeFilter] = useState<SpaceTypeFilter>();
  const typeFilter = chosenTypeFilter ?? (searchTerms.length > 0 ? 'all' : 'spaces');
  const [privacyFilter, setPrivacyFilter] = useState<SpacePrivacyFilter>('all');
  useEffect(() => {
    onTypeFilterChange?.(typeFilter);
  }, [typeFilter, onTypeFilterChange]);

  // Client-side filtering
  const displayedSpaces = (() => {
    let result = spaces;

    if (privacyFilter === 'public') result = result.filter(s => s.isPublicAudience === true);
    if (privacyFilter === 'private') result = result.filter(s => s.isPrivate === true);

    if (typeFilter === 'spaces') result = result.filter(s => (s.depth === undefined ? !s.parent : s.depth === 0));
    if (typeFilter === 'subspaces') result = result.filter(s => (s.depth === undefined ? !!s.parent : s.depth > 0));

    return result;
  })();

  const activeFilterCount =
    (membershipFilter !== 'all' ? 1 : 0) + (privacyFilter !== 'all' ? 1 : 0) + (typeFilter !== 'all' ? 1 : 0);

  const clearFilters = () => {
    setPrivacyFilter('all');
    setTypeFilter('all');
    onMembershipFilterChange?.('all');
  };

  // Privacy filters the loaded cards here, so the total holds only without it; Type is the search's own (#10547).
  const shownTotal = privacyFilter === 'all' && searchTotalType === typeFilter ? searchTotal : undefined;
  const showEmpty = displayedSpaces.length === 0 && !hasMore && !loading && !loadingSearchResults && !unavailable;
  const showSkeletons = loading && spaces.length === 0;

  if (continuationError) throw continuationError;

  return (
    <div className={cn('w-full px-6 md:px-8 py-8', className)}>
      <div className="grid grid-cols-12 gap-6">
        <div className={cn('col-span-12', contentColumnClass())}>
          {/* Page header */}
          <div className="mb-8">
            <h1 className="text-page-title text-foreground">{t('spaces.title')}</h1>
            <p className="mt-1 text-body text-muted-foreground">{t('spaces.subtitle')}</p>
          </div>

          {/* Search + Sort + Filters */}
          <div className="flex flex-col sm:flex-row gap-3 mb-6">
            {/* Tag-based search input */}
            <fieldset disabled={!onSearchTermsChange} className="min-w-0 flex-1 disabled:opacity-50">
              <TagsInput
                value={searchTerms}
                onChange={terms => {
                  // The Type that follows from the new terms goes with them, so the search is sent once, for it.
                  onTypeFilterChange?.(chosenTypeFilter ?? (terms.length > 0 ? 'all' : 'spaces'));
                  onSearchTermsChange?.(terms);
                }}
                placeholder={t('spaces.searchPlaceholder')}
                className="flex-1"
                icon={<Search className="shrink-0 size-4 text-muted-foreground" />}
              />
            </fieldset>

            {/* Filters dropdown */}
            <DropdownMenu>
              <DropdownMenuTrigger asChild={true}>
                <Button
                  variant="outline"
                  disabled={!onMembershipFilterChange}
                  className={cn(
                    'gap-2 h-10 rounded-lg',
                    activeFilterCount > 0 ? 'text-primary border-primary' : 'text-foreground border-border'
                  )}
                >
                  <SlidersHorizontal className="size-3.5" />
                  {t('spaces.filters')}
                  {activeFilterCount > 0 && (
                    <Badge className="text-badge px-[5px] h-[18px] bg-primary text-primary-foreground rounded-full ml-0.5">
                      {activeFilterCount}
                    </Badge>
                  )}
                </Button>
              </DropdownMenuTrigger>
              <DropdownMenuContent align="end" className="min-w-[200px]">
                {/* Membership section (server-side). Guests could only pick "All", so they don't get it. */}
                {authenticated && (
                  <>
                    <DropdownMenuLabel className={filterLabelClassName}>
                      {t('spaces.filterMembership')}
                    </DropdownMenuLabel>
                    <DropdownMenuCheckboxItem
                      checked={membershipFilter === 'all'}
                      onCheckedChange={() => onMembershipFilterChange?.('all')}
                    >
                      {t('spaces.filterAll')}
                    </DropdownMenuCheckboxItem>
                    <DropdownMenuCheckboxItem
                      checked={membershipFilter === 'member'}
                      onCheckedChange={() => onMembershipFilterChange?.('member')}
                    >
                      {t('spaces.filterMember')}
                    </DropdownMenuCheckboxItem>

                    <DropdownMenuSeparator />
                  </>
                )}

                {/* Privacy section (client-side) */}
                <DropdownMenuLabel className={filterLabelClassName}>{t('spaces.filterPrivacy')}</DropdownMenuLabel>
                <DropdownMenuCheckboxItem
                  checked={privacyFilter === 'all'}
                  onCheckedChange={() => setPrivacyFilter('all')}
                >
                  {t('spaces.filterAll')}
                </DropdownMenuCheckboxItem>
                <DropdownMenuCheckboxItem
                  checked={privacyFilter === 'public'}
                  onCheckedChange={() => setPrivacyFilter('public')}
                >
                  {t('spaces.filterPublicOnly')}
                </DropdownMenuCheckboxItem>
                <DropdownMenuCheckboxItem
                  checked={privacyFilter === 'private'}
                  onCheckedChange={() => setPrivacyFilter('private')}
                >
                  {t('spaces.filterPrivateOnly')}
                </DropdownMenuCheckboxItem>

                <DropdownMenuSeparator />

                {/* Type section (client-side) */}
                <DropdownMenuLabel className={filterLabelClassName}>{t('spaces.filterType')}</DropdownMenuLabel>
                <DropdownMenuCheckboxItem checked={typeFilter === 'all'} onCheckedChange={() => setTypeFilter('all')}>
                  {t('spaces.filterAllTypes')}
                </DropdownMenuCheckboxItem>
                <DropdownMenuCheckboxItem
                  checked={typeFilter === 'spaces'}
                  onCheckedChange={() => setTypeFilter('spaces')}
                >
                  {t('spaces.filterSpacesOnly')}
                </DropdownMenuCheckboxItem>
                <DropdownMenuCheckboxItem
                  checked={typeFilter === 'subspaces'}
                  onCheckedChange={() => setTypeFilter('subspaces')}
                >
                  {t('spaces.filterSubspacesOnly')}
                </DropdownMenuCheckboxItem>

                {activeFilterCount > 0 && (
                  <>
                    <DropdownMenuSeparator />
                    <div className="px-2 py-1">
                      <Button
                        variant="ghost"
                        size="sm"
                        onClick={clearFilters}
                        className="w-full justify-start gap-2 text-destructive h-8"
                      >
                        <X className="size-3" />
                        {t('spaces.clearFilters')}
                      </Button>
                    </div>
                  </>
                )}
              </DropdownMenuContent>
            </DropdownMenu>
          </div>

          {/* Active filter chips */}
          {activeFilterCount > 0 && (
            <div className="flex flex-wrap items-center gap-2 mb-4">
              {membershipFilter !== 'all' && (
                <button
                  type="button"
                  onClick={() => onMembershipFilterChange?.('all')}
                  className="inline-flex items-center gap-1 cursor-pointer rounded-full bg-secondary text-secondary-foreground hover:bg-secondary/80 text-caption px-2.5 py-1 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring focus-visible:ring-offset-2"
                >
                  {t('spaces.filterMember')}
                  <X aria-hidden="true" className="size-2.5" />
                  <span className="sr-only">, {t('spaces.removeFilter')}</span>
                </button>
              )}
              {privacyFilter !== 'all' && (
                <button
                  type="button"
                  onClick={() => setPrivacyFilter('all')}
                  className="inline-flex items-center gap-1 cursor-pointer rounded-full bg-secondary text-secondary-foreground hover:bg-secondary/80 text-caption px-2.5 py-1 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring focus-visible:ring-offset-2"
                >
                  {privacyFilter === 'public' ? t('spaces.filterPublicOnly') : t('spaces.filterPrivateOnly')}
                  <X aria-hidden="true" className="size-2.5" />
                  <span className="sr-only">, {t('spaces.removeFilter')}</span>
                </button>
              )}
              {typeFilter !== 'all' && (
                <button
                  type="button"
                  onClick={() => setTypeFilter('all')}
                  className="inline-flex items-center gap-1 cursor-pointer rounded-full bg-secondary text-secondary-foreground hover:bg-secondary/80 text-caption px-2.5 py-1 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring focus-visible:ring-offset-2"
                >
                  {typeFilter === 'spaces' ? t('spaces.filterSpacesOnly') : t('spaces.filterSubspacesOnly')}
                  <X aria-hidden="true" className="size-2.5" />
                  <span className="sr-only">, {t('spaces.removeFilter')}</span>
                </button>
              )}
            </div>
          )}

          {/* A search names its terms, with the server's total while Type and Privacy (filtered here) show all of it
              (#10547); the loaded spaces are only a page of the results, so their number is never shown. */}
          {searchTerms.length > 0 && !showSkeletons && (displayedSpaces.length > 0 || shownTotal === 0) && (
            <p className="mb-4 text-body text-muted-foreground">
              {shownTotal === undefined
                ? t('spaces.matchingTerms', { terms: searchTerms.join(', ') })
                : t('spaces.matchingTermsCount', { count: shownTotal, terms: searchTerms.join(', ') })}
            </p>
          )}

          {/* Loading search indicator */}
          {loadingSearchResults && (
            <output className="flex items-center justify-center py-8" aria-label={t('spaces.loading')}>
              <div className="animate-spin rounded-full size-6 border-2 border-border border-t-transparent" />
            </output>
          )}

          {/* Cards grid */}
          {showSkeletons ? (
            <output ref={setGridElement} className={cn('grid gap-6', gridCols)} aria-label={t('spaces.loading')}>
              {Array.from({ length: SKELETON_COUNT }).map((_, i) => (
                // biome-ignore lint/suspicious/noArrayIndexKey: skeleton placeholders have no stable key
                <SpaceCardSkeleton key={i} />
              ))}
            </output>
          ) : !lazyLoading ? (
            <>
              {displayedSpaces.length > 0 && (
                <ul
                  ref={setGridElement}
                  // biome-ignore lint/a11y/noRedundantRoles: CSS resets list styles
                  role="list"
                  className={cardsListClassName}
                  aria-label={t('spaces.spacesLabel')}
                >
                  {displayedSpaces.map(space => (
                    <li key={space.id}>
                      <SpaceCard space={space} onClick={onSpaceClick} onParentClick={onParentClick} />
                    </li>
                  ))}
                </ul>
              )}
              <EndSentinel onVisible={hasMore && !loading && !loadingMore ? loadNextPage : undefined} />
            </>
          ) : (
            <ProgressiveGrid
              key={JSON.stringify([displayedSpaces[0]?.id, searchTerms, membershipFilter, privacyFilter, typeFilter])}
              className={cardsListClassName}
              label={t('spaces.spacesLabel')}
              onGrid={setGridElement}
              onEndVisible={hasMore && !loading && !loadingMore ? loadNextPage : undefined}
            >
              {displayedSpaces.map(space => (
                <SpaceCard
                  key={space.id}
                  space={space}
                  onClick={onSpaceClick}
                  onParentClick={onParentClick}
                  lazyLoading={true}
                />
              ))}
            </ProgressiveGrid>
          )}

          {unavailable && <ContentUnavailable />}

          {/* Empty state */}
          {showEmpty && (
            <div className="flex flex-col items-center justify-center text-center py-16 px-6 border border-dashed border-border rounded-xl bg-muted">
              <FolderOpen aria-hidden="true" className="size-10 text-muted-foreground opacity-50 mb-3" />
              <h3 className="text-subsection-title mb-1 text-foreground">{t('spaces.emptyTitle')}</h3>
              <p className="text-body text-muted-foreground max-w-[360px] mb-4">{t('spaces.emptyMessage')}</p>
              {activeFilterCount > 0 && (
                <Button variant="outline" onClick={clearFilters} className="gap-2">
                  <X className="size-3.5" />
                  {t('spaces.clearFilters')}
                </Button>
              )}
            </div>
          )}

          {loadingMore && (
            <output className="flex justify-center mt-8" aria-label={t('spaces.loading')}>
              <div className="animate-spin rounded-full size-4 border-2 border-current border-t-transparent" />
            </output>
          )}
        </div>
      </div>
    </div>
  );
}
