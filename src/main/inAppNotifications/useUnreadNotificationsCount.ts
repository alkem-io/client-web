import { useNativeInbox } from '@/main/inAppNotifications/native/NativeInboxProvider';

/**
 * Reads the current count of unread in-app (non-chat) notifications — the same
 * number the notification bell shows. On the native client that is the native
 * inbox's unread count (NativeInboxProvider, the native replacement of upstream's
 * in-app notifications count query); outside the inbox provider it is 0. Used by
 * the browser-tab badge (US5) and the dashboard.
 */
export const useUnreadNotificationsCount = (): number => useNativeInbox()?.unread ?? 0;
