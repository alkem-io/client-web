import { useApolloClient } from '@apollo/client';
import {
  OrganizationHostedResourcesDocument,
  OrganizationInfoDocument,
  useOrganizationHostedResourcesQuery,
} from '@/core/apollo/generated/apollo-hooks';
import type { OrganizationHostedItemFragment } from '@/core/apollo/generated-v2/graphql-schema';
import { OWN_ERROR_HANDLING } from '@/core/apollo/graphqlLinks/ownErrorHandling';
import { aboutImage } from '@/domain/common/visual/v2/aboutImage';
import { useOrganizationContext } from '@/domain/community/organization/hooks/useOrganizationContext';
import useOrganizationProvider from '@/domain/community/organization/useOrganization/useOrganization';
import { useCurrentUserContext } from '@/domain/community/userCurrent/useCurrentUserContext';
import { facetLinks } from '@/domain/space/about/aboutFacets';

type HostedFace = Pick<OrganizationHostedItemFragment, 'id' | 'url' | 'about'>;

const toHostedItem = (face: HostedFace) => ({
  id: face.id,
  profile: face.url
    ? {
        displayName: face.about?.displayName ?? '',
        tagline: face.about?.tagline ?? undefined,
        url: face.url,
        avatar: aboutImage(face.about, 'avatar'),
      }
    : undefined,
});

/**
 * Container hook for the Organization public-profile page — bundles every
 * Apollo / domain hook the page relies on into a single typed view-model so
 * the page component stays purely declarative (CLAUDE.md: "Keep Apollo-related
 * hooks in Containers/hooks, not directly in Pages").
 *
 * Returns the resolved organization context + provider data, the org's hosted
 * resources as the server scoped them for the current viewer (not fetched for
 * guests), the viewer's auth state (`isAuthenticated`, `loadingMe`), and
 * per-region loading flags, plus `refreshOrganization` for after a membership
 * change. The page reads from the returned view model and
 * never touches Apollo or the domain hooks directly.
 */
export const useCrdOrganizationProfilePageData = () => {
  const context = useOrganizationContext();
  const { organization, loading: contextLoading, unavailable } = context;
  const provided = useOrganizationProvider();
  const { isAuthenticated, loadingMe } = useCurrentUserContext();
  const org = context.native;
  const references = facetLinks(org?.about.references).map(reference => ({
    id: reference.id,
    name: reference.title ?? '',
    uri: reference.uri,
    description: reference.description,
  }));
  if (org?.website) references.push({ id: '_website', name: 'website', uri: org.website, description: undefined });

  // A failed read only hides the Other Resources tab, so it opts out of the
  // global error toast.
  const { data, loading: loadingHosted } = useOrganizationHostedResourcesQuery({
    // Keyed on the native organization id, so it does not wait on (or fall with) the OrganizationInfo read.
    variables: { organizationId: org?.id ?? organization?.id ?? '' },
    skip: !(org?.id ?? organization?.id) || !isAuthenticated,
    context: OWN_ERROR_HANDLING,
  });
  // The native organization face's hosted resources when served, else upstream's hosted-resources read.
  const hosted = org?.hosted;
  const accountResources = hosted
    ? {
        virtualContributors: hosted.agents.map(toHostedItem),
        innovationPacks: hosted.packs.map(toHostedItem),
        innovationHubs: hosted.homepages.map(toHostedItem),
      }
    : (data?.lookup.organization?.hostedResources ?? undefined);

  const apolloClient = useApolloClient();
  // Hosted resources too: becoming an associate can widen the viewer-scoped
  // list, and the cached result would otherwise keep the pre-membership one.
  const refreshOrganization = () => {
    context.refresh?.();
    void apolloClient.refetchQueries({ include: [OrganizationInfoDocument, OrganizationHostedResourcesDocument] });
  };

  return {
    org,
    organization,
    provided,
    isAuthenticated,
    loadingMe,
    references,
    accountResources,
    unavailable,
    canReadUsers: context.canReadUsers,
    loading: {
      context: contextLoading,
      provider: provided.loading,
      // The query stays skipped until auth resolves, so `loadingMe` keeps the
      // tab strip from settling without Other Resources and then changing.
      account: loadingMe || loadingHosted,
    },
    refreshOrganization,
  };
};
