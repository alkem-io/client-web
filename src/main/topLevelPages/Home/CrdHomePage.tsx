import type { ApolloError } from '@apollo/client';
import { Suspense } from 'react';
import { useTranslation } from 'react-i18next';
import { useNativeHubRibbonQuery } from '@/core/apollo/generated-v2/apollo-hooks';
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
 * it renders the CRD dashboard. The native foundation resolves the production origin;
 * local development may specify a simulated host using `?subdomain=`.
 */
const CrdHomePage = () => {
  const { t } = useTranslation();
  usePageTitle(t('pages.titles.alkemio'), { skipSuffix: true });

  const params = useQueryParams();
  const subdomain = import.meta.env.MODE === 'development' ? (params.get('subdomain') ?? undefined) : undefined;

  const foundation = useNativeFoundation();
  const origin = new URL('/', window.location.origin);
  if (subdomain) origin.hostname = `${subdomain}.${origin.hostname}`;
  const devHub = useNativeHubRibbonQuery({ variables: { origin: origin.href }, skip: !subdomain });
  const innovationHubId = subdomain ? devHub.data?.resolve.homepage?.id : foundation.data?.resolve?.homepage?.id;
  const error = subdomain ? devHub.error : foundation.error;
  const hostRefused = Boolean(error?.graphQLErrors?.some(issue => issue.path?.[0] === 'resolve'));

  if (foundation.loading || (subdomain && devHub.loading)) return <Loading />;

  return (
    <CrdLayoutWrapper>
      <Suspense fallback={<Loading />}>
        {innovationHubId ? (
          <CrdInnovationHubHomePage innovationHubIdFromSubdomain={innovationHubId} />
        ) : hostRefused ? (
          <CrdHubHomeUnavailable error={error} />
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
