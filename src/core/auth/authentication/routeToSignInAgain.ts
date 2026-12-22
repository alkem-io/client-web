import {
  AUTH_LOGOUT_PATH,
  PARAM_NAME_LOGOUT_SIGN_IN_AGAIN,
  PARAM_NAME_RETURN_URL,
} from './constants/authentication.constants';
import { isAuthRoutePathname } from './utils/isAuthRoutePathname';

/**
 * Sends the browser through the sign-out to the sign-in page, for a session the server no longer accepts (ended,
 * revoked or expired while the page was open). The server keeps refusing the stale session cookie on every route, and
 * `/logout` is the one page served to it: it drops the cookie and, asked to sign in again, lands on the sign-in.
 *
 * The page the member was on comes back after the sign-in, except an identity screen, which is not a destination.
 */
export const routeToSignInAgain = ({ pathname, search, hash }: { pathname: string; search: string; hash: string }) => {
  const params = new URLSearchParams({ [PARAM_NAME_LOGOUT_SIGN_IN_AGAIN]: 'true' });
  if (!isAuthRoutePathname(pathname)) {
    params.set(PARAM_NAME_RETURN_URL, pathname + search + hash);
  }
  window.location.replace(`${AUTH_LOGOUT_PATH}?${params}`);
};
