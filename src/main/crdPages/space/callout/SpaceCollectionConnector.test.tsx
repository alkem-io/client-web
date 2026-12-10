import { render } from '@testing-library/react';
import { beforeEach, describe, expect, test, vi } from 'vitest';
import type { SpaceCardData } from '@/crd/components/space/SpaceCard';
import { SpaceCollectionConnector } from './SpaceCollectionConnector';

const mocks = vi.hoisted(() => ({
  post: undefined as unknown,
  rendered: [] as Array<{ subspaces: SpaceCardData[]; variant: string }>,
}));

vi.mock('@/core/routing/useNavigate', () => ({ default: () => vi.fn() }));
vi.mock('@/domain/collaboration/callout/useCalloutDetails/useCalloutDetails', () => ({
  useCachedPost: () => mocks.post,
}));
vi.mock('@/crd/components/callout/SpaceCollection/SpaceCollection', () => ({
  SpaceCollection: (props: { subspaces: SpaceCardData[]; variant: string }) => {
    mocks.rendered.push(props);
    return null;
  },
}));

const space = {
  id: 'space-1',
  url: '/space/alpha',
  pinned: false,
  status: 'ACTIVE',
  isContentPublic: true,
  tags: [],
  membership: null,
  about: {
    displayName: 'Alpha',
    tagline: 'TAG',
    description: 'WHAT',
    avatar: [],
    card: [],
    purpose: [{ namespace: 'core', name: 'purpose', value: { why: 'WHY', who: 'WHO' } }],
  },
  leads: [],
};

describe('SpaceCollectionConnector — card excerpts', () => {
  beforeEach(() => {
    mocks.rendered.length = 0;
    mocks.post = {
      contentKind: 'spaces',
      content: { __typename: 'SpacesContent', hasHiddenSpaces: false, spaces: [space] },
    };
  });

  const lastCard = () => mocks.rendered[mocks.rendered.length - 1].subspaces[0];

  test('an expanded post hands each card its What, Why and Who text with their visibility', () => {
    render(<SpaceCollectionConnector calloutId="post-1" cardVariant="expanded" selectionMode={undefined} />);

    expect(lastCard()).toMatchObject({
      description: 'TAG',
      what: 'WHAT',
      why: 'WHY',
      who: 'WHO',
      sectionVisibility: { what: true, why: true, who: true },
    });
  });

  test('a compact post leaves the excerpt fields unset', () => {
    render(<SpaceCollectionConnector calloutId="post-1" cardVariant="compact" selectionMode={undefined} />);

    const card = lastCard();
    expect(card.description).toBe('TAG');
    expect(card.what).toBeUndefined();
    expect(card.sectionVisibility).toBeUndefined();
  });
});
