import type { InnovationHubHomeInnovationHubFragment } from '@/core/apollo/generated/graphql-schema';
import type {
  InnovationLibraryTemplateCardFragment,
  NativeInnovationPackCardFragment,
} from '@/core/apollo/generated-v2/graphql-schema';
import type { InnovationPackCardData } from '@/crd/components/innovationPack/types';
import type { TemplateCardData } from '@/crd/components/templates/types';
import { pickColorFromId } from '@/crd/lib/pickColorFromId';
import { aboutImage } from '@/domain/common/visual/v2/aboutImage';
import { mapClassificationFacets } from '@/domain/space/about/aboutFacets';
import { mapNativeTemplateCard } from '@/main/crdPages/templates/settingsTemplates/settingsTemplateMappers';
import { mapSpaceTemplateCard } from '@/main/crdPages/templates/spaceTemplates/spaceTemplateMappers';

type GqlLibraryPack = NonNullable<InnovationHubHomeInnovationHubFragment['innovationPackListFilter']>[number];

/** Structural parameter type so any pack selection carrying the templatesSet counts can reuse the sum. */
export type PackWithTemplateCounts = {
  templatesSet?: {
    calloutTemplatesCount?: number;
    spaceTemplatesCount?: number;
    communityGuidelinesTemplatesCount?: number;
    postTemplatesCount?: number;
    whiteboardTemplatesCount?: number;
  };
};

/** Sum of `templatesSet.*Count` (the InnovationLibrary query exposes counts, not full template lists). */
export function packTemplateCount(pack: PackWithTemplateCounts): number {
  const ts = pack.templatesSet;
  if (!ts) return 0;
  return (
    (ts.calloutTemplatesCount ?? 0) +
    (ts.spaceTemplatesCount ?? 0) +
    (ts.communityGuidelinesTemplatesCount ?? 0) +
    (ts.postTemplatesCount ?? 0) +
    (ts.whiteboardTemplatesCount ?? 0)
  );
}

export function mapPackToInnovationPackCardData(pack: GqlLibraryPack): InnovationPackCardData {
  const profile = pack.profile;
  const provider = pack.provider;
  return {
    id: pack.id,
    name: profile.displayName,
    description: profile.description ?? '',
    tags: profile.tagset?.tags ?? [],
    // The library query doesn't fetch a banner visual on the pack — the card renders the colour gradient.
    bannerUrl: undefined,
    color: pickColorFromId(pack.id),
    templateCount: packTemplateCount(pack),
    url: profile.url,
    providerName: provider?.profile?.displayName,
    providerAvatarUrl: provider?.profile?.avatar?.uri || undefined,
    providerUrl: provider?.profile?.url,
  };
}

export function mapLibraryTemplate(template: InnovationLibraryTemplateCardFragment): TemplateCardData {
  const pack = template.scope.__typename === 'InnovationPack' ? template.scope : undefined;
  const providerName = template.provider?.about?.displayName;
  const ownerLabel = providerName ?? pack?.about.displayName ?? undefined;
  const card =
    template.kind === 'SPACE'
      ? mapSpaceTemplateCard(template, ownerLabel)
      : mapNativeTemplateCard(template, template.kind, ownerLabel);
  const classification =
    template.kind === 'CLASSIFICATION' ? mapClassificationFacets(template.about.classification)[0] : undefined;
  return {
    ...card,
    ownerUrl: (providerName ? template.provider?.url : pack?.url) ?? undefined,
    classification: classification && {
      cardinality: classification.cardinality,
      valueLabels: classification.values.map(value => value.label),
    },
  };
}

export function mapLibraryPack(pack: NativeInnovationPackCardFragment): InnovationPackCardData {
  return {
    id: pack.id,
    name: pack.about.displayName ?? '',
    description: pack.about.description ?? '',
    tags: pack.tags,
    color: pickColorFromId(pack.id),
    templateCount: pack.templateCount ?? undefined,
    url: pack.url ?? undefined,
    providerName: pack.host?.about?.displayName ?? undefined,
    providerAvatarUrl: aboutImage(pack.host?.about, 'avatar')?.uri,
    providerUrl: pack.host?.url ?? undefined,
  };
}
