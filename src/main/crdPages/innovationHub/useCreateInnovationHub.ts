import { useV2CreateHostedCatalogueMutation } from '@/core/apollo/generated-v2/apollo-hooks';
import { CatalogueType, HubSelectionMode } from '@/core/apollo/generated-v2/graphql-schema';
import type { CreateInnovationHubValues } from '@/crd/components/innovationHub/createInnovationHub.types';

type UseCreateInnovationHubArgs = {
  accountId: string | undefined;
  onCreated?: (id: string) => void;
};

export function useCreateInnovationHub({ accountId, onCreated }: UseCreateInnovationHubArgs) {
  const [createMutation, { loading: creating }] = useV2CreateHostedCatalogueMutation({
    refetchQueries: ['V2UserAccountTab', 'V2OrganizationAccountTab', 'AdminInnovationHubsList'],
  });

  const create = async ({ subdomain, name, tagline, description }: CreateInnovationHubValues) => {
    if (!accountId) throw new Error('Missing accountId — refusing to create Innovation Hub.');
    const result = await createMutation({
      variables: {
        input: {
          account: accountId,
          type: CatalogueType.InnovationHub,
          subdomain: subdomain.trim(),
          selection: { mode: HubSelectionMode.List },
          blueprint: {
            v: 1,
            root: 'catalogue',
            nodes: [
              {
                key: 'catalogue',
                type: 'innovation_hub',
                profile: { display_name: name.trim(), tagline: tagline.trim(), description },
              },
            ],
          },
        },
      },
    });
    const id = result.data?.createCatalogue.id;
    if (id) onCreated?.(id);
    return id;
  };

  return { create, creating };
}
