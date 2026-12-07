import { renderHook } from '@testing-library/react';
import { print } from 'graphql';
import { beforeEach, expect, it, vi } from 'vitest';
import { SpaceNavigationDocument } from '@/core/apollo/generated-v2/apollo-hooks';
import { useCrdCommunityUpdates } from './useCrdCommunityUpdates';

const { useSpaceNavigation, useNativeRoomTimeline } = vi.hoisted(() => ({
  useSpaceNavigation: vi.fn(),
  useNativeRoomTimeline: vi.fn(),
}));

vi.mock('@/domain/space/hooks/useSpacePage', () => ({ useSpaceNavigation }));
vi.mock('@/main/userMessaging/matrix/useNativeRoomTimeline', () => ({ useNativeRoomTimeline }));
vi.mock('@/main/userMessaging/matrix/useActorProfiles', () => ({ useActorProfiles: () => new Map() }));

beforeEach(() => {
  vi.clearAllMocks();
  useSpaceNavigation.mockReturnValue({
    tree: {
      edges: [
        { node: { id: 'post', entityType: 'post' } },
        { node: { id: 'comments', entityType: 'room', kind: 'COMMENTS', messageCount: 99 } },
        { node: { id: 'updates', entityType: 'room', kind: 'UPDATES', messageCount: 12 } },
      ],
    },
    loading: false,
  });
  useNativeRoomTimeline.mockReturnValue({ messages: [], loading: false });
});

it('takes the Updates room from the existing tree and opens its Matrix timeline', () => {
  const tree = print(SpaceNavigationDocument);
  expect(tree).toContain('types: ["space", "room"]');
  expect(tree).toContain('kinds: ["updates"]');
  expect(tree).toContain('kindTypes: ["room"]');
  expect(tree.match(/subtree\(/g)).toHaveLength(1);

  const { result, rerender } = renderHook(({ open }) => useCrdCommunityUpdates('space', false, open), {
    initialProps: { open: false },
  });
  expect(useSpaceNavigation).toHaveBeenCalledWith('space', undefined);
  expect(useNativeRoomTimeline).toHaveBeenCalledWith('updates', true);
  expect(result.current.roomId).toBe('updates');
  expect(result.current.total).toBe(12);
  rerender({ open: true });
  expect(useNativeRoomTimeline).toHaveBeenLastCalledWith('updates', false);
});

it('leaves the room unselected when the configured sidebar has no Updates widget', () => {
  renderHook(() => useCrdCommunityUpdates('space', true));
  expect(useSpaceNavigation).toHaveBeenCalledWith(undefined, undefined);
  expect(useNativeRoomTimeline).toHaveBeenCalledWith(undefined, true);
});

it('keeps an unavailable notice for a configured widget whose room is not served', () => {
  useSpaceNavigation.mockReturnValue({ tree: { edges: [] }, loading: false });
  const { result } = renderHook(() => useCrdCommunityUpdates('space'));
  expect(useNativeRoomTimeline).toHaveBeenCalledWith(undefined, true);
  expect(result.current.unavailable).toBe(true);
});
