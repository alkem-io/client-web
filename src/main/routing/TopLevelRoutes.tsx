import { Suspense, useEffect } from 'react';
import { createRoutesFromElements, Navigate, Outlet, Route, Routes, useLocation, useRoutes } from 'react-router-dom';
import { useAuthenticationContext } from '@/core/auth/authentication/hooks/useAuthenticationContext';
import { useSignUpReturnRedirect } from '@/core/auth/authentication/hooks/useSignUpReturnRedirect';
import { routeToSecondFactor } from '@/core/auth/authentication/routeToSecondFactor';
import { IdentityRoute } from '@/core/auth/authentication/routing/IdentityRoute';
import useRedirectToIdentityDomain from '@/core/auth/authentication/routing/useRedirectToIdentityDomain';
import { isAuthRoutePathname } from '@/core/auth/authentication/utils/isAuthRoutePathname';
import { lazyWithGlobalErrorHandler } from '@/core/lazyLoading/lazyWithGlobalErrorHandler';
import NoIdentityRedirect from '@/core/routing/NoIdentityRedirect';
import Loading from '@/core/ui/loading/Loading';
import { GUEST_SHARE_PATH } from '@/domain/collaboration/whiteboard/utils/buildGuestShareUrl';
import NonIdentity from '@/domain/platform/routes/NonIdentity';
import RedirectToLanding from '@/domain/platform/routes/RedirectToLanding';
import RedirectToWelcomeSite from '@/domain/platform/routes/RedirectToWelcomeSite';
import { WithApmTransaction } from '@/domain/shared/components/WithApmTransaction/WithApmTransaction';
import { spaceRoute } from '@/domain/space/routing/spaceRouteDefinitions';
import { CrdNotFoundBranch } from '@/main/crdPages/error/CrdNotFoundBranch';
import { CrdRestrictedRoute } from '@/main/crdPages/error/CrdRestrictedRoute';
import { explorerRoute } from '@/main/crdPages/spaces/explorerRoute';
import { CrdLayoutWrapper } from '../ui/layout/CrdLayoutWrapper';
import App from '../ui/layout/topLevelWrappers/App';
import { reservedTopLevelRoutePaths, TopLevelRoutePath } from './TopLevelRoutePath';
import { nameOfUrl } from './urlParams';
import { UrlResolverProvider } from './urlResolver/UrlResolverProvider';

const CrdSpaceExplorerPage = lazyWithGlobalErrorHandler(explorerRoute.load);
const CrdSpaceRoutes = lazyWithGlobalErrorHandler(spaceRoute.load);
const CrdUserRoutes = lazyWithGlobalErrorHandler(() => import('@/main/crdPages/topLevelPages/userPages/CrdUserRoutes'));
const CrdAdminRoutes = lazyWithGlobalErrorHandler(() => import('@/main/crdPages/topLevelPages/admin/CrdAdminRoutes'));
const CrdOrganizationRoutes = lazyWithGlobalErrorHandler(
  () => import('@/main/crdPages/topLevelPages/organizationPages/CrdOrganizationRoutes')
);
const CrdPublicWhiteboardPage = lazyWithGlobalErrorHandler(
  () => import('@/main/crdPages/whiteboard/CrdPublicWhiteboardPage')
);
const CrdHomePage = lazyWithGlobalErrorHandler(() => import('@/main/topLevelPages/Home/CrdHomePage'));
const CrdInnovationLibraryPage = lazyWithGlobalErrorHandler(
  () => import('@/main/crdPages/innovationLibrary/CrdInnovationLibraryPage')
);
const CrdForumRoute = lazyWithGlobalErrorHandler(() => import('@/main/crdPages/topLevelPages/forum/CrdForumRoute'));
const CrdHubRoute = lazyWithGlobalErrorHandler(() => import('@/main/crdPages/innovationHub/routing/CrdHubRoute'));
const CrdVCRoutes = lazyWithGlobalErrorHandler(() => import('@/main/crdPages/topLevelPages/vcPages/CrdVCRoutes'));
const InnovationPackRoute = lazyWithGlobalErrorHandler(() => import('@/domain/InnovationPack/InnovationPackRoute'));
const RedirectDocumentation = lazyWithGlobalErrorHandler(() => import('@/main/documentation/RedirectDocumentation'));
const CrdDocumentationPage = lazyWithGlobalErrorHandler(
  () => import('@/main/crdPages/topLevelPages/documentation/CrdDocumentationPage')
);

