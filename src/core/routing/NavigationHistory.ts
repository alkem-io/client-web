import { useEffect } from 'react';
import { useLocation } from 'react-router-dom';

/**
 * Maintains a navigation history of the last few visited paths.
 * Used for debugging 404 errors and for safe back navigation.
 */
const history: string[] = [];
const historyErrors: string[] = [];
const MAX_HISTORY_LENGTH = 5;

const addHistoryEntry = (path: string) => {
  if (history.length > 0 && history[history.length - 1] === path) {
    return;
  }
  history.push(path);
  if (history.length > MAX_HISTORY_LENGTH) {
    history.shift();
  }
};

export const getNavigationHistory = () => [...history];

/**
 * Returns the most recently visited path that is safe to send the user back to: not marked as an error, and not
 * `leavingPath` or a page below it.
 * Returns undefined if there is none (e.g., user landed directly on this page).
 *
 * The page being left is recognised by its path, not by its position in the history. The history also records going
 * back, so after "page, elsewhere, back to the page" the page is its own earlier entry, and returning it would send
 * the user to where they already are.
 */
export const getPreviousSafePath = (leavingPath: string): string | undefined => {
  const left = leavingPath.replace(/\/+$/, '');

  for (let i = history.length - 1; i >= 0; i--) {
    const path = history[i];
    const pathname = path.split(/[?#]/, 1)[0];
    const isLeft = pathname === left || pathname.startsWith(`${left}/`);
    if (!isLeft && !historyErrors.includes(path)) {
      return path;
    }
  }
  return undefined;
};

/**
 * Mark a URL as problematic, either user doesn't have permission to see it or it doesn't exist anymore...
 * We don't restrict navigate to such URLs in any way, but we will avoid redirecting users back to them automatically.
 */
export const setNavigationHistoryError = (url: string | undefined) => {
  if (!url || historyErrors.includes(url)) {
    return;
  }
  historyErrors.push(url);
};

export const NavigationHistoryTracker = () => {
  const location = useLocation();

  useEffect(() => {
    addHistoryEntry(location.pathname + location.search + location.hash);
  }, [location]);

  return null;
};
