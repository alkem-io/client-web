import type { NativePackAdminQuery, UpdateCatalogueInput } from '@/core/apollo/generated-v2/graphql-schema';
import type { InnovationPackFormValues } from '@/crd/components/innovationPack/types';
import { aboutImage } from '@/domain/common/visual/v2/aboutImage';

type NativePack = Extract<NonNullable<NativePackAdminQuery['node']>, { __typename?: 'InnovationPack' }>;

export type InnovationPackBasics = {
  id: string;
  displayName: string;
  description: string;
  avatarUrl?: string;
  tags: string[];
  url: string;
};

export type InnovationPackDetail = {
  id: string;
  providerName: string;
  formValues: InnovationPackFormValues;
};

export function mapNativePackToAdmin(pack: NativePack): { basics: InnovationPackBasics; detail: InnovationPackDetail } {
  const name = pack.about.displayName ?? '';
  const description = pack.about.description ?? '';
  const url = pack.url ?? '';
  const tags = pack.tags;
  return {
    basics: {
      id: pack.id,
      displayName: name,
      description,
      avatarUrl: aboutImage(pack.about, 'avatar')?.uri,
      tags,
      url,
    },
    detail: {
      id: pack.id,
      providerName: pack.host?.about?.displayName ?? '',
      formValues: {
        name,
        description,
        tags,
        references: (pack.links ?? [])
          .filter(link => link.role === 'reference')
          .map(link => ({ id: link.id, name: link.title ?? '', uri: link.uri, description: link.description ?? '' })),
        listedInStore: pack.listed ?? false,
        searchVisibility:
          pack.searchVisibility === 'PUBLIC' ? 'public' : pack.searchVisibility === 'HIDDEN' ? 'hidden' : 'account',
      },
    },
  };
}

export function toPackUpdate(id: string, values: InnovationPackFormValues): UpdateCatalogueInput {
  return {
    id,
    about: { displayName: values.name, description: values.description },
    listed: values.listedInStore,
    searchVisibility:
      values.searchVisibility === 'public' ? 'PUBLIC' : values.searchVisibility === 'hidden' ? 'HIDDEN' : 'ACCOUNT',
  };
}
