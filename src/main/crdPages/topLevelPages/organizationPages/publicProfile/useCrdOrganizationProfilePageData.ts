import { useApolloErrorHandler } from '@/core/apollo/hooks/useApolloErrorHandler';
import { useOrganizationContext } from '@/domain/community/organization/hooks/useOrganizationContext';
import { useCurrentUserContext } from '@/domain/community/userCurrent/useCurrentUserContext';
import { facetLinks } from '@/domain/space/about/aboutFacets';
import { usePublicProfileHosted } from '../../common/usePublicProfileHosted';

export const useCrdOrganizationProfilePageData = () => {
  const { native: org, loading, unavailable, refresh, canReadUsers } = useOrganizationContext();
  const { isAuthenticated, loadingMe, nativePlatformPrivileges } = useCurrentUserContext();
  const report = useApolloErrorHandler();
  const hosted = usePublicProfileHosted(org?.id, isAuthenticated);
  const references = facetLinks(org?.about.references).map(reference => ({
    id: reference.id,
    name: reference.title ?? '',
    uri: reference.uri,
    description: reference.description,
  }));
  if (org?.website) references.push({ id: '_website', name: 'website', uri: org.website, description: undefined });
  if (org?.contactEmail) {
    references.push({ id: '_email', name: 'email', uri: org.contactEmail, description: undefined });
  }

  return {
    org,
    isAuthenticated,
    loadingMe,
    canKeepOrganizationData: nativePlatformPrivileges?.includes('PLATFORM_USERS_ADMIN') ?? false,
    references,
    accountResources: hosted.resources,
    hostedUnavailable: hosted.unavailable,
    unavailable,
    canReadUsers: canReadUsers || org?.associates != null,
    loading: { context: loading, account: loadingMe || hosted.loading },
    refreshOrganization: () => {
      refresh?.();
      if (org && isAuthenticated) void hosted.refetch().catch(report);
    },
  };
};
