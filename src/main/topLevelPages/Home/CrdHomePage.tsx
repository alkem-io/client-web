import type { ApolloError } from '@apollo/client';
import { Suspense } from 'react';
import { useTranslation } from 'react-i18next';
import { useInnovationHubQuery } from '@/core/apollo/generated/apollo-hooks';
import { isNotServedYet, NOT_AVAILABLE_YET_KEY } from '@/core/apollo/hooks/nativeErrorWording';
import { useServerErrorMessage } from '@/core/apollo/hooks/useApolloErrorHandler';
import { useNativeFoundation } from '@/core/foundation/NativeFoundationProvider';
import { lazyWithGlobalErrorHandler } from '@/core/lazyLoading/lazyWithGlobalErrorHandler';
import { usePageTitle } from '@/core/routing/usePageTitle';
import { useQueryParams } from '@/core/routing/useQueryParams';
import Loading from '@/core/ui/loading/Loading';
import { CrdLayoutWrapper } from '@/main/ui/layout/CrdLayoutWrapper';

const CrdDashboardPage = lazyWithGlobalErrorHandler(() => import('@/main/crdPages/dashboard/DashboardPage'));
const CrdInnovationHubHomePage = lazyWithGlobalErrorHandler(
  () => import('@/main/crdPages/innovationHub/CrdInnovationHubHomePage')
);

/**
 * CRD `/home` dispatcher — mirrors the MUI `HomePage`. On an innovation-hub subdomain it
 * renders the new CRD `CrdInnovationHubHomePage` inside `CrdLayoutWrapper`. Otherwise
 * it renders the CRD dashboard. Subdomain resolution mirrors `useInnovationHub()`:
 * the server reads the host header in production; in local dev the `?subdomain=` query
 * param is used.
 */
const CrdHomePage = () => {
  const { t } = useTranslation();
  usePageTitle(t('pages.titles.alkemio'), { skipSuffix: true });

  const params = useQueryParams();
  const subdomain = import.meta.env.MODE === 'development' ? (params.get('subdomain') ?? undefined) : undefined;

  // The native host resolution: the foundation resolves the site root's homepage on / and /home, and a hub host has one
  // (the native replacement of the subdomain lookup). It decides hub or dashboard; upstream's own hub read stays. On a
  // declared hub host the pinned server refuses the host resolution itself (resolve(url) answers UNAVAILABLE,
  // server-go internal/app/boot_resolve.go routeHandles, reader-3), which fails the foundation document: that refusal
  // marks a hub host as much as a served homepage does. Only a settled resolution without a homepage is the platform.
  const foundation = useNativeFoundation();
  const hostRefused = Boolean(foundation.error?.graphQLErrors?.some(error => error.path?.[0] === 'resolve'));
  const hubHost = hostRefused || Boolean(foundation.data?.resolve?.homepage?.id);

  const {
    data: hubData,
    loading: innovationHubLoading,
    error: innovationHubError,
  } = useInnovationHubQuery({
    variables: { subdomain },
    fetchPolicy: 'cache-first',
  });
  const innovationHub = hubData?.platform.innovationHub;

  if (innovationHubLoading || foundation.loading) {
    return <Loading />;
  }

  return (
    <CrdLayoutWrapper>
      <Suspense fallback={<Loading />}>
        {innovationHub ? (
          <CrdInnovationHubHomePage innovationHubFromSubdomain={innovationHub} />
        ) : hubHost ? (
          <CrdHubHomeUnavailable error={innovationHubError} />
        ) : (
          <CrdDashboardPage />
        )}
      </Suspense>
    </CrdLayoutWrapper>
  );
};

/** A hub host whose hub read the server refuses or does not answer: its refusal, not the dashboard. */
const CrdHubHomeUnavailable = ({ error }: { error?: ApolloError }) => {
  const { t } = useTranslation('crd-common');
  const serverErrorMessage = useServerErrorMessage();
  const notAvailable = t(NOT_AVAILABLE_YET_KEY);
  return (
    <p role="alert" className="p-8 text-center text-body text-muted-foreground">
      {!error || isNotServedYet(error) ? notAvailable : serverErrorMessage(error, notAvailable)}
    </p>
  );
};

export default CrdHomePage;
