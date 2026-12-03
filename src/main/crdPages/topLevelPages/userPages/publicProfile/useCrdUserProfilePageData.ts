import { SpaceStatus } from '@/core/apollo/generated-v2/graphql-schema';
import { useCurrentUserContext } from '@/domain/community/userCurrent/useCurrentUserContext';
import { usePublicProfileHosted } from '../../common/usePublicProfileHosted';
import useCanEditSettings from '../useCanEditSettings';
import useUserPageRouteContext from '../useUserPageRouteContext';

export const useCrdUserProfilePageData = () => {
  const route = useUserPageRouteContext(true);
  const { userId, nativeUser, loading } = route;
  const { isAuthenticated, loadingMe } = useCurrentUserContext();
  const { canEditSettings } = useCanEditSettings({ profileUserId: userId });
  const hosted = usePublicProfileHosted(userId, isAuthenticated);

  const memberships = nativeUser?.memberships?.filter(({ space }) => space.status !== SpaceStatus.Archived) ?? [];
  const organizations = nativeUser?.organizations?.map(item => item.organization) ?? [];

  return {
    ...route,
    isContactable: nativeUser?.can?.message ?? false,
    contactLoading: loading,
    canEditSettings,
    accountResources: hosted.resources,
    hostedUnavailable: hosted.unavailable,
    memberships,
    organizations,
    loading: {
      route: loading,
      userAccount: loading || loadingMe || hosted.loading,
      organizations: loading,
      memberships: loading,
    },
  };
};
