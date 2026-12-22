import type { ApolloError } from '@apollo/client';
import { type PropsWithChildren, type ReactNode, useContext, useEffect, useState } from 'react';
import { matchPath, useLocation } from 'react-router-dom';
import { useNativeConfigurationQuery } from '@/core/apollo/generated-v2/apollo-hooks';
import { isInvalidSession, isSessionStoreUnavailable } from '@/core/apollo/v2/isSessionStoreUnavailable';
import { AUTH_LOGOUT_PATH } from '@/core/auth/authentication/constants/authentication.constants';
import { KratosPublicUrlContext } from '@/core/auth/authentication/hooks/KratosPublicUrlContext';
import { routeToSignInAgain } from '@/core/auth/authentication/routeToSignInAgain';
import { NativeFoundationContext } from '@/core/foundation/NativeFoundationProvider';
import Loading from '@/core/ui/loading/Loading';
import { SessionStoreUnavailableNotice } from '@/crd/components/common/SessionStoreUnavailableNotice';
import { PlatformOriginContext } from '@/domain/platform/routes/PlatformOriginContext';
import { platformBaseAddress } from '@/main/constants/endpoints';
import { isOnHubSubdomain } from '@/main/routing/urlBuilders';
import { ConfigContext } from '../ConfigProvider';
import { toLegacyConfiguration } from './legacyConfigDataMapper';

// Legacy ConfigProvider at alkem-io/client-web #10720: each attempt has 8 s, one retry after 2 s, then the unexpected
// maintenance page, re-checked every 30 s until the configuration loads.
const CONFIG_TIMEOUT_MS = 8000;
const RETRY_DELAY_MS = 2000;
const RECHECK_INTERVAL_MS = 30 * 1000;

/**
 * The server could not be reached: no response (offline, or the attempt's time limit ran out), or a gateway failure.
 * A deliberate answer (401 invalid session, 403, 422, the 503 session-store refusal) is not a reachability failure.
 */
const isUnreachable = (error: ApolloError | undefined): boolean => {
  const network = error?.networkError;
  if (!network || (error?.graphQLErrors.length ?? 0) > 0) return false;
  if (!('statusCode' in network)) return true;
  return network.statusCode >= 500 && !isSessionStoreUnavailable(error);
};

const MaintenanceFrame = () => (
  <iframe
    src={`${platformBaseAddress}/maintenance/unexpected.html`}
    title="Alkemio"
    style={{ position: 'fixed', inset: 0, width: '100%', height: '100%', border: 0 }}
  />
);

/** fed85 ConfigProvider:48–67: existing context and loading view, native data source. */
export function NativeConfigProvider({
  children,
  matrixSession,
}: PropsWithChildren<{ matrixSession?: (sessionBaseUrl: string) => ReactNode }>) {
  const foundation = useContext(NativeFoundationContext);
  const query = useNativeConfigurationQuery({
    // The usual startup includes public configuration. A refused session can still load it anonymously.
    skip: Boolean(foundation?.loading && !foundation.data?.config),
    context: { credentials: 'omit', fetchOptions: { timeoutMs: CONFIG_TIMEOUT_MS } },
    notifyOnNetworkStatusChange: true,
  });
  const [failures, setFailures] = useState(0);
  const unreachable = isUnreachable(query.error);
  const { loading, refetch } = query;
  useEffect(() => {
    if (!unreachable || loading) return;
    const timer = setTimeout(
      () => {
        setFailures(count => count + 1);
        void refetch().catch(() => undefined);
      },
      failures === 0 ? RETRY_DELAY_MS : RECHECK_INTERVAL_MS
    );
    return () => clearTimeout(timer);
  }, [unreachable, loading, failures, refetch]);
  const { pathname, search, hash } = useLocation();
  // A session the server ended is refused with 401 on every route but the sign-out, which is the way to the sign-in.
  const signedOut = isInvalidSession(query.error);
  const signingOut = Boolean(matchPath(AUTH_LOGOUT_PATH, pathname));
  useEffect(() => {
    if (signedOut && !signingOut) routeToSignInAgain({ pathname, search, hash });
  }, [signedOut, signingOut, pathname, search, hash]);
  const unavailable = isSessionStoreUnavailable(query.error);
  const current = query.data ?? (unavailable ? query.previousData : undefined);
  const notice = unavailable ? (
    <SessionStoreUnavailableNotice
      busy={query.loading}
      onRetry={() => {
        void query.refetch().catch(() => undefined);
      }}
    />
  ) : null;
  if (signedOut) return signingOut ? children : <Loading />;
  // Unreachable: the one retry runs behind the loading view, then the maintenance page stays until a re-check loads.
  if (unreachable && !current)
    return failures === 0 ? <Loading text="Loading configuration ..." /> : <MaintenanceFrame />;
  if (query.error && !unavailable && !unreachable) throw query.error;
  if (!current)
    return (
      <>
        {notice}
        <Loading text="Loading configuration ..." />
      </>
    );
  const config = toLegacyConfiguration(current.config);
  const { issuer, kratosPublicUrl } = current.config.authentication;
  if (issuer) config.authentication = { issuer };
  const origin = current.config.links.find(({ key }) => key === 'domain')?.url;
  const version = current.config.versions?.server;
  return (
    <ConfigContext
      value={{
        config,
        serverMetadata: { services: version ? [{ version }] : [] },
        loading: query.loading,
        error: query.error,
      }}
    >
      <PlatformOriginContext value={origin}>
        <KratosPublicUrlContext value={kratosPublicUrl}>
          {notice}
          {!isOnHubSubdomain(origin) &&
            current.config.matrix?.sessionBaseUrl &&
            matrixSession?.(current.config.matrix.sessionBaseUrl)}
          {children}
        </KratosPublicUrlContext>
      </PlatformOriginContext>
    </ConfigContext>
  );
}
