import type { ApolloError } from '@apollo/client';
import { Bot, Building2, Globe, Layers, type LucideIcon, Shield, ShieldCheck, User, Volume2 } from 'lucide-react';
import { useTranslation } from 'react-i18next';
import { useUserSettingsQuery } from '@/core/apollo/generated/apollo-hooks';
import { AuthorizationPrivilege } from '@/core/apollo/generated/graphql-schema';
import { useApolloErrorHandler, useServerErrorMessage } from '@/core/apollo/hooks/useApolloErrorHandler';
import { isAppMode } from '@/core/appMode/isAppMode';
import { useNotification } from '@/core/ui/notifications/useNotification';
import type { SettingsSectionIconColor } from '@/crd/components/common/SettingsSection';
import {
  type SoundSettingKey,
  UserNotificationsTabView,
} from '@/crd/components/user/settings/UserNotificationsTabView';
import { useCurrentUserContext } from '@/domain/community/userCurrent/useCurrentUserContext';
import { usePushNotificationContext } from '@/main/pushNotifications/PushNotificationProvider';
import useUserPageRouteContext from '../../useUserPageRouteContext';
import type { NotificationGroupId } from './notificationPayloadBuilders';
import { extractServerSettings, mapUserNotifications, type NotificationPrivileges } from './userNotificationsMapper';
import useUserNotificationsTabData from './useUserNotificationsTabData';

/**
 * Integration page for the User Notifications tab. Wires:
 * - `useUserSettingsQuery` (server settings — un-overridden snapshot used by
 *   the payload builder).
 * - `usePushNotificationContext` (push availability + subscribe/unsubscribe
 *   for the master toggle).
 * - `useCurrentUserContext` (privileges that gate Space Admin / Platform
 *   Admin / Organization groups).
 * - `useUserNotificationsTabData` (optimistic-overrides + onToggle with
 *   hard-failure revert per FR-064 / Q5).
 *
 * On hard failure the hook re-throws and the global error handler reports
 * it, with the server's reason. The failed channel snaps back to the server
 * value because the override has already been cleared by the hook.
 */
