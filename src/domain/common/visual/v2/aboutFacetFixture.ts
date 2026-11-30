import type { AboutFacet } from '@/domain/space/about/aboutFacets';
import type { ProfileImageSlot } from './aboutImage';

/** The aliased profile facets and core facets returned by the native About reads. */
export function aboutFacetFixture(entries: readonly (AboutFacet & { __typename?: string })[] = []) {
  const facets = entries.map(entry => ({ ...entry, __typename: 'AboutFacet' as const }));
  const image = (slot: ProfileImageSlot) =>
    facets.filter(facet => facet.namespace === 'profile' && facet.name === slot);
  return {
    avatar: image('avatar'),
    banner: image('banner'),
    banner_wide: image('banner_wide'),
    card: image('card'),
    facets: facets.filter(facet => facet.namespace !== 'profile'),
  };
}
