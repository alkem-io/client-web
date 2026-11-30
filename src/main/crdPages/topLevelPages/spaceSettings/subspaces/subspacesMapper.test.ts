import { describe, expect, test } from 'vitest';
import type { NativeSubspaceCardFragment } from '@/core/apollo/generated-v2/graphql-schema';
import { aboutFacetFixture } from '@/domain/common/visual/v2/aboutFacetFixture';
import { mapSortMode, mapSortModeToBackend, mapSubspaceToTile } from './subspacesMapper';

describe('mapSortMode / mapSortModeToBackend', () => {
  test('round-trips custom ↔ manual', () => {
    expect(mapSortMode({ sort_mode: 'custom' })).toBe('manual');
    expect(mapSortModeToBackend('manual')).toBe('custom');
    expect(mapSortModeToBackend(mapSortMode({ sort_mode: 'custom' }))).toBe('custom');
  });

  test('round-trips alphabetical ↔ alphabetical', () => {
    expect(mapSortMode({ sort_mode: 'alphabetical' })).toBe('alphabetical');
    expect(mapSortModeToBackend('alphabetical')).toBe('alphabetical');
    expect(mapSortModeToBackend(mapSortMode({ sort_mode: 'alphabetical' }))).toBe('alphabetical');
  });

  test('an absent sort_mode is the declared default, alphabetical', () => {
    expect(mapSortMode({})).toBe('alphabetical');
    expect(mapSortMode(null)).toBe('alphabetical');
  });
});

describe('mapSubspaceToTile', () => {
  test('maps the NativeSubspaceCard face onto the tile', () => {
    const card: NativeSubspaceCardFragment = {
      __typename: 'Space',
      id: 'child-1',
      url: '/space/child',
      status: 'ACTIVE',
      isContentPublic: true,
      pinned: true,
      tags: [],
      about: {
        ...aboutFacetFixture([
          { __typename: 'AboutFacet', namespace: 'profile', name: 'avatar', value: { file_id: 'avatar' } },
          { __typename: 'AboutFacet', namespace: 'profile', name: 'card', value: { file_id: 'card' } },
        ]),
        __typename: 'About',
        displayName: 'Child space',
        tagline: 'Tagline',
      },
      membership: null,
      can: { __typename: 'SpaceCan', read: true },
      leads: [],
    };
    expect(mapSubspaceToTile(card)).toMatchObject({
      id: 'child-1',
      name: 'Child space',
      description: 'Tagline',
      href: '/space/child',
      avatarUrl: '/api/files/avatar',
      bannerUrl: '/api/files/card',
      initials: 'CH',
      visibility: 'active',
      isPinned: true,
    });
  });
});
