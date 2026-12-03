import { useTranslation } from 'react-i18next';
import { toast } from 'sonner';
import type { NativeHubDetailsFragment } from '@/core/apollo/generated-v2/graphql-schema';
import { useHubCuratedGroup } from '@/domain/innovationHub/InnovationHubsSettings/useHubCuratedGroup';
import type { HubSpacesTableRow } from '../dataMappers/mapInnovationHubSpaceToTableRow';

export const useHubSpacesTabData = (hub: NativeHubDetailsFragment | undefined, refetch: () => Promise<unknown>) => {
  const { t } = useTranslation('crd-innovationHub');
  const { group, ...actions } = useHubCuratedGroup(hub, refetch, 'Space', change =>
    toast.success(t(`settings.spaces.toast.${change}`))
  );
  const rows = group.map<HubSpacesTableRow>(space => {
    const visibility =
      space.status === 'DEMO'
        ? 'demo'
        : space.status === 'INACTIVE'
          ? 'inactive'
          : space.status === 'ARCHIVED'
            ? 'archived'
            : 'active';
    return {
      id: space.id,
      name: space.about.displayName ?? '',
      visibility,
      visibilityLabel: t(`settings.spaces.visibility.${visibility}`),
      hostAccount: space.host?.about?.displayName ?? '—',
      spaceUrl: space.url ?? '',
    };
  });
  return { rows, ...actions };
};
