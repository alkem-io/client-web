import { useEffect, useRef } from 'react';
import { PlatformFeatureFlagName, type UserDetailsFragment } from '@/core/apollo/generated/graphql-schema';
import { useNotificationsUnreadCountSubscription } from '@/core/apollo/generated-v2/apollo-hooks';
import { useApolloErrorHandler } from '@/core/apollo/hooks/useApolloErrorHandler';
import { playSound } from '@/core/sound/soundPlayer';
import { useCurrentUserContext } from '@/domain/community/userCurrent/useCurrentUserContext';
import { useConfig } from '@/domain/platform/config/useConfig';
import { useNativeInbox } from '@/main/inAppNotifications/native/NativeInboxProvider';
import { shouldPlayNotificationSound } from './shouldPlayNotificationSound';

export const InAppNotificationCountSubscriber = () => {
  // The native inbox replaces upstream's InAppNotificationsProvider: it is there for a signed-in actor only. As
  // useSubscribeToMore, nothing subscribes while the platform's Subscriptions flag is off.
  const inbox = useNativeInbox();
  const { isFeatureEnabled } = useConfig();
  const isEnabled = !!inbox && isFeatureEnabled(PlatformFeatureFlagName.Subscriptions);
  const handleError = useApolloErrorHandler();
  const { userModel } = useCurrentUserContext();

  // Read through refs: onData is memoized by the React Compiler, so values it
  // reads must not be captured by a stale closure.
  const previousCountRef = useRef<number | null>(null);
  const soundEnabled =
    (userModel as UserDetailsFragment | undefined)?.settings?.notification?.sound?.inAppNotification ?? true;
  const soundEnabledRef = useRef(soundEnabled);

  // Sync refs after commit rather than during render (React 19 concurrency
  // hygiene). onData reads the committed values.
  //
  // This component never unmounts, so the ref outlives a skipped subscription.
  // Clear previousCountRef while disabled so the first count of the next enabled
  // session is treated as "first observed" (never sounds) instead of being
  // compared against a stale count from a previous session — which would either
  // ding spuriously or, if the stale count was higher, silence every genuinely
  // new notification until the count climbed back past it. The subscription is
  // skipped while disabled, so onData never fires before this clear commits.
  useEffect(() => {
    soundEnabledRef.current = soundEnabled;
    if (!isEnabled) {
      previousCountRef.current = null;
    }
  }, [soundEnabled, isEnabled]);

  useNotificationsUnreadCountSubscription({
    skip: !isEnabled,
    onData: ({ data: subscriptionData }) => {
      const { data, error } = subscriptionData;

      if (error) {
        return handleError(error);
      }

      if (!data) {
        return;
      }

      const { notificationsUnreadCount } = data;

      // Play the notification sound on a strict increase only (US2). This adds
      // no new subscription — it reuses the already-global count subscriber.
      if (shouldPlayNotificationSound(previousCountRef.current, notificationsUnreadCount, soundEnabledRef.current)) {
        playSound('notification');
      }
      previousCountRef.current = notificationsUnreadCount;

      // The bell, its tab dots and an open list follow the native inbox read (upstream updated its count query).
      inbox?.refresh();
    },
  });

  return null;
};
