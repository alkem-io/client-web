import { useNativePublicProfileHostedQuery } from '@/core/apollo/generated-v2/apollo-hooks';
import type { OrganizationHostedItemFragment } from '@/core/apollo/generated-v2/graphql-schema';
import { aboutImage } from '@/domain/common/visual/v2/aboutImage';

type HostedFace = Pick<OrganizationHostedItemFragment, 'id' | 'url' | 'about'>;

function toHostedItem(face: HostedFace) {
  return {
    id: face.id,
    profile: face.url
      ? {
          displayName: face.about?.displayName ?? '',
          tagline: face.about?.tagline,
          url: face.url,
          avatar: aboutImage(face.about, 'avatar'),
        }
      : undefined,
  };
}

export function usePublicProfileHosted(id: string | undefined, signedIn: boolean) {
  const { data, error, loading, refetch } = useNativePublicProfileHostedQuery({
    variables: { id: id ?? '' },
    skip: !id || !signedIn,
  });
  const node = data?.node;
  const hosted = node?.id === id && node && 'hosted' in node ? node.hosted : undefined;
  return {
    loading,
    unavailable: Boolean(error),
    refetch,
    resources: hosted
      ? {
          virtualContributors: hosted.agents.map(toHostedItem),
          innovationPacks: hosted.packs.map(toHostedItem),
          innovationHubs: hosted.homepages.map(toHostedItem),
        }
      : undefined,
  };
}
