import { ApolloError, useApolloClient } from '@apollo/client';
import { useEffect, useRef, useState } from 'react';
import { useTranslation } from 'react-i18next';
import { useV2UnsubscribePushMutation } from '@/core/apollo/generated-v2/apollo-hooks';
import { NativeErrorCode } from '@/core/apollo/hooks/nativeErrorWording';
import { isInvalidSession, isSecondFactorRequired } from '@/core/apollo/v2/isSessionStoreUnavailable';
import { useRetireV2ForNavigation } from '@/core/apollo/v2/V2ApolloProvider';
import {
  _AUTH_LOGIN_PATH,
  AUTH_LOGOUT_PATH,
  OIDC_RECOVERY_ATTEMPTED_KEY,
  PARAM_NAME_LOGOUT_SIGN_IN_AGAIN,
  PARAM_NAME_RETURN_URL,
  STORAGE_KEY_RETURN_URL,
} from '@/core/auth/authentication/constants/authentication.constants';
import { useLogoutUrl } from '@/core/auth/authentication/hooks/useLogoutUrl';
import { useReturnUrl, useSignUpRoundTrip } from '@/core/auth/authentication/utils/useSignUpReturnUrl';
import { useNativeFoundation } from '@/core/foundation/NativeFoundationProvider';
import { runMatrixLogoutCleanup } from '@/core/matrix/logoutCleanup';
import { useQueryParams } from '@/core/routing/useQueryParams';
import Loading from '@/core/ui/loading/Loading';
import { resolveInternalReturnPath } from '@/core/utils/links';
import { AuthCard } from '@/crd/components/auth/AuthCard';
import { Button } from '@/crd/primitives/button';
import { ROUTE_HOME } from '@/domain/platform/routes/constants';
import usePlatformOrigin from '@/domain/platform/routes/usePlatformOrigin';
import { platformBaseAddress } from '@/main/constants/endpoints';
import { AuthShellWrapper } from '@/main/crdPages/auth/AuthShellWrapper';
import {
  DEVICE_PUSH_SUBSCRIPTION_ID_KEY,
  DEVICE_PUSH_TOKEN_KEY,
  PUSH_SUBSCRIPTION_ID_KEY,
  PUSH_USER_DISABLED_KEY,
} from '@/main/pushNotifications/constants';
import { absolutiseToMainDomain } from '@/main/routing/urlBuilders';
import { clearMessagingDrafts } from '@/main/userMessaging/messagingDrafts';

const HUB_PUSH_CLEANUP_TIMEOUT_MS = 5_000;

/**
 * Upstream's logout push cleanup (16f797efe LogoutPage.tsx:25-65): the server unsubscribe and the device unbind go out
 * again, natively by registration id (V2UnsubscribePush: a browser registration is disabled, a native-app one removed);
 * a binding the server did not release stays reported, so the page says the cleanup is incomplete.
 */
async function cleanupPushSubscription(
  unsubscribe: (id: string) => Promise<unknown>,
  requireServerRelease = false
): Promise<boolean> {
  try {
    const subscriptionId = localStorage.getItem(PUSH_SUBSCRIPTION_ID_KEY);
    let serverReleaseUnconfirmed = false;
    if (subscriptionId) {
      await unsubscribe(subscriptionId).catch((error: unknown) => {
        const alreadyReleased =
          error instanceof ApolloError && error.graphQLErrors[0]?.extensions?.code === NativeErrorCode.NOT_FOUND;
        serverReleaseUnconfirmed = requireServerRelease && !alreadyReleased;
      });
    }
    // The cross-user-leak control: a bound device keeps delivering this user's notifications. A token whose bind left
    // no registration id cannot be released by id, so it stays reported.
    const deviceRegistration = localStorage.getItem(DEVICE_PUSH_SUBSCRIPTION_ID_KEY);
    let nativeBinding = deviceRegistration !== null || localStorage.getItem(DEVICE_PUSH_TOKEN_KEY) !== null;
    if (deviceRegistration) {
      nativeBinding = await unsubscribe(deviceRegistration).then(
        () => {
          localStorage.removeItem(DEVICE_PUSH_SUBSCRIPTION_ID_KEY);
          localStorage.removeItem(DEVICE_PUSH_TOKEN_KEY);
          return false;
        },
        () => true
      );
    }
    let browserBinding = subscriptionId !== null;
    if ('serviceWorker' in navigator) {
      const registration = await navigator.serviceWorker.getRegistration();
      const subscription = await registration?.pushManager?.getSubscription();
      if (!subscription || (await subscription.unsubscribe())) {
        // Keep the ID of an unconfirmed binding so it can still be released from this origin.
        if (!serverReleaseUnconfirmed) localStorage.removeItem(PUSH_SUBSCRIPTION_ID_KEY);
        localStorage.removeItem(PUSH_USER_DISABLED_KEY);
        browserBinding = false;
      } else {
        browserBinding = true;
      }
    }
    return nativeBinding || browserBinding || serverReleaseUnconfirmed;
  } catch {
    return true;
  }
}

// A cleared logout lands on the sign-in when it was asked to (signInAgain), else on the public home page.
const clearedDestination = ({ signInAgain, returnTo }: { signInAgain?: boolean; returnTo?: string }) =>
  !signInAgain
    ? ROUTE_HOME
    : returnTo
      ? `${_AUTH_LOGIN_PATH}?${new URLSearchParams({ [PARAM_NAME_RETURN_URL]: returnTo })}`
      : _AUTH_LOGIN_PATH;

