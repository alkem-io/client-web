import type { V2VcProfileQuery } from '@/core/apollo/generated-v2/graphql-schema';
import type { VcProfileFormValues } from '@/crd/components/virtualContributor/settings/VCProfileTabView.types';
import { aboutImage } from '@/domain/common/visual/v2/aboutImage';

export const vcProfileOf = (data: V2VcProfileQuery | undefined) => {
  const node = data?.node;
  return node?.entityType === 'virtual_contributor' && 'knowledgeDescription' in node ? node : undefined;
};

export const mapVirtualContributorToProfileFormValues = (
  vc: NonNullable<ReturnType<typeof vcProfileOf>>
): VcProfileFormValues => {
  const avatar = aboutImage(vc.about, 'avatar');
  return {
    profileId: vc.id,
    displayName: vc.about.displayName ?? '',
    tagline: vc.about.tagline ?? '',
    description: vc.about.description ?? '',
    keywords: { tags: vc.keywords },
    avatar: avatar
      ? { id: avatar.id, uri: avatar.uri, altText: avatar.alternativeText ?? null }
      : { id: '', uri: null, altText: null },
    references: vc.links.map(link => ({
      id: link.id,
      name: link.title ?? '',
      uri: link.uri,
      description: link.description ?? '',
    })),
  };
};
