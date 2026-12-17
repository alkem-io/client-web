import { LayoutGrid } from 'lucide-react';
import type { ComponentType } from 'react';
import { useTranslation } from 'react-i18next';
import { cn } from '@/crd/lib/utils';

export type SearchCategoryId = 'spaces' | 'posts' | 'responses' | 'users' | 'organizations';
export type SearchFilterId = 'all' | SearchCategoryId;

export type SidebarCategory = {
  id: SearchCategoryId;
  label: string;
  icon: ComponentType<{ className?: string }>;
  count: number;
};

export type SearchCategorySidebarProps = {
  categories: SidebarCategory[];
  allCount: number;
  /** The filter: only its section is shown, or every section for All. */
  selectedId: SearchFilterId;
  /** The section in view in the results pane, marked by the left border of the desktop sidebar. */
  visibleId: SearchFilterId;
  onSelect: (id: SearchFilterId) => void;
};

export function SearchCategorySidebar({
  categories,
  allCount,
  selectedId,
  visibleId,
  onSelect,
}: SearchCategorySidebarProps) {
  const { t } = useTranslation('crd-search');
  const entries: (Omit<SidebarCategory, 'id'> & { id: SearchFilterId })[] = [
    { id: 'all', label: t('search.filters.all'), icon: LayoutGrid, count: allCount },
    ...categories,
  ];
  // A selected entry stays enabled at count 0, so a filter kept across searches can always be seen and left.
  const isDisabled = (id: SearchFilterId, count: number) => id !== 'all' && count === 0 && id !== selectedId;

  return (
    <>
      {/* Desktop sidebar */}
      <nav
        aria-label={t('search.a11y.resultCategories')}
        className="hidden md:flex flex-col py-4 border-r border-border"
      >
        {entries.map(entry => {
          const isSelected = entry.id === selectedId;
          const inView = entry.id === visibleId;
          const disabled = isDisabled(entry.id, entry.count);
          const Icon = entry.icon;

          return (
            <button
              key={entry.id}
              type="button"
              disabled={disabled}
              aria-pressed={isSelected}
              aria-current={inView ? 'true' : undefined}
              title={disabled ? entry.label : undefined}
              onClick={() => onSelect(entry.id)}
              className={cn(
                'flex items-center gap-2.5 px-5 py-2.5 text-left text-control transition-colors border-l-2',
                'outline-none focus-visible:ring-2 focus-visible:ring-ring focus-visible:ring-inset',
                inView ? 'border-primary' : 'border-transparent',
                disabled
                  ? 'text-muted-foreground/50 cursor-not-allowed'
                  : isSelected
                    ? 'font-semibold text-foreground bg-accent'
                    : 'font-normal text-muted-foreground hover:bg-accent'
              )}
            >
              <Icon
                aria-hidden="true"
                className={cn(
                  'shrink-0 size-4',
                  disabled ? 'text-muted-foreground/50' : isSelected ? 'text-primary' : 'text-muted-foreground'
                )}
              />
              <span className="flex-1 truncate">{entry.label}</span>
              <span
                className={cn(
                  'shrink-0 rounded-full min-w-[22px] h-[22px] px-1.5 flex items-center justify-center text-label',
                  disabled
                    ? 'bg-muted/50 text-muted-foreground/50'
                    : isSelected
                      ? 'bg-primary text-primary-foreground'
                      : 'bg-muted text-muted-foreground'
                )}
              >
                {entry.count}
              </span>
            </button>
          );
        })}
      </nav>

      {/* Mobile horizontal tabs: the selected filter only, no in-view marker */}
      <nav
        aria-label={t('search.a11y.resultCategories')}
        className="md:hidden shrink-0 flex overflow-x-auto gap-1 px-4 py-2 border-b border-border"
      >
        {entries.map(entry => {
          const isSelected = entry.id === selectedId;
          const disabled = isDisabled(entry.id, entry.count);

          return (
            <button
              key={entry.id}
              type="button"
              disabled={disabled}
              aria-pressed={isSelected}
              title={disabled ? entry.label : undefined}
              onClick={() => onSelect(entry.id)}
              className={cn(
                'flex items-center gap-1.5 whitespace-nowrap px-3 py-2 rounded-full text-control shrink-0 transition-colors',
                'outline-none focus-visible:ring-2 focus-visible:ring-ring focus-visible:ring-offset-2',
                disabled
                  ? 'text-muted-foreground/50 bg-secondary/50 cursor-not-allowed'
                  : isSelected
                    ? 'font-semibold bg-primary text-primary-foreground'
                    : 'font-normal text-muted-foreground bg-secondary'
              )}
            >
              {entry.label}
              <span
                className={cn(
                  'rounded-full px-1.5 text-badge',
                  disabled
                    ? 'bg-muted/50 text-muted-foreground/50'
                    : isSelected
                      ? 'bg-primary-foreground text-primary'
                      : 'bg-muted text-muted-foreground'
                )}
              >
                {entry.count}
              </span>
            </button>
          );
        })}
      </nav>
    </>
  );
}
