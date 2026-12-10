import { OIDC_LOGIN_PATH } from '@/core/auth/authentication/constants/authentication.constants';
import { resolveInternalReturnPath } from '@/core/utils/links';

/**
 * Absolute URL that restarts sign-in at the OIDC BFF, preserving the pending
 * destination.
 *
 * FR-017a — the server-side validator requires a same-origin, path-only
 * `returnTo`. Resolve it against the apex rather than `window.location.origin`:
 * this page also renders on the identity subdomain (its sign-up / recovery
 * pages link back to /login), where an apex-absolute returnUrl would be judged
 * cross-origin and collapse to '/', dropping the destination on every deployed
 * sign-up.
 *
 * The BFF (/api/auth/oidc/*) is apex-only, so the hand-off must be absolute: a
 * same-origin-relative one on the identity subdomain lands on
 * identity.<domain>/api/auth/oidc/login, which is unrouted (Traefik sends it to
 * the SPA catch-all → no OIDC flow). `platformOrigin` is the apex
 * (`https://<locations.domain>`) and falls back to relative when unknown
 * (single-host dev). Mirrors `LoginPage`.
 */
export function buildOidcRestartHref(rawReturnUrl: string, platformOrigin: string | undefined) {
  const returnTo = resolveInternalReturnPath(rawReturnUrl, platformOrigin) ?? '/';
  return `${platformOrigin ?? ''}${OIDC_LOGIN_PATH}?returnTo=${encodeURIComponent(returnTo)}`;
}
