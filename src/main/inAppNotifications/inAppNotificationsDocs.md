### In-App Notifications Documentation

##### Current Architecture

The in-app notifications system is the native inbox:

- **Provider**: `NativeInboxProvider` (`native/NativeInboxProvider.tsx`), mounted in `root.tsx`, offers an inbox only to an authenticated actor of the native foundation
- **Data**: the `V2Inbox` query reads the viewer's unread counts and, once the panel has been opened, the first 10 notifications; `V2MarkInbox` marks notifications read, unread or archived
- **Panel**: a CRD `Dialog` with mark-all-read, settings and close buttons and one filter chip per `NotificationCategory`
- **Item title**: the translation `notifications.purposes.<type>`, followed by the display name of the notification's face when one is known
- **Live count**: `InAppNotificationCountSubscriber` subscribes to `NotificationsUnreadCount` when an inbox exists and the `Subscriptions` feature flag is on

##### Current Notification Types

- `SPACE_COLLABORATION_CALLOUT_PUBLISHED` - New post published in space
- `USER_MENTIONED` - User mentioned in comment
- `SPACE_ADMIN_COMMUNITY_NEW_MEMBER` - New member joined (admin view)
- `USER_SPACE_COMMUNITY_JOINED` - Welcome message for new members

##### End-to-end Local Setup

1. Start the notifications service
2. In notifications/lib run `pnpm link`
3. In notifications/service run `pnpm link @alkemio/notifications-lib`
4. In the server root run `pnpm link @alkemio/notifications-lib`
