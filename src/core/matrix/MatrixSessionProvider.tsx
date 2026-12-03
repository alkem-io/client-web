import { useEffect, useState } from 'react';
import { useTranslation } from 'react-i18next';
import { useMatch } from 'react-router-dom';
import { AUTH_LOGOUT_PATH } from '@/core/auth/authentication/constants/authentication.constants';
import { useNativeFoundation } from '@/core/foundation/NativeFoundationProvider';
import { setSessionEstablishing, useMatrixClient } from './activeClient';
import { establishSession, onWake } from './sessionController';

export function MatrixSession({ sessionBaseUrl }: { sessionBaseUrl: string }) {
  const { data, refetch } = useNativeFoundation();
  const loggingOut = useMatch(AUTH_LOGOUT_PATH);
  const access = !loggingOut && data?.viewer.session.authenticated ? data.viewer.matrix : undefined;
  const { userId, expiresAt, sessionBaseUrl: issuedEndpoint } = access ?? {};
  const [failed, setFailed] = useState(false);
  const client = useMatrixClient();
  const { t } = useTranslation('crd-common');

  useEffect(() => {
    if (!userId || !expiresAt || !issuedEndpoint || !sessionBaseUrl) return;
    let active: AbortController | undefined;
    let attempts = 0;
    // Cancels the scheduled restart, or the wait for a wake signal once the restarts ran out.
    let cancelRestart = () => {};
    const start = () => {
      if (active) return;
      cancelRestart();
      const lifetime = new AbortController();
      active = lifetime;
      setFailed(false);
      const startedAt = Date.now();
      const settle = (ended: boolean) => {
        if (lifetime.signal.aborted) return;
        active = undefined;
        // A session that ran for a minute was healthy, so its end starts the back-off over.
        if (ended && Date.now() - startedAt >= 60_000) attempts = 0;
        // The platform session may be gone or renewed: the foundation says so. A signed-out viewer stops
        // this effect and a new expiry restarts it; until then an expired credential fails each start locally.
        if (ended || !(Date.parse(expiresAt) > Date.now())) void refetch().catch(() => undefined);
        if (attempts < 6) {
          // Spread out, so tabs whose sessions ended together do not come back in step.
          const timer = setTimeout(start, Math.min(2000 * 2 ** attempts, 60_000) * (0.5 + Math.random()));
          attempts += 1;
          cancelRestart = () => clearTimeout(timer);
        } else {
          setFailed(true);
          cancelRestart = onWake(() => {
            attempts = 0;
            start();
          });
        }
      };
      void establishSession(
        sessionBaseUrl,
        { userId, expiresAt, sessionBaseUrl: issuedEndpoint },
        lifetime.signal
      ).then(
        () => settle(true),
        () => settle(false)
      );
    };
    const stop = () => {
      active?.abort();
      active = undefined;
      cancelRestart();
      setSessionEstablishing(false);
    };
    const restore = (event: PageTransitionEvent) => {
      if (!event.persisted) return;
      attempts = 0;
      start();
    };
    // A document navigation doesn't unmount React before the browser cancels its in-flight requests.
    window.addEventListener('pagehide', stop);
    window.addEventListener('pageshow', restore);
    start();
    return () => {
      window.removeEventListener('pagehide', stop);
      window.removeEventListener('pageshow', restore);
      stop();
    };
  }, [userId, expiresAt, issuedEndpoint, sessionBaseUrl]);

  return !client && access && failed ? <p role="alert">{t('apollo.errors.generic')}</p> : null;
}
