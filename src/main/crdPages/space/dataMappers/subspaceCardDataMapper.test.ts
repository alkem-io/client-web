import { describe, expect, test } from 'vitest';
import { SpaceSortMode, SpaceVisibility } from '@/core/apollo/generated/graphql-schema';
import { mapSubspacesToCardDataList, nativeSubspaceExcerpt } from './subspaceCardDataMapper';

const baseSubspace = {
  id: 'sub-1',
  visibility: SpaceVisibility.Active,
  about: {
    profile: {
      displayName: 'Alpha',
      tagline: 'TAG',
      description: 'WHAT',
      url: '/space/alpha',
      tagset: { tags: [] },
    },
    isContentPublic: true,
    why: 'WHY',
    who: 'WHO',
  },
  pinned: false,
};

describe('mapSubspacesToCardDataList — expanded-card excerpt fields', () => {
  test('description carries the tagline, what carries the About description — two distinct slots, never confused', () => {
    const [card] = mapSubspacesToCardDataList([baseSubspace], SpaceSortMode.Alphabetical);
    expect(card.description).toBe('TAG');
    expect(card.what).toBe('WHAT');
  });

  test('what, why and who all map through when present (the expanded query)', () => {
    const [card] = mapSubspacesToCardDataList([baseSubspace], SpaceSortMode.Alphabetical);
    expect(card.what).toBe('WHAT');
    expect(card.why).toBe('WHY');
    expect(card.who).toBe('WHO');
  });

  test('excerpt visibility is decided once by the mapper, mirroring what the card-safe renderer shows', () => {
    const [card] = mapSubspacesToCardDataList([baseSubspace], SpaceSortMode.Alphabetical);
    expect(card.sectionVisibility).toEqual({ what: true, why: true, who: true });

    const partial = {
      ...baseSubspace,
      about: { ...baseSubspace.about, why: '![only an image](x.png)', who: '' },
    };
    const [partialCard] = mapSubspacesToCardDataList([partial], SpaceSortMode.Alphabetical);
    expect(partialCard.sectionVisibility).toEqual({ what: true, why: false, who: false });
  });

  test('with compact-query data, what and who are undefined — but why still maps through harmlessly', () => {
    const compactShaped = {
      ...baseSubspace,
      about: {
        profile: { displayName: 'Alpha', tagline: 'TAG', url: '/space/alpha', tagset: { tags: [] } },
        isContentPublic: true,
        why: 'WHY', // the shared SubspaceCard fragment has always selected this
      },
    };
    const [card] = mapSubspacesToCardDataList([compactShaped], SpaceSortMode.Alphabetical);
    expect(card.what).toBeUndefined();
    expect(card.who).toBeUndefined();
    expect(card.why).toBe('WHY');
  });

  test('existing fields (name, avatar, tags, leads, status) are unchanged by this addition', () => {
    const [card] = mapSubspacesToCardDataList([baseSubspace], SpaceSortMode.Alphabetical);
    expect(card.name).toBe('Alpha');
    expect(card.href).toBe('/space/alpha');
    expect(card.status).toBe('active');
    expect(card.leads).toEqual([]);
  });
});

describe('nativeSubspaceExcerpt — expanded-card excerpt fields of a natively served space', () => {
  const purpose = [{ namespace: 'core', name: 'purpose', value: { why: 'WHY', who: 'WHO' } }];

  test('what is the About description; why and who come from the core purpose facet', () => {
    const excerpt = nativeSubspaceExcerpt({ description: 'WHAT', purpose });
    expect(excerpt.what).toBe('WHAT');
    expect(excerpt.why).toBe('WHY');
    expect(excerpt.who).toBe('WHO');
    expect(excerpt.sectionVisibility).toEqual({ what: true, why: true, who: true });
  });

  test('a section with nothing visible is hidden, so an all-empty space falls back to the compact card', () => {
    const partial = nativeSubspaceExcerpt({
      description: 'WHAT',
      purpose: [{ namespace: 'core', name: 'purpose', value: { why: '![only an image](x.png)', who: '' } }],
    });
    expect(partial.sectionVisibility).toEqual({ what: true, why: false, who: false });

    const empty = nativeSubspaceExcerpt({ description: null, purpose: [] });
    expect(empty.what).toBeUndefined();
    expect(empty.why).toBeUndefined();
    expect(empty.who).toBeUndefined();
    expect(empty.sectionVisibility).toEqual({ what: false, why: false, who: false });
  });
});
