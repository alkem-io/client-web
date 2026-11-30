import { render, screen } from '@testing-library/react';
import { beforeEach, describe, expect, it, vi } from 'vitest';

// The tab reads natively: Actor.notificationPrefs and core/user_settings (useNativeUserSettingsFace).
const face = vi.hoisted(() => ({
  value: { settings: undefined, notificationPrefs: undefined, loading: false, error: undefined } as {
    settings: Record<string, unknown> | undefined;
    notificationPrefs: Record<string, unknown> | undefined;
    loading: boolean;
    error: Error | undefined;
  },
}));
vi.mock('@/domain/community/userCurrent/native/useNativeUserSettings', async importOriginal => ({
  ...(await importOriginal<typeof import('@/domain/community/userCurrent/native/useNativeUserSettings')>()),
  useNativeUserSettingsFace: () => face.value,
  useNativeUserSettingsWriter: () => ({ updateNotificationPrefs: vi.fn(), updateUserSettings: vi.fn() }),
}));
// The legacy client is never used for the notification settings.
vi.mock('@/core/apollo/generated/apollo-hooks', () => ({
  useUserSettingsQuery: () => {
    throw new Error('Unserved query');
  },
}));
vi.mock('react-i18next', () => ({ useTranslation: () => ({ t: (key: string) => key, ready: true }) }));
vi.mock('@/core/apollo/hooks/useApolloErrorHandler', () => ({
  useApolloErrorHandler: () => vi.fn(),
  useServerErrorMessage: () => vi.fn(),
}));
vi.mock('@/core/ui/notifications/useNotification', () => ({ useNotification: () => vi.fn() }));
vi.mock('@/domain/community/userCurrent/useCurrentUserContext', () => ({
  useCurrentUserContext: () => ({ platformPrivilegeWrapper: { hasPlatformPrivilege: () => false } }),
}));
vi.mock('@/main/pushNotifications/PushNotificationProvider', () => ({ usePushNotificationContext: () => ({}) }));
vi.mock('../../../useUserPageRouteContext', () => ({ default: () => ({ userId: 'user-1' }) }));
const viewProps = vi.hoisted(() => ({ value: undefined as Record<string, unknown> | undefined }));
vi.mock('@/crd/components/user/settings/UserNotificationsTabView', () => ({
  UserNotificationsTabView: (props: Record<string, unknown>) => {
    viewProps.value = props;
    return <div data-testid="notifications-view" />;
  },
}));

import CrdUserNotificationsTab from '../CrdUserNotificationsTab';

type Group = { groupId: string; rows: { property: string; channels: Record<string, boolean> }[] };
type SoundGroup = { rows: { property: string; enabled: boolean }[] };

beforeEach(() => {
  viewProps.value = undefined;
});

describe('CrdUserNotificationsTab — native read', () => {
  it('shows the stored channels and sounds from the native values', () => {
    face.value = {
      settings: { notification_sounds: { chat_message: false, in_app: true } },
      notificationPrefs: { space_communication_updates: { inapp: true, email: false, push: true } },
      loading: false,
      error: undefined,
    };
    render(<CrdUserNotificationsTab />);

    const groups = viewProps.value?.groups as Group[];
    const space = groups.find(group => group.groupId === 'space');
    expect(space?.rows.find(row => row.property === 'communicationUpdates')?.channels).toEqual({
      inApp: true,
      email: false,
      push: true,
    });
    const sound = viewProps.value?.soundGroup as SoundGroup;
    expect(sound.rows.find(row => row.property === 'chatMessage')?.enabled).toBe(false);
  });

  it.each([
    ['refused', { error: new Error('forbidden'), notificationPrefs: undefined }],
    ['unreadable', { error: undefined, notificationPrefs: undefined }],
  ])('a %s read shows as unavailable, never as default switches', (_kind, read) => {
    face.value = { settings: undefined, loading: false, ...read };
    render(<CrdUserNotificationsTab />);

    expect(screen.queryByTestId('notifications-view')).not.toBeInTheDocument();
    expect(screen.getByText('tabs.unavailable')).toBeInTheDocument();
  });
});
