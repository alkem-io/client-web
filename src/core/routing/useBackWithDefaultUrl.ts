import { useLocation } from 'react-router-dom';
import { TopLevelRoutePath } from '@/main/routing/TopLevelRoutePath';
import { normalizeLink } from '../utils/links';
import { getPreviousSafePath } from './NavigationHistory';
import useNavigate from './useNavigate';

const ROUTE_HOME = `/${TopLevelRoutePath.Home}`;

/**
 * Useful to close dialogs that have their own address, and navigate safely within the Alkemio platform.
 *
 * Navigation priority:
 * 1. If there's a previous path tracked within the SPA (via NavigationHistoryTracker) that is outside the page being
 *    closed, navigate there
 * 2. Otherwise, navigate to parentPagePath (or /home if not provided)
 *
 * This ensures users always stay within the platform. Since NavigationHistoryTracker only tracks
 * paths within our SPA, we never navigate to external sites.
 *
 * The closed page is replaced in the browser history, so the Back button does not open it again.
 *
 * @param parentPagePath - Default fallback path if no previous path exists (defaults to /home)
 * @param leavingPath - The path being closed; it and the pages below it are never navigated to. Defaults to the
 *                      current page. Pass a parent of the current page when all of its pages redirect back here.
 */
export const useBackWithDefaultUrl = (parentPagePath: string = ROUTE_HOME, leavingPath?: string) => {
  const normalizedDefaultPath = normalizeLink(parentPagePath ?? ROUTE_HOME);
  const navigate = useNavigate();
  const { pathname } = useLocation();

  return () => {
    navigate(getPreviousSafePath(leavingPath ?? pathname) ?? normalizedDefaultPath, { replace: true });
  };
};
