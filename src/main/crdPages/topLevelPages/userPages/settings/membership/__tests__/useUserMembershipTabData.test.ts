import { act, renderHook } from '@testing-library/react';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { filterMemberships, type MembershipRow, mapUserMembershipData } from '../userMembershipMapper';

// ─── Native hook mocks ────────────────────────────────────────────────────

const mockUpdateUserSettings = vi.fn();
const mockLeave = vi.fn();

// The home space is written natively (core/user_settings home_space, merged into the current settings).
vi.mock('@/domain/community/userCurrent/native/useNativeUserSettings', async importOriginal => ({
  ...(await importOriginal<typeof import('@/domain/community/userCurrent/native/useNativeUserSettings')>()),
  useNativeUserSettingsWriter: () => ({ updateUserSettings: mockUpdateUserSettings }),
}));
// Leave is the native leave(resource, actor) (server membership.graphql:34).
vi.mock('@/core/apollo/generated-v2/apollo-hooks', () => ({
  NativeRouteResolutionDocument: {},
  useV2LeaveMutation: () => [mockLeave, { loading: false }],
}));
// The legacy client is never used by the tab.
vi.mock('@/core/apollo/generated/apollo-hooks', () => ({
  useRemoveRoleFromUserMutation: () => {
    throw new Error('Unserved mutation');
  },
  useSpaceContributionDetailsLazyQuery: () => {
    throw new Error('Unserved query');
  },
}));

import useUserMembershipTabData from '../useUserMembershipTabData';

// ─── Lifecycle ────────────────────────────────────────────────────────────

beforeEach(() => {
  mockUpdateUserSettings.mockReset().mockResolvedValue(undefined);
  mockLeave.mockReset().mockResolvedValue({ data: {} });
});

afterEach(() => vi.useRealTimers());

// ─── Mapper tests ────────────────────────────────────────────────────────

const facet = (slot: string, file: string) => [
  { __typename: 'AboutFacet', namespace: 'profile', name: slot, value: { file_id: file, alt: null } },
];
// One native User.memberships entry, as V2UserMembershipsTab returns it.
const membership = (
  id: string,
  depth: number,
  roles: string[],
  extra: { parent?: { id: string; parent?: { id: string } | null }; avatar?: string; leads?: unknown[] } = {}
) => ({
  __typename: 'SpaceMembership',
  roles,
  space: {
    __typename: 'Space',
    id,
    url: `/space/${id}`,
    depth,
    isContentPublic: true,
    about: {
      __typename: 'About',
      displayName: `Space ${id}`,
      tagline: null,
      avatar: extra.avatar ? facet('avatar', extra.avatar) : [],
      card: [],
    },
    parent: extra.parent ? { __typename: 'Space', parent: null, ...extra.parent } : null,
    leads: extra.leads ?? [],
  },
});
// The server lists memberships flat, in no grouping order: a subspace may come before its space.
const memberships = [
  membership('sub-a-2', 2, ['admin'], { parent: { id: 'sub-a-1', parent: { id: 'space-a' } } }),
  membership('space-a', 0, ['member'], {
    avatar: 'file-a',
    leads: [
      {
        __typename: 'User',
        id: 'u1',
        url: '/user/ada',
        about: { __typename: 'About', displayName: 'Ada Lovelace', avatar: facet('avatar', 'file-ada') },
      },
    ],
  }),
  membership('space-b', 0, ['admin']),
  membership('sub-a-1', 1, ['lead'], { parent: { id: 'space-a' } }),
];

// The native core/user_settings home_space.
const buildSettings = (overrides: Partial<{ spaceID: string; autoRedirect: boolean }> = {}) => ({
  id: overrides.spaceID,
  auto_redirect: overrides.autoRedirect ?? false,
});

