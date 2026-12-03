import { useEffect } from 'react';
import { useTranslation } from 'react-i18next';
import { useNativeHubByIdQuery, useNativeHubSpacesQuery } from '@/core/apollo/generated-v2/apollo-hooks';
import { HubSelectionMode } from '@/core/apollo/generated-v2/graphql-schema';
import { pickColorFromId } from '@/crd/lib/pickColorFromId';
import { aboutImage } from '@/domain/common/visual/v2/aboutImage';
import { useConfig } from '@/domain/platform/config/useConfig';
import { mapLibraryPack } from '@/main/crdPages/innovationLibrary/innovationLibraryMapper';
import { nativeSpaceCard } from '@/main/crdPages/space/dataMappers/subspaceCardDataMapper';
import { buildMainDomainUrl, buildSettingsUrl, URL_SPACE_EXPLORER } from '@/main/routing/urlBuilders';

export const useInnovationHubHomeData = (id: string | undefined) => {
  const { data: result, loading, error } = useNativeHubByIdQuery({ variables: { id: id ?? '' }, skip: !id });
  const hub = result?.node?.__typename === 'InnovationHub' ? result.node : undefined;
  const visibility = hub?.selection?.mode === HubSelectionMode.Visibility;
  const status = hub?.selection?.statusFilter ?? undefined;
  const {
    data: visibleSpaces,
    loading: spacesLoading,
    fetchMore,
  } = useNativeHubSpacesQuery({
    variables: { status },
    skip: !visibility || status?.length === 0,
  });
  const next = visibleSpaces?.spaces.pageInfo;
  useEffect(() => {
    if (visibility && next?.hasNextPage && next.endCursor) {
      void fetchMore({ variables: { status, after: next.endCursor } }).catch(() => undefined);
    }
  }, [visibility, next?.hasNextPage, next?.endCursor, fetchMore, status]);

  const { locations } = useConfig();
  const { t } = useTranslation('crd-innovationHub');
  const curated = (hub?.curated ?? []).map(item => item.node);
  const spaces = visibility
    ? (visibleSpaces?.spaces.edges ?? []).map(({ node }) => nativeSpaceCard(node))
    : curated.flatMap(node => (node.__typename === 'Space' ? [nativeSpaceCard(node)] : []));
  const packs = curated.flatMap(node => (node.__typename === 'InnovationPack' ? [mapLibraryPack(node)] : []));
  const virtualContributors = curated.flatMap(node =>
    node.__typename === 'Agent'
      ? [
          {
            id: node.id,
            displayName: node.about?.displayName ?? '',
            description: node.about?.tagline ?? null,
            type: t('home.virtualContributorsSection.vcType'),
            href: node.url ?? undefined,
            avatarImageUrl: aboutImage(node.about, 'avatar')?.uri ?? null,
          },
        ]
      : []
  );
  const banner = aboutImage(hub?.about, 'banner');
  const data = hub && {
    name: hub.about.displayName ?? '',
    tagline: hub.about.tagline ?? '',
    description: hub.about.description ?? '',
    bannerImageUrl: banner?.uri,
    bannerColor: pickColorFromId(hub.id),
    bannerAlt: banner?.alternativeText ?? hub.about.displayName ?? '',
    settingsUrl: hub.can.update && hub.url ? buildSettingsUrl(hub.url) : undefined,
    allSpacesUrl: buildMainDomainUrl(URL_SPACE_EXPLORER, locations?.domain ?? ''),
  };
  return { data, spaces, packs, virtualContributors, hub, loading, spacesLoading, error };
};