const LogoutPage = () => {
  const { t } = useTranslation();
  const foundation = useNativeFoundation();
  const client = useApolloClient();
  const retireForNavigation = useRetireV2ForNavigation();
  const { getLogoutUrl, outcome, error } = useLogoutUrl();
  const params = useQueryParams();
  const signInAgain = params.get(PARAM_NAME_LOGOUT_SIGN_IN_AGAIN) === 'true';
  const platformOrigin = usePlatformOrigin();
  const logoutPath = AUTH_LOGOUT_PATH + window.location.search;
  const logoutHref = absolutiseToMainDomain(logoutPath, platformOrigin ?? platformBaseAddress);
  const hubLogout = logoutHref !== logoutPath;
  const returnTo = resolveInternalReturnPath(params.get(PARAM_NAME_RETURN_URL) ?? undefined, platformOrigin);
  const { clearReturnUrl } = useReturnUrl();
  const { clearArmed } = useSignUpRoundTrip();
  const [starting, setStarting] = useState(true);
  const [cleanup, setCleanup] = useState({ local: false, push: false });
  // Runs unasked on sign-out; a failure is reported as incomplete cleanup, not as a message.
  const [unsubscribeMutation] = useV2UnsubscribePushMutation();
  const unsubscribe = (id: string, signal?: AbortSignal) =>
    unsubscribeMutation({ variables: { id }, context: signal ? { fetchOptions: { signal } } : undefined });
  const started = useRef(false);
  const invalidSession = isInvalidSession(foundation.error);
  const factorRequired = isSecondFactorRequired(foundation.error?.networkError);
  const foundationUnavailable =
    !invalidSession && !factorRequired && (foundation.error || (!foundation.loading && !foundation.data));
  const session = invalidSession ? 'invalid-session' : factorRequired || foundation.data?.viewer.session.authenticated;

  const leave = async (destination: string) => {
    await Promise.allSettled([retireForNavigation()]);
    window.location.replace(destination);
  };

  const begin = async () => {
    if (foundation.loading || foundationUnavailable || session === undefined) return;
    setStarting(true);
    const local = await Promise.allSettled([
      client.clearStore(),
      runMatrixLogoutCleanup(),
      Promise.resolve().then(() => {
        clearReturnUrl();
        clearArmed();
        clearMessagingDrafts();
        sessionStorage.removeItem(STORAGE_KEY_RETURN_URL);
        sessionStorage.removeItem(OIDC_RECOVERY_ATTEMPTED_KEY);
      }),
    ]);
    const push = await cleanupPushSubscription(unsubscribe);
    const localIncomplete = local.some(result => result.status === 'rejected');
    setCleanup({ local: localIncomplete, push });
    const next = await getLogoutUrl(session, signInAgain, returnTo ?? undefined);
    setStarting(false);
    const destination =
      next?.kind === 'redirect'
        ? next.url
        : next?.kind === 'cleared' && !localIncomplete && !push
          ? clearedDestination(next)
          : undefined;
    if (destination) await leave(destination);
  };

  useEffect(() => {
    if (started.current) return;
    if (hubLogout) {
      started.current = true;
      // Only the hub can release its browser's push subscription before leaving for provider logout.
      const controller = new AbortController();
      const deadline = setTimeout(() => {
        controller.abort();
        setCleanup({ local: false, push: true });
      }, HUB_PUSH_CLEANUP_TIMEOUT_MS);
      void cleanupPushSubscription(id => unsubscribe(id, controller.signal), true).then(push => {
        clearTimeout(deadline);
        // A late browser response must leave the decision to continue with the user.
        if (controller.signal.aborted) return;
        if (push) setCleanup({ local: false, push });
        else window.location.replace(logoutHref);
      });
      return;
    }
    if (foundation.loading || foundationUnavailable || session === undefined) return;
    started.current = true;
    void begin();
  }, [begin, foundation.loading, foundationUnavailable, hubLogout, logoutHref, session, unsubscribe]);

  if (hubLogout) {
    return (
      <AuthShellWrapper>
        {cleanup.push ? (
          <AuthCard title={t('pages.logout.loading')}>
            <p role="alert">{t('pages.logout.pushCleanupBeforeSignOut')}</p>
            <Button onClick={() => window.location.replace(logoutHref)}>{t('pages.logout.continue')}</Button>
          </AuthCard>
        ) : (
          <Loading text={t('pages.logout.loading')} />
        )}
      </AuthShellWrapper>
    );
  }

  return (
    <AuthShellWrapper>
      {foundationUnavailable ||
      (!starting &&
        (error || outcome?.kind === 'unknown' || (outcome?.kind === 'cleared' && (cleanup.local || cleanup.push)))) ? (
        <AuthCard title={t('pages.logout.loading')}>
          <p role="alert">
            {t(
              outcome?.kind === 'unknown'
                ? 'pages.logout.unknown'
                : foundationUnavailable || error
                  ? 'pages.logout.unavailable'
                  : cleanup.push
                    ? 'pages.logout.pushCleanupUnavailable'
                    : 'pages.logout.cleanupUnavailable'
            )}
          </p>
          <div className="flex gap-2">
            {/* Once the logout is cleared the session is gone, so a retried unbind cannot succeed: only local cleanup
                is worth retrying. */}
            {outcome?.kind !== 'unknown' && (outcome?.kind !== 'cleared' || cleanup.local) && (
              <Button
                onClick={() => {
                  if (foundationUnavailable) {
                    started.current = false;
                    void foundation.refetch().catch(() => undefined);
                  } else {
                    void begin();
                  }
                }}
              >
                {t('apollo.errors.network.retry')}
              </Button>
            )}
            {outcome?.kind === 'cleared' && (cleanup.local || cleanup.push) && (
              <Button onClick={() => void leave(clearedDestination(outcome))}>{t('pages.logout.continue')}</Button>
            )}
          </div>
        </AuthCard>
      ) : (
        <Loading text={t('pages.logout.loading')} />
      )}
    </AuthShellWrapper>
  );
};

export default LogoutPage;
