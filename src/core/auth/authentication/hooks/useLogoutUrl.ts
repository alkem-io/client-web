import { useState } from 'react';
import {
  AUTH_LOGOUT_PATH,
  LOGOUT_SIGN_IN_AGAIN_KEY,
  OIDC_LOGOUT_PATH,
} from '@/core/auth/authentication/constants/authentication.constants';
import { useIdTokenHint } from './useIdTokenHint';
import { useKratosLogout } from './useKratosLogout';

type LogoutOutcome =
  | { kind: 'redirect'; url: string }
  | { kind: 'cleared'; signInAgain?: boolean; returnTo?: string }
  | { kind: 'unknown' };

/**
 * Completes RP/Hydra logout through the registered return, then Kratos SSO logout:
 *
 *  Leg 1 (RP / Hydra): a live BFF session fetches the id_token_hint and redirects
 *    through its logout endpoint and Hydra `end_session` back to the registered /logout route.
 *  Leg 2 (Kratos SSO): on the return pass the shared foundation reports no
 *    authenticated requester session. Confirm BFF cleanup before asking Kratos
 *    for its browser logout flow.
 *
 * When neither leg has anything left to end, the outcome is `cleared`.
 *
 * `signInAgain` asks to land on the sign-in once both legs are done. Leg 1 comes
 * back to a bare /logout, so the request is kept in sessionStorage until leg 2,
 * and leg 2 ends the Kratos session with a fetch rather than a navigation, whose
 * landing page is Kratos's own. Should that fetch fail, leg 2 falls back to the
 * navigation and the request is dropped: it never lands on a sign-in a live
 * session would answer.
 */
export const useLogoutUrl = () => {
  const { fetchIdTokenHint } = useIdTokenHint();
  const { getKratosLogoutUrl, endKratosSsoSession } = useKratosLogout();
  const [outcome, setOutcome] = useState<LogoutOutcome>();
  const [error, setError] = useState<Error>();

  const getLogoutUrl = async (
    session: boolean | 'invalid-session',
    signInAgain = false,
    returnTo?: string
  ): Promise<LogoutOutcome | undefined> => {
    if (outcome?.kind === 'unknown') return outcome;
    setError(undefined);
    setOutcome(undefined);
    try {
      const postLogoutRedirectUri = `${window.location.origin}${AUTH_LOGOUT_PATH}`;
      const params = new URLSearchParams({
        post_logout_redirect_uri: postLogoutRedirectUri,
      });
      const bffLogoutUrl = `${OIDC_LOGOUT_PATH}?${params.toString()}`;
      if (session !== false) {
        // A logout started without the request also clears one an abandoned logout left behind.
        if (signInAgain) {
          sessionStorage.setItem(LOGOUT_SIGN_IN_AGAIN_KEY, returnTo ?? 'true');
        } else {
          sessionStorage.removeItem(LOGOUT_SIGN_IN_AGAIN_KEY);
        }
      }
      if (session === true) {
        // Leg 1 — RP-initiated logout via Hydra, then back to /logout for leg 2. As upstream, a failed hint read never
        // stops the logout: the BFF logout runs without the hint.
        const idToken = await fetchIdTokenHint().catch(() => undefined);
        const hintParams = idToken
          ? new URLSearchParams({ id_token_hint: idToken, post_logout_redirect_uri: postLogoutRedirectUri })
          : params;
        const next = { kind: 'redirect', url: `${OIDC_LOGOUT_PATH}?${hintParams.toString()}` } as const;
        setOutcome(next);
        return next;
      }
      const cleanup = await fetch(bffLogoutUrl, { credentials: 'include', redirect: 'manual' });
      if (cleanup.type === 'opaqueredirect' || (cleanup.status >= 300 && cleanup.status < 400)) {
        const next = { kind: 'unknown' } as const;
        setOutcome(next);
        return next;
      }
      if (cleanup.status !== 204) throw new Error('BFF logout outcome unavailable');
      if (session === 'invalid-session') {
        const next = { kind: 'redirect', url: AUTH_LOGOUT_PATH } as const;
        setOutcome(next);
        return next;
      }
      const saved = sessionStorage.getItem(LOGOUT_SIGN_IN_AGAIN_KEY);
      sessionStorage.removeItem(LOGOUT_SIGN_IN_AGAIN_KEY);
      if ((signInAgain || saved) && (await endKratosSsoSession()) !== 'failed') {
        const destination = returnTo ?? (saved === 'true' ? null : saved);
        const next = { kind: 'cleared', signInAgain: true, ...(destination && { returnTo: destination }) } as const;
        setOutcome(next);
        return next;
      }
      const kratosOutcome = await getKratosLogoutUrl();
      if (kratosOutcome.kind === 'failed') throw new Error('Kratos logout outcome unavailable');
      const next = kratosOutcome.kind === 'redirect' ? kratosOutcome : ({ kind: 'cleared' } as const);
      setOutcome(next);
      return next;
    } catch (cause) {
      setError(cause instanceof Error ? cause : new Error('Logout unavailable'));
    }
  };

  return {
    outcome,
    error,
    getLogoutUrl,
  };
};
