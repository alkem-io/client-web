import type { ApolloError } from '@apollo/client';
import { PanelsTopLeft } from 'lucide-react';
import { useEffect } from 'react';
import { useTranslation } from 'react-i18next';
import type { InnovationHubHomeInnovationHubFragment } from '@/core/apollo/generated/graphql-schema';
import { isNotServedYet, NOT_AVAILABLE_YET_KEY } from '@/core/apollo/hooks/nativeErrorWording';
import { useServerErrorMessage } from '@/core/apollo/hooks/useApolloErrorHandler';
import { usePageTitle } from '@/core/routing/usePageTitle';
import Loading from '@/core/ui/loading/Loading';
import type { BreadcrumbTrailItem } from '@/crd/components/common/BreadcrumbsTrail';
import { InnovationHubHome } from '@/crd/components/innovationHub/InnovationHubHome';
import { buildInnovationHubUrl } from '@/main/routing/urlBuilders';
import useUrlResolver from '@/main/routing/urlResolver/useUrlResolver';
import { useSetBreadcrumbs } from '@/main/ui/breadcrumbs/BreadcrumbsContext';
import { useEnableBannerOverlay } from '@/main/ui/layout/BannerOverlayContext';
import { useEnableSpaceFullWidth } from '@/main/ui/layout/LayoutWidthContext';
import { useDownNoticeBanner } from '@/main/ui/layout/useDownNoticeBanner';
import { useLayoutWidthPreference } from '@/main/ui/layout/useLayoutWidthPreference';
import { useInnovationHubHomeData } from './hooks/useInnovationHubHomeData';

type CrdInnovationHubHomePageProps = {
  /**
   * Pre-resolved hub passed by the `CrdHomePage` dispatcher (subdomain branch).
   * When omitted, the page resolves the hub by id from `useUrlResolver()`
   * (used by the `/hub/<slug>` path route).
   */
  innovationHubFromSubdomain?: InnovationHubHomeInnovationHubFragment;
};

/**
 * On production, when the visitor lands on the path-based `/hub/<slug>` route,
 * redirect them to the hub's dedicated subdomain so the URL bar reflects the
 * brand they're on. On development we skip the redirect (no real subdomains
 * exist on `localhost`).
 *
 * The subdomain branch (server already resolved the hub from the host header)
 * never triggers this effect because `innovationHubFromSubdomain` is set.
 */
function useRedirectToHubSubdomain(hubSubdomain: string | undefined, isPathEntry: boolean, ready: boolean) {
  useEffect(() => {
    if (!ready || !isPathEntry || !hubSubdomain) return;
    if (import.meta.env.MODE !== 'production') return;
    const { hostname } = window.location;
    // Skip if we're already on the right subdomain. Heuristic: the hostname
    // starts with `${subdomain}.`. Conservative — we only redirect when the
    // current host clearly isn't the subdomain.
    if (hostname.startsWith(`${hubSubdomain}.`)) return;
    // Subdomain origin building lives in urlBuilders (buildInnovationHubUrl).
    window.location.replace(buildInnovationHubUrl(hubSubdomain));
  }, [hubSubdomain, isPathEntry, ready]);
}

const CrdInnovationHubHomePage = ({ innovationHubFromSubdomain }: CrdInnovationHubHomePageProps) => {
  const { innovationHubId, loading: resolverLoading } = useUrlResolver();
  useEnableSpaceFullWidth();
  // Mirror the Spaces home: a banner-overlay topbar that goes transparent over
  // the banner until the user scrolls. The page slides under by `-mt-16`.
  // Suppressed while the site-wide planned-maintenance notice shows so the hero doesn't
  // slide up over the notice under the header.
  const { visible: downNoticeVisible } = useDownNoticeBanner();
  useEnableBannerOverlay(!downNoticeVisible);

  const input = innovationHubFromSubdomain
    ? ({ kind: 'bySubdomain', hub: innovationHubFromSubdomain } as const)
    : ({ kind: 'byId', id: innovationHubId ?? '' } as const);

  const { data, spaces, packs, virtualContributors, loading, hub, spacesLoading, error } =
    useInnovationHubHomeData(input);
  const { wide: fullWidth, toggle: toggleFullWidth } = useLayoutWidthPreference();

  // The URL resolver is only consulted on the `/hub/<slug>` path entry (to get the
  // hub id). The subdomain entry already has the fully-resolved hub from the prop,
  // so it must NOT block on `resolverLoading` — on a real hub subdomain the resolver
  // never resolves `/home` to a handled type and its `loading` stays true forever.
  const isPathEntry = input.kind === 'byId';
  useRedirectToHubSubdomain(hub?.subdomain, isPathEntry, !loading && !resolverLoading);

  // Browser tab title: "[Hub Name] | Alkemio". Covers both entry points —
  // the subdomain branch (data from `innovationHubFromSubdomain`) and the
  // `/hub/<slug>` path branch (resolved by id) both funnel through here.
  usePageTitle(data?.name);

  // Top-bar breadcrumb: single `[PanelsTopLeft] HubName` chip, mirroring how
  // Space / User / Org public profile pages identify themselves in the topbar.
  const breadcrumbItems: BreadcrumbTrailItem[] = data ? [{ label: data.name, icon: PanelsTopLeft }] : [];
  useSetBreadcrumbs(breadcrumbItems);

  // The /hub/<slug> entry on the native server: the resolver settles without a hub id, or the hub read is refused. The
  // page shows that it is not available (or the server's reason), never an endless loading state.
  if (isPathEntry && !resolverLoading && !loading && !data && (!innovationHubId || error)) {
    return <CrdHubUnavailable error={error} />;
  }

  if ((isPathEntry && resolverLoading) || loading || !data) {
    return <Loading />;
  }

  return (
    <InnovationHubHome
      data={data}
      spaces={spaces}
      packs={packs}
      virtualContributors={virtualContributors}
      fullWidth={fullWidth}
      onToggleFullWidth={toggleFullWidth}
      overlayHeader={!downNoticeVisible}
      spacesLoading={spacesLoading}
    />
  );
};

/** A hub the native server does not serve (yet): its refusal, as a visible notice (the hub home and settings pages). */
export const CrdHubUnavailable = ({ error }: { error?: ApolloError }) => {
  const { t } = useTranslation('crd-common');
  const serverErrorMessage = useServerErrorMessage();
  const notAvailable = t(NOT_AVAILABLE_YET_KEY);
  return (
    <p role="alert" className="p-8 text-center text-body text-muted-foreground">
      {!error || isNotServedYet(error) ? notAvailable : serverErrorMessage(error, notAvailable)}
    </p>
  );
};

export default CrdInnovationHubHomePage;