export const topLevelRoutes = createRoutesFromElements(
  <Route
    path="/"
    element={
      <WithApmTransaction path="/">
        <App />
      </WithApmTransaction>
    }
  >
    {IdentityRoute()}
    <Route index={true} element={<RedirectToLanding />} />
    <Route path={TopLevelRoutePath._Landing} element={<RedirectToWelcomeSite />} />
    <Route
      path={`${GUEST_SHARE_PATH}/:whiteboardId`}
      element={
        <WithApmTransaction path={`${GUEST_SHARE_PATH}/:whiteboardId`}>
          <Suspense fallback={<Loading />}>
            <CrdPublicWhiteboardPage />
          </Suspense>
        </WithApmTransaction>
      }
    />
    <Route
      path={`${TopLevelRoutePath.Docs}/*`}
      element={
        <NonIdentity>
          <CrdLayoutWrapper>
            <WithApmTransaction path={`/${TopLevelRoutePath.Docs}`}>
              <Suspense fallback={<Loading />}>
                <CrdDocumentationPage />
              </Suspense>
            </WithApmTransaction>
          </CrdLayoutWrapper>
        </NonIdentity>
      }
    />
    <Route
      path={`${TopLevelRoutePath.Documentation}/*`}
      element={
        <Suspense fallback={<Loading />}>
          <RedirectDocumentation />
        </Suspense>
      }
    />
    <Route
      path={TopLevelRoutePath.Restricted}
      element={
        <WithApmTransaction path={`/${TopLevelRoutePath.Restricted}`}>
          <CrdRestrictedRoute />
        </WithApmTransaction>
      }
    />
    <Route path={TopLevelRoutePath.Help} element={<Navigate to={`/${TopLevelRoutePath.Docs}`} />} />
    <Route path={TopLevelRoutePath.About} element={<Navigate to={`/${TopLevelRoutePath.Docs}`} />} />
    <Route
      path={TopLevelRoutePath.Spaces}
      handle={{ preparation: explorerRoute }}
      element={
        <NonIdentity>
          <CrdLayoutWrapper>
            <WithApmTransaction path={`/${TopLevelRoutePath.Spaces}`}>
              <Suspense fallback={<Loading />}>
                <CrdSpaceExplorerPage />
              </Suspense>
            </WithApmTransaction>
          </CrdLayoutWrapper>
        </NonIdentity>
      }
    />
    {/* Dashboard page. The CrdHomePage dispatcher shows the innovation-hub home page on a
        hub subdomain, else the CRD dashboard; the CrdLayoutWrapper decision lives inside
        the dispatcher because the hub page carries its own layout. */}
    <Route
      path={TopLevelRoutePath.Home}
      element={
        <NonIdentity>
          <WithApmTransaction path={TopLevelRoutePath.Home}>
            <Suspense fallback={<Loading />}>
              <CrdHomePage />
            </Suspense>
          </WithApmTransaction>
        </NonIdentity>
      }
    />
    <Route
      element={
        <NonIdentity>
          <Outlet />
        </NonIdentity>
      }
    >
      <Route
        path={`/${TopLevelRoutePath.User}/*`}
        element={
          <WithApmTransaction path={`:${nameOfUrl.userNameId}/*`}>
            <NoIdentityRedirect>
              <Suspense fallback={<Loading />}>
                <UrlResolverProvider>
                  <CrdUserRoutes />
                </UrlResolverProvider>
              </Suspense>
            </NoIdentityRedirect>
          </WithApmTransaction>
        }
      />
      <Route
        path={`/${TopLevelRoutePath.Admin}/*`}
        element={
          <WithApmTransaction path="/admin/*">
            <Suspense fallback={<Loading />}>
              <CrdLayoutWrapper>
                <CrdAdminRoutes />
              </CrdLayoutWrapper>
            </Suspense>
          </WithApmTransaction>
        }
      />
      <Route
        path={`/${TopLevelRoutePath.Organization}/*`}
        element={
          <WithApmTransaction path={`:${nameOfUrl.organizationNameId}/*`}>
            <Suspense fallback={<Loading />}>
              <UrlResolverProvider>
                <CrdOrganizationRoutes />
              </UrlResolverProvider>
            </Suspense>
          </WithApmTransaction>
        }
      />
      {/* As upstream (16f797efe TopLevelRoutes.tsx, the "*" branch's UrlResolverProvider): the VC, innovation library, pack,
          hub and forum pages read the URL resolver's ids, so each mounts inside the resolver. */}
      <Route
        path={`/${TopLevelRoutePath.VirtualContributor}/*`}
        element={
          <WithApmTransaction path={`:${nameOfUrl.vcNameId}/*`}>
            <Suspense fallback={<Loading />}>
              <UrlResolverProvider>
                <CrdVCRoutes />
              </UrlResolverProvider>
            </Suspense>
          </WithApmTransaction>
        }
      />
      <Route element={<CrdLayoutWrapper />}>
        <Route
          path={`/${TopLevelRoutePath.InnovationLibrary}`}
          element={
            <WithApmTransaction path={`/${TopLevelRoutePath.InnovationLibrary}`}>
              <Suspense fallback={<Loading />}>
                <UrlResolverProvider>
                  <CrdInnovationLibraryPage />
                </UrlResolverProvider>
              </Suspense>
            </WithApmTransaction>
          }
        />
      </Route>
      <Route
        path={`${TopLevelRoutePath.InnovationPacks}/*`}
        element={
          <WithApmTransaction path={TopLevelRoutePath.InnovationPacks}>
            <Suspense fallback={<Loading />}>
              <UrlResolverProvider>
                <InnovationPackRoute />
              </UrlResolverProvider>
            </Suspense>
          </WithApmTransaction>
        }
      />
      {/* Innovation Hub /hub/<slug>/* */}
      <Route element={<CrdLayoutWrapper />}>
        <Route
          path={`${TopLevelRoutePath.Hub}/*`}
          element={
            <WithApmTransaction path={TopLevelRoutePath.Hub}>
              <Suspense fallback={<Loading />}>
                <UrlResolverProvider>
                  <CrdHubRoute />
                </UrlResolverProvider>
              </Suspense>
            </WithApmTransaction>
          }
        />
      </Route>
      {/* Forum page */}
      <Route element={<CrdLayoutWrapper />}>
        <Route
          path={`/${TopLevelRoutePath.Forum}/*`}
          element={
            <WithApmTransaction path={`/${TopLevelRoutePath.Forum}`}>
              <Suspense fallback={<Loading />}>
                <CrdForumRoute />
              </Suspense>
            </WithApmTransaction>
          }
        />
      </Route>
      {reservedTopLevelRoutePaths
        .filter(
          path =>
            path !== TopLevelRoutePath.Home &&
            path !== TopLevelRoutePath.User &&
            path !== TopLevelRoutePath.Admin &&
            path !== TopLevelRoutePath.Organization &&
            path !== TopLevelRoutePath.VirtualContributor &&
            path !== TopLevelRoutePath.InnovationLibrary &&
            path !== TopLevelRoutePath.InnovationPacks &&
            path !== TopLevelRoutePath.Hub &&
            path !== TopLevelRoutePath.Forum
        )
        .map(path => (
          <Route key={path} path={`${path}/*`} element={<CrdNotFoundBranch />} />
        ))}
      <Route
        path="*"
        handle={{ preparation: spaceRoute }}
        element={
          <CrdLayoutWrapper>
            <Suspense fallback={<Loading />}>
              <UrlResolverProvider>
                <Routes>
                  <Route
                    path={spaceRoute.path}
                    element={
                      <WithApmTransaction path={`:${nameOfUrl.spaceNameId}/*`}>
                        <CrdSpaceRoutes />
                      </WithApmTransaction>
                    }
                  />
                </Routes>
              </UrlResolverProvider>
            </Suspense>
          </CrdLayoutWrapper>
        }
      />
    </Route>
  </Route>
);

export const TopLevelRoutes = () => {
  useRedirectToIdentityDomain();
  useSignUpReturnRedirect();

  // A session refused for a missing second factor is served the auth screens and /second-factor only.
  const { secondFactorRequired } = useAuthenticationContext();
  const { pathname } = useLocation();
  const leavingForSecondFactor = secondFactorRequired && !isAuthRoutePathname(pathname);
  useEffect(() => {
    if (leavingForSecondFactor) {
      routeToSecondFactor();
    }
  }, [leavingForSecondFactor]);
  const routes = useRoutes(topLevelRoutes);

  return leavingForSecondFactor ? null : routes;
};