describe('mapUserMembershipData', () => {
  it('groups each subspace under its top-level space, with type and role, from the flat native list', () => {
    const result = mapUserMembershipData(memberships as never, buildSettings(), undefined);

    expect(result.rows.map(row => [row.id, row.type, row.role])).toEqual([
      ['space-a', 'Space', 'Member'],
      ['sub-a-1', 'Subspace', 'Lead'],
      ['sub-a-2', 'Subspace', 'Admin'],
      ['space-b', 'Space', 'Admin'],
    ]);
    // Leave acts on each row's own space.
    expect(result.rows[2].spaceId).toBe('sub-a-2');
  });

  it("reads the card, url and leads from the membership's own space, no further read", () => {
    const result = mapUserMembershipData(memberships as never, buildSettings(), undefined);

    expect(result.rows[0]).toMatchObject({
      displayName: 'Space space-a',
      avatarUrl: '/api/files/file-a',
      spaceUrl: '/space/space-a',
    });
    expect(result.rows[0].leadUsers).toEqual([
      { id: 'u1', displayName: 'Ada Lovelace', avatarUrl: '/api/files/file-ada', profileUrl: '/user/ada' },
    ]);
    expect(result.rows[3].avatarUrl).toBeUndefined();
    expect(result.rows[3].leadUsers).toEqual([]);
  });

  it('offers the top-level spaces as home spaces, with canEnableAutoRedirect from the selected one', () => {
    const noHome = mapUserMembershipData(memberships as never, buildSettings(), undefined);
    expect(noHome.homeSpace.canEnableAutoRedirect).toBe(false);
    expect(noHome.homeSpace.options).toEqual([
      { value: 'space-a', label: 'Space space-a' },
      { value: 'space-b', label: 'Space space-b' },
    ]);

    const withHome = mapUserMembershipData(
      memberships as never,
      buildSettings({ spaceID: 'space-a', autoRedirect: true }),
      undefined
    );
    expect(withHome.homeSpace.selectedSpaceId).toBe('space-a');
    expect(withHome.homeSpace.canEnableAutoRedirect).toBe(true);
    expect(withHome.homeSpace.autoRedirect).toBe(true);
  });

  it("maps the viewer's pending applications (Viewer.pendingApplications)", () => {
    const pending = {
      viewer: {
        __typename: 'Viewer',
        id: 'viewer-1',
        pendingInvitations: [],
        pendingApplications: [
          {
            __typename: 'MembershipRequest',
            id: 'app-1',
            space: { __typename: 'Space', url: '/space/x', about: { displayName: 'X' } },
          },
        ],
      },
    };
    expect(mapUserMembershipData([] as never, buildSettings(), pending as never).pendingApplications).toEqual([
      { id: 'app-1', displayName: 'X', spaceUrl: '/space/x' },
    ]);
  });
});

describe('filterMemberships', () => {
  const baseRow = { color: '#000', spaceUrl: '', leadUsers: [] };
  const rows: MembershipRow[] = [
    { ...baseRow, id: 'a', spaceId: 'a', displayName: 'Garden Space', type: 'Space', role: 'Member' },
    { ...baseRow, id: 'b', spaceId: 'b', displayName: 'Admin Lab', type: 'Space', role: 'Admin' },
    { ...baseRow, id: 'c', spaceId: 'a', displayName: 'Garden Sub', type: 'Subspace', role: 'Lead' },
  ];

  it('search is case-insensitive substring match', () => {
    const r = filterMemberships(rows, 'garden', 'all');
    expect(r.map(x => x.id)).toEqual(['a', 'c']);
  });

  it('type filter narrows to Spaces or Subspaces', () => {
    expect(filterMemberships(rows, '', 'spaces')).toHaveLength(2);
    expect(filterMemberships(rows, '', 'subspaces')).toHaveLength(1);
  });

  it('returns the entire matching set (no pagination — the grid renders them all)', () => {
    const big: MembershipRow[] = Array.from({ length: 25 }).map((_, i) => ({
      ...rows[0],
      id: `r-${i}`,
      spaceId: `r-${i}`,
      displayName: `Row ${i}`,
    }));
    expect(filterMemberships(big, '', 'all')).toHaveLength(25);
  });
});

// ─── Hook tests ──────────────────────────────────────────────────────────

describe('useUserMembershipTabData — search / filter / clear', () => {
  it('search and filter changes update independently', () => {
    const { result } = renderHook(() => useUserMembershipTabData('user-1', true));

    act(() => {
      result.current.onSearchChange('garden');
    });
    expect(result.current.search).toBe('garden');

    act(() => {
      result.current.onFilterChange('subspaces');
    });
    expect(result.current.filter).toBe('subspaces');
    expect(result.current.search).toBe('garden');
  });

  it('onClearFilters resets both search and filter to defaults', () => {
    const { result } = renderHook(() => useUserMembershipTabData('user-1', true));
    act(() => {
      result.current.onSearchChange('garden');
      result.current.onFilterChange('spaces');
    });
    act(() => {
      result.current.onClearFilters();
    });
    expect(result.current.search).toBe('');
    expect(result.current.filter).toBe('all');
  });
});

