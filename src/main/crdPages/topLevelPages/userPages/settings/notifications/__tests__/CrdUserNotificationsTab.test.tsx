import { act, render, screen } from '@testing-library/react';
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
vi.mock('react-i18next', () => ({ useTranslation: () => ({ t: (key: string) => key, ready: true }) }));
vi.mock('@/core/apollo/hooks/useApolloErrorHandler', () => ({
  useApolloErrorHandler: () => vi.fn(),
  useServerErrorMessage: () => vi.fn(),
}));
vi.mock('@/core/ui/notifications/useNotification', () => ({ useNotification: () => vi.fn() }));
// The viewer as the native foundation serves it: only the privileges the server still has, and its platform roles.
const viewer = vi.hoisted(() => ({
  platformPrivileges: [] as string[],
  platformRoles: [] as string[],
  roles: undefined as
    | {
        memberships: { roles: string[]; space: { id: string } }[];
        organizations: { roles: string[]; organization: { id: string } }[];
      }
    | undefined,
  queryOptions: undefined as Record<string, unknown> | undefined,
}));
vi.mock('@/domain/community/userCurrent/useCurrentUserContext', () => ({
  useCurrentUserContext: () => ({
    isAuthenticated: true,
    platformRoles: viewer.platformRoles,
    platformPrivilegeWrapper: {
      hasPlatformPrivilege: (privilege: string) => viewer.platformPrivileges.includes(privilege),
    },
  }),
}));
vi.mock('@/core/apollo/generated-v2/apollo-hooks', async importOriginal => ({
  ...(await importOriginal<typeof import('@/core/apollo/generated-v2/apollo-hooks')>()),
  useNotificationGroupsViewerRolesQuery: (options: Record<string, unknown>) => {
    viewer.queryOptions = options;
    return {
      data: viewer.roles
        ? {
            viewer: {
              __typename: 'Viewer',
              id: 'viewer',
              actor: { __typename: 'User', id: 'viewer-user', ...viewer.roles },
            },
          }
        : undefined,
      loading: !viewer.roles,
    };
  },
}));
const previewSound = vi.hoisted(() => vi.fn());
vi.mock('@/core/sound/soundPlayer', async importOriginal => ({
  ...(await importOriginal<typeof import('@/core/sound/soundPlayer')>()),
  previewSound,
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
  viewer.platformPrivileges = [];
  viewer.platformRoles = [];
  viewer.roles = { memberships: [], organizations: [] };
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

describe('CrdUserNotificationsTab — role-based groups follow the viewer', () => {
  const ROLE_GROUPS = ['spaceAdmin', 'organization', 'platformAdmin'];
  const space = (...roles: string[]) => ({ roles, space: { id: `space-${roles.join('-')}` } });
  const organization = (...roles: string[]) => ({ roles, organization: { id: `org-${roles.join('-')}` } });

  const shownRoleGroups = () => {
    face.value = { settings: undefined, notificationPrefs: {}, loading: false, error: undefined };
    render(<CrdUserNotificationsTab />);
    return ((viewProps.value?.groups ?? []) as Group[])
      .map(group => group.groupId)
      .filter(groupId => ROLE_GROUPS.includes(groupId))
      .sort();
  };

  it('a plain member sees none of the role-based groups', () => {
    viewer.roles = { memberships: [space('member')], organizations: [organization('associate')] };
    expect(shownRoleGroups()).toEqual([]);
  });

  it.each([['admin'], ['lead']])('a space %s without platform privileges sees Space Admin', role => {
    viewer.roles = { memberships: [space('member'), space('member', role)], organizations: [] };
    expect(shownRoleGroups()).toEqual(['spaceAdmin']);
  });

  it('an organization admin sees Organisation', () => {
    viewer.roles = { memberships: [], organizations: [organization('associate', 'admin')] };
    expect(shownRoleGroups()).toEqual(['organization']);
  });

  it('an organization owner who is not admin does not see Organisation', () => {
    viewer.roles = { memberships: [], organizations: [organization('associate', 'owner')] };
    expect(shownRoleGroups()).toEqual([]);
  });

  it.each([['support'], ['license-manager'], ['roles-admin'], ['users-admin']])(
    'the %s platform role sees Platform Admin',
    role => {
      viewer.platformRoles = [role];
      expect(shownRoleGroups()).toContain('platformAdmin');
    }
  );

  it('another platform role does not see Platform Admin', () => {
    viewer.platformRoles = ['audit-reader', 'feature-beta-tester'];
    expect(shownRoleGroups()).toEqual([]);
  });

  it('a Platform Users Admin also sees Space Admin and Organisation', () => {
    viewer.platformRoles = ['users-admin'];
    viewer.platformPrivileges = ['PLATFORM_USERS_ADMIN'];
    expect(shownRoleGroups()).toEqual(['organization', 'platformAdmin', 'spaceAdmin']);
  });

  it('reads the roles from the server each time the tab opens, so a changed organization role shows', () => {
    shownRoleGroups();
    expect(viewer.queryOptions?.fetchPolicy).toBe('cache-and-network');
  });

  it('shows no role-based group while the roles load', () => {
    viewer.roles = undefined;
    expect(shownRoleGroups()).toEqual([]);
  });
});

describe('CrdUserNotificationsTab — the sound set', () => {
  beforeEach(() => {
    localStorage.clear();
    previewSound.mockClear();
    face.value = { settings: undefined, notificationPrefs: {}, loading: false, error: undefined };
  });

  it('shows Subtle when nothing is stored, and the stored set otherwise', () => {
    const { unmount } = render(<CrdUserNotificationsTab />);
    expect(viewProps.value?.soundSet).toBe('subtle');
    unmount();

    localStorage.setItem('alkemio.sound.set', 'clear');
    render(<CrdUserNotificationsTab />);
    expect(viewProps.value?.soundSet).toBe('clear');
  });

  it('keeps a changed set, shows it and plays one preview from it', () => {
    render(<CrdUserNotificationsTab />);
    const onSoundSetChange = viewProps.value?.onSoundSetChange as (soundSet: string) => void;

    act(() => onSoundSetChange('clear'));

    expect(localStorage.getItem('alkemio.sound.set')).toBe('clear');
    expect(viewProps.value?.soundSet).toBe('clear');
    expect(previewSound).toHaveBeenCalledTimes(1);
  });

  it('stays on Subtle when the choice cannot be stored', () => {
    const setItem = vi.spyOn(Storage.prototype, 'setItem').mockImplementation(() => {
      throw new Error('QuotaExceededError');
    });
    try {
      render(<CrdUserNotificationsTab />);
      const onSoundSetChange = viewProps.value?.onSoundSetChange as (soundSet: string) => void;

      act(() => onSoundSetChange('clear'));

      expect(viewProps.value?.soundSet).toBe('subtle');
    } finally {
      setItem.mockRestore();
    }
  });
});
