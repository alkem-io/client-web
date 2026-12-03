import { TagsetType } from '@/core/apollo/generated/graphql-schema';
import { useNativeUserPageFaceQuery } from '@/core/apollo/generated-v2/apollo-hooks';
import type { LocationModel } from '@/domain/common/location/LocationModel';
import { aboutImage } from '@/domain/common/visual/v2/aboutImage';
import type { UserModel } from '@/domain/community/user/models/UserModel';
import useUserRouteContext from '@/domain/community/user/routing/useUserRouteContext';
import { useCurrentUserContext } from '@/domain/community/userCurrent/useCurrentUserContext';
import { facetLinks } from '@/domain/space/about/aboutFacets';

type ChoiceFacet = {
  choiceSet?: { values: { id: string; value: string }[] };
  selected?: string[];
};

const useUserPageRouteContext = (details = false) => {
  const { userId, loading: routeLoading, getProfileUrl, isOnMeRoute } = useUserRouteContext();
  const { userModel: currentUser, loading: currentUserLoading } = useCurrentUserContext();
  const useViewerFace = isOnMeRoute && !details;
  const { data, loading, error } = useNativeUserPageFaceQuery({
    variables: { id: userId ?? '', details },
    skip: !userId || useViewerFace,
  });
  if (error) throw error;

  const node = data?.node;
  const user = node?.id === userId && node && 'about' in node ? node : undefined;
  const about = user?.about;
  const location = about?.location as Pick<LocationModel, 'city' | 'country'> | null | undefined;
  const userModel: UserModel | undefined = useViewerFace
    ? currentUser
    : user && {
        id: user.id,
        profile: {
          displayName: user.about.displayName ?? '',
          url: user.url ?? undefined,
          avatar: aboutImage(user.about, 'avatar'),
          tagline: user.about.tagline ?? undefined,
          description: user.about.description ?? undefined,
          location: location ? { id: user.id, ...location } : undefined,
          tagsets: ['keywords', 'skills'].map(name => {
            const facet = user.about.core?.find(facet => facet.name === name)?.value as ChoiceFacet | null;
            const labels = new Map(facet?.choiceSet?.values.map(choice => [choice.id, choice.value]));
            const tags = facet?.selected?.flatMap(id => labels.get(id) ?? []) ?? [];
            return { id: name, name, tags, allowedValues: [], type: TagsetType.Freeform };
          }),
          references: facetLinks(user.about.core).map(link => ({
            id: link.id,
            name: link.title ?? link.role ?? '',
            uri: link.uri,
            description: link.description ?? undefined,
          })),
        },
      };

  const profileUrl = userModel?.profile?.url ?? '';

  return {
    userId,
    userModel,
    nativeUser: user,
    profileUrl: getProfileUrl(profileUrl),
    currentUserId: currentUser?.id ?? null,
    loading: routeLoading || loading || currentUserLoading,
  };
};

export default useUserPageRouteContext;