const CrdUserNotificationsTab = () => {
  const { t } = useTranslation('crd-contributorSettings');
  const notify = useNotification();
  const serverErrorMessage = useServerErrorMessage();
  const handleError = useApolloErrorHandler();
  const { userId } = useUserPageRouteContext();
  const { platformPrivilegeWrapper } = useCurrentUserContext();

  const {
    isSupported: isPushSupported,
    isServerEnabled: isPushServerEnabled,
    permissionState: pushPermissionState,
    isSubscribed: isPushSubscribed,
    subscribe: pushSubscribe,
    unsubscribe: pushUnsubscribe,
    loading: pushLoading,
    requiresPWAMode,
    isPrivateBrowsing,
  } = usePushNotificationContext();

  const isPushAvailable =
    Boolean(isPushSupported) && Boolean(isPushServerEnabled) && !requiresPWAMode && !isPrivateBrowsing;

  const { data, loading } = useUserSettingsQuery({
    variables: { userID: userId ?? '' },
    skip: !userId,
    fetchPolicy: 'cache-and-network',
  });

  const serverSettings = extractServerSettings(data);

  const privileges: NotificationPrivileges = {
    // spec-clientweb-5 (2026-07-31): same re-anchoring as
    // `useCanEditSettings` — administering another user's notification
    // preferences is a user-record action, owned by PLATFORM_USERS_ADMIN.
    // T013 (Slice B): PLATFORM_ADMIN dropped — Users Admin owns it alone.
    isPlatformAdmin: [AuthorizationPrivilege.PlatformUsersAdmin].some(privilege =>
      Boolean(platformPrivilegeWrapper?.hasPlatformPrivilege(privilege))
    ),
    // canReceivePlatformAdminNotifications: the platform-admin switch group's own gate —
    // visibility equals recipiency by construction (the same privilege the recipients
    // service filters the five routed events on). Distinct from isPlatformAdmin, which
    // still gates the space-admin and organization groups below.
    canReceivePlatformAdminNotifications:
      platformPrivilegeWrapper?.hasPlatformPrivilege(AuthorizationPrivilege.ReceiveNotificationsAdmin) ?? false,
    isOrganizationAdmin:
      platformPrivilegeWrapper?.hasPlatformPrivilege(AuthorizationPrivilege.ReceiveNotificationsOrganizationAdmin) ??
      false,
    isSpaceAdmin:
      platformPrivilegeWrapper?.hasPlatformPrivilege(AuthorizationPrivilege.ReceiveNotificationsSpaceAdmin) ?? false,
    isSpaceLead:
      platformPrivilegeWrapper?.hasPlatformPrivilege(AuthorizationPrivilege.ReceiveNotificationsSpaceLead) ?? false,
  };

  const { overrides, onToggle, onToggleSound } = useUserNotificationsTabData({ userId, serverSettings });

  const { groups, soundGroup } = mapUserNotifications(serverSettings, overrides, privileges, t);

  const handleToggle = async (
    groupId: string,
    property: string,
    channel: 'inApp' | 'email' | 'push',
    next: boolean
  ) => {
    try {
      // The view passes the groupId as a plain string; cast to the union the
      // hook expects. The mapper produced these ids so they're guaranteed valid.
      await onToggle(groupId as Parameters<typeof onToggle>[0], property, channel, next);
    } catch (error) {
      // One message with the server's reason, as upstream's global error link shows it (#10654); the native client has no global error link.
      handleError(error as ApolloError);
    }
  };

  const handleToggleSound = async (property: SoundSettingKey, next: boolean) => {
    try {
      await onToggleSound(property, next);
    } catch (error) {
      // One message with the server's reason, as upstream's global error link shows it (#10654); the native client has no global error link.
      handleError(error as ApolloError);
    }
  };

  const handlePushMasterToggle = async () => {
    try {
      if (isPushSubscribed) {
        await pushUnsubscribe();
      } else {
        await pushSubscribe();
      }
    } catch (error) {
      notify(serverErrorMessage(error, t('user.notifications.push.error')), 'error');
    }
  };

  return (
    <UserNotificationsTabView
      loading={loading && !data}
      pushAvailable={isPushAvailable}
      pushSubscribed={Boolean(isPushSubscribed)}
      pushLoading={Boolean(pushLoading)}
      pushPermissionDenied={pushPermissionState === 'denied'}
      pushRequiresPwa={Boolean(requiresPWAMode)}
      appMode={isAppMode()}
      onPushMasterToggle={handlePushMasterToggle}
      groups={groups.map(group => withSectionIcon(group, group.groupId))}
      soundGroup={withSectionIcon(soundGroup, 'sound')}
      onToggle={handleToggle}
      onToggleSound={handleToggleSound}
    />
  );
};

// Section icon tile per group (spec 097 Session 2026-10-23).
const GROUP_ICON: Record<NotificationGroupId | 'sound', { icon: LucideIcon; color: SettingsSectionIconColor }> = {
  sound: { icon: Volume2, color: 'blue' },
  space: { icon: Layers, color: 'purple' },
  spaceAdmin: { icon: ShieldCheck, color: 'amber' },
  user: { icon: User, color: 'blue' },
  platform: { icon: Globe, color: 'green' },
  platformAdmin: { icon: Shield, color: 'rose' },
  organization: { icon: Building2, color: 'orange' },
  virtualContributor: { icon: Bot, color: 'green' },
};

const withSectionIcon = <T extends object>(group: T, groupId: NotificationGroupId | 'sound') => {
  const { icon: Icon, color } = GROUP_ICON[groupId];
  return { ...group, icon: <Icon className="size-4" />, iconColor: color };
};

export default CrdUserNotificationsTab;
