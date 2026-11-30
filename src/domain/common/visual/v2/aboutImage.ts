import type { AboutFacet } from '@/domain/space/about/aboutFacets';

export type ProfileImageSlot = 'avatar' | 'banner' | 'banner_wide' | 'card';
export type AboutImages = Partial<Record<ProfileImageSlot, readonly AboutFacet[]>>;

/** Profile slots carry file ids. The file endpoint applies the viewer's access by id. */
export function aboutImage(about: AboutImages | null | undefined, slot: ProfileImageSlot) {
  const value = about?.[slot]?.find(facet => facet.namespace === 'profile' && facet.name === slot)?.value;
  if (!value || typeof value !== 'object' || !('file_id' in value)) return undefined;
  const { file_id, alt, aspect_ratio } = value as { file_id?: unknown; alt?: unknown; aspect_ratio?: unknown };
  if (typeof file_id !== 'string' || !file_id) return undefined;
  return {
    id: file_id,
    uri: `/api/files/${encodeURIComponent(file_id)}`,
    alternativeText: typeof alt === 'string' ? alt : undefined,
    aspectRatio: typeof aspect_ratio === 'number' ? aspect_ratio : undefined,
  };
}
