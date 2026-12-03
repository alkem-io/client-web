import { useTranslation } from 'react-i18next';
import { toast } from 'sonner';
import type { NativeHubDetailsFragment } from '@/core/apollo/generated-v2/graphql-schema';
import type { HubVirtualContributorsTableRow } from '@/crd/components/innovationHub/InnovationHubVirtualContributorsTab';
import { useHubCuratedGroup } from '@/domain/innovationHub/InnovationHubsSettings/useHubCuratedGroup';

export const useHubVirtualContributorsTabData = (
  hub: NativeHubDetailsFragment | undefined,
  refetch: () => Promise<unknown>
) => {
  const { t } = useTranslation('crd-innovationHub');
  const { group, ...actions } = useHubCuratedGroup(hub, refetch, 'Agent', change =>
    toast.success(t(`settings.virtualContributors.toast.${change}`))
  );
  const rows = group.map<HubVirtualContributorsTableRow>(agent => ({
    id: agent.id,
    name: agent.about.displayName ?? '—',
    provider: agent.account?.host?.about?.displayName ?? '—',
    virtualContributorUrl: agent.url ?? '',
  }));
  return { rows, ...actions };
};
