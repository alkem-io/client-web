import type { ApolloError } from '@apollo/client';
import { Bot, Building2, Globe, Layers, type LucideIcon, Shield, ShieldCheck, User, Volume2 } from 'lucide-react';
import { useState } from 'react';
import { useTranslation } from 'react-i18next';
import { useNotificationGroupsViewerRolesQuery } from '@/core/apollo/generated-v2/apollo-hooks';
import { useApolloErrorHandler, useServerErrorMessage } from '@/core/apollo/hooks/useApolloErrorHandler';
import { isAppMode } from '@/core/appMode/isAppMode';
import { getSoundSet, previewSound, type SoundSet, setSoundSet } from '@/core/sound/soundPlayer';
import { useNotification } from '@/core/ui/notifications/useNotification';
import { ContentUnavailable } from '@/crd/components/common/ContentUnavailable';
import type { SettingsSectionIconColor } from '@/crd/components/common/SettingsSection';
import {
  type SoundSettingKey,
  UserNotificationsTabView,
} from '@/crd/components/user/settings/UserNotificationsTabView';
import { useNativeUserSettingsFace } from '@/domain/community/userCurrent/native/useNativeUserSettings';
import { useCurrentUserContext } from '@/domain/community/userCurrent/useCurrentUserContext';
import { usePushNotificationContext } from '@/main/pushNotifications/PushNotificationProvider';
import useUserPageRouteContext from '../../useUserPageRouteContext';
import { toNotificationSettings } from './nativeNotificationPrefs';
import { toNotificationPrivileges } from './notificationGroupPrivileges';
import type { NotificationGroupId } from './notificationPayloadBuilders';
import { mapUserNotifications } from './userNotificationsMapper';
import useUserNotificationsTabData from './useUserNotificationsTabData';

/**
 * Integration page for the User Notifications tab. Wires:
 * - `useNativeUserSettingsFace` (the native values: effective channels per purpose and the sounds of
 *   core/user_settings, mapped to the tab model by nativeNotificationPrefs; a refused read shows as unavailable).
 * - `usePushNotificationContext` (push availability + subscribe/unsubscribe
 *   for the master toggle).
 * - `useCurrentUserContext` and the viewer's space/organization roles (gate the
 *   Space Admin / Platform Admin / Organization groups).
 * - `useUserNotificationsTabData` (optimistic-overrides + onToggle with
 *   hard-failure revert per FR-064 / Q5).
 * - The sound set, kept in this browser by the sound player; a change plays one preview.
 *
 * On hard failure the hook re-throws and the tab reports it once, with the
 * server's reason (the native client has no global error link). The failed channel snaps back to the server
 * value because the override has already been cleared by the hook.
 */
const CrdUserNotificationsTab = () => {
  const { t } = useTranslation('crd-contributorSettings');
  const notify = useNotification();
  const serverErrorMessage = useServerErrorMessage();
  const handleError = useApolloErrorHandler();
  const { userId } = useUserPageRouteContext();
  const { platformPrivilegeWrapper, platformRoles, isAuthenticated } = useCurrentUserContext();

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

  // Native: the effective channels per purpose (Actor.notificationPrefs) and the sounds of core/user_settings; the
  // viewer's own from the foundation, another user's read for an admin. Upstream's UserSettings read is not served.
  const face = useNativeUserSettingsFace(userId);
  const serverSettings = face.notificationPrefs ? toNotificationSettings(face.notificationPrefs, face.settings) : {};
  // A refused or unreadable read shows as such, never as default switches.
  const unavailable = Boolean(face.error) || (Boolean(userId) && !face.loading && !face.notificationPrefs);

  // The viewer's own roles gate the role-based groups; they may appear once the roles have loaded. Read from the server
  // each time the tab opens: the foreground membership check covers space roles, not organization roles.
  const { data: viewerRoles } = useNotificationGroupsViewerRolesQuery({
    skip: !isAuthenticated,
    fetchPolicy: 'cache-and-network',
  });
  const privileges = toNotificationPrivileges({ platformPrivilegeWrapper, platformRoles, viewer: viewerRoles?.viewer });

  const { overrides, onToggle, onToggleSound } = useUserNotificationsTabData({ userId });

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

  const [soundSet, setSoundSetState] = useState(getSoundSet);

  const handleSoundSetChange = (next: SoundSet) => {
    setSoundSet(next);
    // Show what was kept, not what was asked for: with storage unavailable Subtle still plays.
    setSoundSetState(getSoundSet());
    previewSound('chat');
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

  if (unavailable) return <ContentUnavailable />;

  return (
    <UserNotificationsTabView
      loading={face.loading}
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
      soundSet={soundSet}
      onSoundSetChange={handleSoundSetChange}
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
