import { createContext, type ReactNode, useContext, useEffect, useReducer } from 'react';
import type { BreadcrumbTrailItem } from '@/crd/components/common/BreadcrumbsTrail';

type BreadcrumbsContextValue = {
  items: BreadcrumbTrailItem[];
  setItems: (items: BreadcrumbTrailItem[]) => void;
};

const BreadcrumbsContext = createContext<BreadcrumbsContextValue | null>(null);

function itemsEqual(a: BreadcrumbTrailItem[], b: BreadcrumbTrailItem[]): boolean {
  if (a === b) return true;
  if (a.length !== b.length) return false;
  for (let i = 0; i < a.length; i++) {
    if (
      a[i].label !== b[i].label ||
      a[i].href !== b[i].href ||
      a[i].icon !== b[i].icon ||
      a[i].avatar?.src !== b[i].avatar?.src ||
      a[i].avatar?.initials !== b[i].avatar?.initials
    ) {
      return false;
    }
  }
  return true;
}

export function BreadcrumbsProvider({ children }: { children: ReactNode }) {
  // The stable dispatch also keeps the breadcrumb effect's cleanup tied to unmount.
  const [items, setItems] = useReducer(
    (previous: BreadcrumbTrailItem[], next: BreadcrumbTrailItem[]) => (itemsEqual(previous, next) ? previous : next),
    []
  );

  const value = { items, setItems };
  return <BreadcrumbsContext.Provider value={value}>{children}</BreadcrumbsContext.Provider>;
}

export function useBreadcrumbs() {
  return useContext(BreadcrumbsContext)?.items;
}

export function useSetBreadcrumbs(items: BreadcrumbTrailItem[]) {
  const ctx = useContext(BreadcrumbsContext);
  if (!ctx) throw new Error('useSetBreadcrumbs must be used within BreadcrumbsProvider');
  const { setItems } = ctx;

  // Publish on items change. The provider's shallow-equality guard makes this
  // a no-op when content is unchanged, even if the array identity differs.
  useEffect(() => {
    setItems(items);
  }, [items, setItems]);

  // Clear only on unmount. Kept separate so a re-render doesn't cycle state
  // through [items → [] → items] (which would happen if cleanup and publish
  // lived in the same effect).
  useEffect(() => {
    return () => setItems([]);
  }, [setItems]);
}
