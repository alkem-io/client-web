import { useV2CreateHostedCatalogueMutation } from '@/core/apollo/generated-v2/apollo-hooks';
import { CatalogueType } from '@/core/apollo/generated-v2/graphql-schema';
import type { CreateInnovationPackValues } from '@/crd/components/innovationPack/types';

export type CreatedInnovationPack = { id: string; url: string | undefined };

type UseCreateInnovationPackArgs = {
  accountId: string | undefined;
  onCreated?: (created: CreatedInnovationPack) => void;
};

export function useCreateInnovationPack({ accountId, onCreated }: UseCreateInnovationPackArgs) {
  const [createMutation, { loading: creating }] = useV2CreateHostedCatalogueMutation({
    refetchQueries: ['V2UserAccountTab', 'V2OrganizationAccountTab', 'AdminInnovationPacksList', 'InnovationLibrary'],
  });

  const create = async ({ name, description }: CreateInnovationPackValues) => {
    if (!accountId) throw new Error('Missing accountId — refusing to create Innovation Pack.');
    const result = await createMutation({
      variables: {
        input: {
          account: accountId,
          type: CatalogueType.InnovationPack,
          blueprint: {
            v: 1,
            root: 'catalogue',
            nodes: [{ key: 'catalogue', type: 'innovation_pack', profile: { display_name: name, description } }],
          },
        },
      },
    });
    const pack = result.data?.createCatalogue;
    if (pack?.__typename !== 'InnovationPack') return undefined;
    const created = { id: pack.id, url: pack.url ?? undefined };
    onCreated?.(created);
    return created;
  };

  return { create, creating };
}
