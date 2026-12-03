import { useMutation } from '@apollo/client';
import { useEffect } from 'react';
import { useV2SubscribePushMutation } from '@/core/apollo/generated-v2/apollo-hooks';
import { OWN_ERROR_HANDLING } from '@/core/apollo/graphqlLinks/ownErrorHandling';
import { isAppMode } from '@/core/appMode/isAppMode';
import { DEVICE_PUSH_SUBSCRIPTION_ID_KEY, DEVICE_PUSH_TOKEN_KEY } from '@/main/pushNotifications/constants';
import { ResetPushBadgeCountDocument } from '@/main/pushNotifications/devicePushTokenMutations';
import { getNativePushPlugin } from '@/main/pushNotifications/nativePushPlugin';

/**
 * The single owner of every native-registration log line. Without it an absent
 * `google-services.json`, a missing entitlement, an APNs refusal, an
 * uncompiled plugin and a failed bind are all indistinguishable from "push is
 * broken" on the page.
 */
const logNativePushFailure = (detail: string) => {
  console.error(`[native push] device registration failed: ${detail}`);
};

const logBadgeFailure = (error: unknown) => {
  console.error(`[native push] clearing the app badge failed: ${String(error)}`);
};

/**
 * SC-020 — captures the OS device token in app mode and binds it to the
 * signed-in user (P1 → P2).
 *
 * Mounted from `PushNotificationSession`, which only mounts while
 * `isAuthenticated` — so **mounting is the sign-in transition** and unmounting
 * is the sign-out one. There is deliberately no auth-flag effect and no
 * "is the user signed in?" check. Mount **once**: this effect requests OS
 * permission, so a second instance would re-prompt (and on iOS a decline is
 * permanent for the install). Accepted consequence, residual R-8.
 *
 * Exposes nothing. The captured token travels to the sign-out unbind through
 * `localStorage`, the way this module already persists `PUSH_SUBSCRIPTION_ID_KEY`.
 */
export const useNativePushRegistration = () => {
  // Bound from a native event, not a gesture; a failure is logged below. Native: the token is this device's endpoint
  // on the apns (iOS) or fcm (Android) transport (server push transports, app/notification_device.go).
  const [subscribePush] = useV2SubscribePushMutation();
  // A background call repeated on every return to the app must never raise a toast.
  const [resetPushBadgeCount] = useMutation(ResetPushBadgeCountDocument, {
    context: OWN_ERROR_HANDLING,
  });

  useEffect(() => {
    if (!isAppMode()) return;

    // `requestPermissions()` resolves on the OS dialog, which can outlive this
    // effect: PushNotificationSession unmounts the instant `isAuthenticated` turns false,
    // and on iOS that dialog can sit open indefinitely. `active` is the whole
    // teardown — it is what keeps a late grant from adding a listener, and a
    // late `registration` event from binding a token outside the session that
    // asked for the permission. Both checks below exist for those two windows.
    let active = true;

    const plugin = getNativePushPlugin();
    const getPlatform = window.Capacitor?.getPlatform;

    // In the app, yet the bridge exposed no PushNotifications proxy: the plugin
    // was never compiled into this build (`npx cap sync` not run, or the native
    // registration missing). Distinguishable from the browser case only here.
    if (!plugin || !getPlatform) {
      logNativePushFailure('the native bridge exposes no PushNotifications plugin');
      return;
    }

    // iOS only: on Android the plugin call would empty a tray that already clears itself.
    const clearBadge = () => {
      if (getPlatform() !== 'ios' || document.visibilityState !== 'visible') return;
      resetPushBadgeCount().catch(logBadgeFailure);
      plugin.removeAllDeliveredNotifications().catch(logBadgeFailure);
    };
    document.addEventListener('visibilitychange', clearBadge);

    plugin
      .requestPermissions()
      .then(status => {
        if (!active) return;
        // `PermissionStatus` is an OBJECT — compare the `receive` member. The
        // web-push leg next door compares a bare string because
        // `Notification.requestPermission()` resolves one; copying that shape
        // here would make the comparison always true and `register()` never run.
        if (status.receive !== 'granted') return;

        plugin.addListener('registrationError', error => logNativePushFailure(error.error));
        plugin.addListener('registration', token => {
          if (!active) return;
          // Persist first: the unbind on sign-out reads this key, and a rejected
          // bind must still leave a token the next provider mount can re-send
          // (the server's upsert is atomic, so re-registering is idempotent).
          localStorage.setItem(DEVICE_PUSH_TOKEN_KEY, token.value);
          subscribePush({
            variables: { transport: getPlatform() === 'ios' ? 'apns' : 'fcm', endpoint: token.value },
          })
            .then(result => {
              const id = result.data?.subscribePush.id;
              if (id) localStorage.setItem(DEVICE_PUSH_SUBSCRIPTION_ID_KEY, id);
            })
            .catch(error => logNativePushFailure(String(error)));
          // The cold-start trigger: the plugin rejects the clear until registration has run.
          clearBadge();
        });

        return plugin.register();
      })
      .catch(error => logNativePushFailure(String(error)));

    // No `plugin.removeAllListeners()` here: it is plugin-GLOBAL, so this hook's
    // sign-out would also remove `useNativePushTapRouting`'s tap listener, which
    // is mounted above the auth gate precisely so it survives sign-out. There is
    // no narrower removal (the `addListener` handle is unusable), and `active`
    // already covers everything the global call did — better, since that call is
    // async and an event could land while removal was in flight. Accepted
    // consequence: this hook's two listeners outlive their session, inert
    // (`registration` is `active`-guarded, a stale `registrationError` only logs
    // a still-accurate line).
    return () => {
      active = false;
      document.removeEventListener('visibilitychange', clearBadge);
    };
  }, [subscribePush, resetPushBadgeCount]);
};