describe('useUserMembershipTabData — Home Space mutations', () => {
  // The user's current core/user_settings, which every write carries.
  const current = {
    language: 'nl',
    home_space: { id: 'space-b', auto_redirect: false },
    dashboard: { activity_view: true },
  };
  const written = () => {
    expect(mockUpdateUserSettings).toHaveBeenCalledOnce();
    const [userId, update] = mockUpdateUserSettings.mock.calls[0];
    expect(userId).toBe('user-1');
    return update(current);
  };

  it('selecting a Home Space writes it natively and preserves autoRedirect and every other setting', async () => {
    const { result } = renderHook(() => useUserMembershipTabData('user-1', true));
    await act(async () => {
      await result.current.onSelectHomeSpace('space-a', true);
    });
    expect(written()).toEqual({
      language: 'nl',
      home_space: { id: 'space-a', auto_redirect: true },
      dashboard: { activity_view: true },
    });
  });

  it('clearing the Home Space auto-disables autoRedirect (parity with MUI)', async () => {
    const { result } = renderHook(() => useUserMembershipTabData('user-1', true));
    await act(async () => {
      await result.current.onSelectHomeSpace(null, true);
    });
    expect(written()).toEqual({
      language: 'nl',
      home_space: { id: null, auto_redirect: false },
      dashboard: { activity_view: true },
    });
  });

  it('toggling autoRedirect changes only that field, keeping the home space and every other setting', async () => {
    const { result } = renderHook(() => useUserMembershipTabData('user-1', true));
    await act(async () => {
      await result.current.onToggleAutoRedirect(true);
    });
    expect(written()).toEqual({
      language: 'nl',
      home_space: { id: 'space-b', auto_redirect: true },
      dashboard: { activity_view: true },
    });
  });

  it('a failed save rejects to the tab, which reports it, and clears the saving state', async () => {
    mockUpdateUserSettings.mockRejectedValueOnce(new Error('refused'));
    const { result } = renderHook(() => useUserMembershipTabData('user-1', true));
    await act(async () => {
      await expect(result.current.onToggleAutoRedirect(true)).rejects.toThrow('refused');
    });
    expect(result.current.homeSpaceSaving).toBe(false);
  });
});

describe('useUserMembershipTabData — Leave confirmation flow (Rule #9)', () => {
  it('cancel does NOT leave', () => {
    const { result } = renderHook(() => useUserMembershipTabData('user-1', true));
    act(() => {
      result.current.onRequestLeave({ membershipId: 'm1', spaceId: 'space-a', displayName: 'Garden' });
    });
    expect(result.current.pendingLeave?.spaceId).toBe('space-a');
    act(() => {
      result.current.onCancelLeave();
    });
    expect(result.current.pendingLeave).toBeNull();
    expect(mockLeave).not.toHaveBeenCalled();
  });

  it('confirm leaves the space itself (actor omitted, SELF_LEAVE) and refetches', async () => {
    const refetch = vi.fn().mockResolvedValue(undefined);
    const { result } = renderHook(() => useUserMembershipTabData('user-1', true, refetch));
    act(() => {
      result.current.onRequestLeave({ membershipId: 'm1', spaceId: 'sub-a-1', displayName: 'Garden Patch' });
    });
    await act(async () => {
      await result.current.onConfirmLeave();
    });
    expect(mockLeave).toHaveBeenCalledExactlyOnceWith({ variables: { resource: 'sub-a-1', actor: undefined } });
    expect(refetch).toHaveBeenCalled();
    expect(result.current.pendingLeave).toBeNull();
  });

  it('steps down from the chosen role for self without sending an actor', async () => {
    const { result } = renderHook(() => useUserMembershipTabData('user-1', true));
    act(() =>
      result.current.onRequestLeave({ membershipId: 'm', spaceId: 'space-l1', displayName: 'Subspace', role: 'lead' })
    );
    await act(() => result.current.onConfirmLeave());
    expect(mockLeave).toHaveBeenCalledWith({ variables: { resource: 'space-l1', role: 'lead', actor: undefined } });
  });

  it("an admin on another user's page removes that user (actor named, GRANT on it)", async () => {
    const { result } = renderHook(() => useUserMembershipTabData('user-1', false));
    act(() => {
      result.current.onRequestLeave({ membershipId: 'm1', spaceId: 'space-a', displayName: 'Garden' });
    });
    await act(async () => {
      await result.current.onConfirmLeave();
    });
    expect(mockLeave).toHaveBeenCalledExactlyOnceWith({ variables: { resource: 'space-a', actor: 'user-1' } });
  });

  it('a refused leave rejects to the tab, which reports it once', async () => {
    mockLeave.mockRejectedValueOnce(new Error('forbidden'));
    const { result } = renderHook(() => useUserMembershipTabData('user-1', true));
    act(() => {
      result.current.onRequestLeave({ membershipId: 'm1', spaceId: 'space-a', displayName: 'Garden' });
    });
    await act(async () => {
      await expect(result.current.onConfirmLeave()).rejects.toThrow('forbidden');
    });
  });
});
