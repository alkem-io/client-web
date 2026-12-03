import { useTranslation } from 'react-i18next';
import { toast } from 'sonner';
import type { NativeHubDetailsFragment } from '@/core/apollo/generated-v2/graphql-schema';
import type { HubPacksTableRow } from '@/crd/components/innovationHub/InnovationHubPacksTab';
import { useHubCuratedGroup } from '@/domain/innovationHub/InnovationHubsSettings/useHubCuratedGroup';

export const useHubPacksTabData = (hub: NativeHubDetailsFragment | undefined, refetch: () => Promise<unknown>) => {
  const { t } = useTranslation('crd-innovationHub');
  const { group, ...actions } = useHubCuratedGroup(hub, refetch, 'InnovationPack', change =>
    toast.success(t(`settings.packs.toast.${change}`))
  );
  const rows = group.map<HubPacksTableRow>(pack => ({
    id: pack.id,
    name: pack.about.displayName ?? '',
    templateCount: pack.templateCount ?? 0,
    provider: pack.host?.about?.displayName ?? '—',
    packUrl: pack.url ?? '',
  }));
  return { rows, ...actions };
};
