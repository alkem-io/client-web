import {
  createContext,
  type Dispatch,
  type FC,
  type PropsWithChildren,
  type SetStateAction,
  useContext,
  useEffect,
  useState,
} from 'react';
import { matchPath, useLocation, useNavigate } from 'react-router-dom';
import { useV2PushSubscriptionsLazyQuery, useV2SubscribePushMutation } from '@/core/apollo/generated-v2/apollo-hooks';
import { AUTH_LOGOUT_PATH } from '@/core/auth/authentication/constants/authentication.constants';
import { useAuthenticationContext } from '@/core/auth/authentication/hooks/useAuthenticationContext';
import { useCurrentUserContext } from '@/domain/community/userCurrent/useCurrentUserContext';
import usePlatformOrigin from '@/domain/platform/routes/usePlatformOrigin';
import { platformBaseAddress } from '@/main/constants/endpoints';
import { PUSH_SUBSCRIPTION_ID_KEY, PUSH_USER_DISABLED_KEY } from '@/main/pushNotifications/constants';
import { useNativePushRegistration } from '@/main/pushNotifications/useNativePushRegistration';
import { type PushNotificationState, usePushNotifications } from '@/main/pushNotifications/usePushNotifications';
import { isOnHubSubdomain } from '@/main/routing/urlBuilders';

const defaultState: PushNotificationState = {
  isSupported: false,
  isServerEnabled: false,
  permissionState: 'default',
  isSubscribed: false,
  currentSubscriptionId: null,
  subscribe: async () => {},
  unsubscribe: async () => {},
  loading: false,
  requiresPWAMode: false,
  isPrivateBrowsing: false,
};

const PushNotificationContext = createContext<PushNotificationState>(defaultState);

export const usePushNotificationContext = () => useContext(PushNotificationContext);

// usePushNotifications answers a new object on every render: the provider keeps its state while no field changed.
const samePushState = (a: PushNotificationState, b: PushNotificationState) =>
  (Object.keys(b) as (keyof PushNotificationState)[]).every(key => Object.is(a[key], b[key]));

const PushNotificationSession: FC<{ onState: Dispatch<SetStateAction<PushNotificationState>> }> = ({ onState }) => {
  const pushState = usePushNotifications();
  const navigate = useNavigate();
  // Native (V2PushSubscriptions / V2SubscribePush); these run unasked, so a failure stays silent.
  const [fetchSubscriptions] = useV2PushSubscriptionsLazyQuery({ fetchPolicy: 'network-only' });
  const [subscribeMutation] = useV2SubscribePushMutation();

  // In app mode: capture the OS device token and bind it to this user. Mounted
  // here, and only here, because this component mounts exactly when the session
  // becomes authenticated — mounting IS the sign-in transition.
  useNativePushRegistration();

  // Silent refresh on mount: validate/restore push subscription
  useEffect(() => {
    if (!pushState.isSupported || !pushState.isServerEnabled) return;
    if (Notification.permission !== 'granted') return;
    // User explicitly disabled push — don't auto-resubscribe
    if (localStorage.getItem(PUSH_USER_DISABLED_KEY)) return;

    const silentRefresh = async () => {
      try {
        const registration = await navigator.serviceWorker.ready;
        const subscription = await registration.pushManager.getSubscription();

        if (!subscription) {
          // No browser subscription and permission is granted — use the hook's subscribe
          // to silently re-create and register with server
          await pushState.subscribe();
          return;
        }

        // Browser subscription exists — verify it's registered on the server
        const { data } = await fetchSubscriptions();
        const serverSubscriptions = data?.viewer.pushSubscriptions ?? [];
        const cachedId = localStorage.getItem(PUSH_SUBSCRIPTION_ID_KEY);
        const matchingServer = cachedId ? serverSubscriptions.find(sub => sub.id === cachedId) : undefined;

        if (!matchingServer) {
          // No matching server record — re-register this browser's subscription
          const subscriptionJSON = subscription.toJSON();
          const result = await subscribeMutation({
            variables: {
              transport: 'webpush',
              endpoint: subscriptionJSON.endpoint!,
              keys: { p256dh: subscriptionJSON.keys?.p256dh ?? '', auth: subscriptionJSON.keys?.auth ?? '' },
              userAgent: navigator.userAgent,
            },
          });
          const newId = result.data?.subscribePush.id;
          if (newId) {
            localStorage.setItem(PUSH_SUBSCRIPTION_ID_KEY, newId);
          }
        }
      } catch {
        // Silent refresh failures are non-critical
      }
    };

    silentRefresh();
  }, [pushState.isSupported, pushState.isServerEnabled]);

  // Listen for service worker messages
  useEffect(() => {
    if (!pushState.isSupported) return;

    const handleMessage = (event: MessageEvent) => {
      if (event.data?.type === 'PUSH_NOTIFICATION_CLICK' && event.data.url) {
        navigate(event.data.url);
      }

      if (event.data?.type === 'PUSH_SUBSCRIPTION_CHANGED' && event.data.subscription) {
        // User explicitly disabled push — don't re-register
        if (localStorage.getItem(PUSH_USER_DISABLED_KEY)) return;
        // Re-register the new subscription with server
        const sub = event.data.subscription;
        subscribeMutation({
          variables: {
            transport: 'webpush',
            endpoint: sub.endpoint,
            keys: { p256dh: sub.keys.p256dh, auth: sub.keys.auth },
            userAgent: navigator.userAgent,
          },
        })
          .then(result => {
            const newId = result.data?.subscribePush.id;
            if (newId) {
              localStorage.setItem(PUSH_SUBSCRIPTION_ID_KEY, newId);
            }
          })
          .catch(() => {
            // Non-critical
          });
      }
    };

    navigator.serviceWorker.addEventListener('message', handleMessage);
    return () => navigator.serviceWorker.removeEventListener('message', handleMessage);
  }, [pushState.isSupported, navigate, subscribeMutation]);

  useEffect(() => {
    onState(current => (samePushState(current, pushState) ? current : pushState));
  }, [onState, pushState]);

  return null;
};

export const PushNotificationProvider: FC<PropsWithChildren> = ({ children }) => {
  const { isAuthenticated } = useCurrentUserContext();
  // A refused session is on its way to /second-factor and asks the server nothing meanwhile.
  const { secondFactorRequired } = useAuthenticationContext();
  const { pathname } = useLocation();
  const platformOrigin = usePlatformOrigin();

  const [sessionState, setSessionState] = useState(defaultState);
  // The hub cleanup happens before provider logout, so a live session must not rebind push on this page.
  const cleaningHubPush =
    matchPath(AUTH_LOGOUT_PATH, pathname) && isOnHubSubdomain(platformOrigin ?? platformBaseAddress);
  const signedIn = isAuthenticated && !secondFactorRequired && !cleaningHubPush;

  // One element tree before and after sign-in: the session's push logic mounts beside the children, never around them, so the
  // routed app below is not remounted when the session resolves (spec 027 T034: a signing return captured before it was lost).
  return (
    <PushNotificationContext.Provider value={signedIn ? sessionState : defaultState}>
      {signedIn && <PushNotificationSession onState={setSessionState} />}
      {children}
    </PushNotificationContext.Provider>
  );
};
