import { Suspense } from 'react';
import { Navigate, Route, Routes } from 'react-router-dom';
import { lazyWithGlobalErrorHandler } from '@/core/lazyLoading/lazyWithGlobalErrorHandler';
import { LoadingSpinner } from '@/crd/components/common/LoadingSpinner';
import { EntityPageSection } from '@/domain/shared/layout/EntityPageSection';
import { SpaceContextProvider } from '@/domain/space/context/SpaceContext';
import SubspaceContextProvider from '@/domain/space/context/SubspaceContext';
import { spaceIndexRoute, subspaceRoute } from '@/domain/space/routing/spaceRouteDefinitions';
import { TabbedLayoutParams } from '@/main/routing/urlBuilders';
import { nameOfUrl } from '@/main/routing/urlParams';
import CrdSpacePageLayout from '../layout/CrdSpacePageLayout';
import CrdSpaceProtectedRoutes from './CrdSpaceProtectedRoutes';

const CrdSpaceTabbedPages = lazyWithGlobalErrorHandler(spaceIndexRoute.load);
const CrdSpaceAboutPage = lazyWithGlobalErrorHandler(() => import('../about/CrdSpaceAboutPage'));
const CrdSpaceSettingsPage = lazyWithGlobalErrorHandler(
  () => import('@/main/crdPages/topLevelPages/spaceSettings/CrdSpaceSettingsPage')
);
const SubspaceRoutes = lazyWithGlobalErrorHandler(subspaceRoute.load);
const CrdSpaceCalloutPage = lazyWithGlobalErrorHandler(() => import('../CrdSpaceCalloutPage'));

// The breadcrumb, banner-overlay and width providers are the shell's (CrdLayoutWrapper, restored from upstream
// 16f797efe): the space pages publish into the ones the header reads, as upstream's CrdSpaceRoutes does.
export default function CrdSpaceRoutes() {
  return (
    <SpaceContextProvider>
      <Routes>
        <Route path="/" element={<CrdSpacePageLayout />}>
          {/* About is accessible without canRead permission */}
          <Route
            path={EntityPageSection.About}
            element={
              <Suspense fallback={<LoadingSpinner />}>
                <CrdSpaceAboutPage />
              </Suspense>
            }
          />

          {/* Protected routes — require canRead permission */}
          <Route element={<CrdSpaceProtectedRoutes />}>
            <Route
              index={spaceIndexRoute.index}
              element={
                <Suspense fallback={<LoadingSpinner />}>
                  <CrdSpaceTabbedPages />
                </Suspense>
              }
            />

            {/* Calendar dialog routes — render the active tab so the URL
                resolver populates calendarEventId; the dialog opens on top via
                CrdCalendarDialogConnector inside the sidebar connector, which
                mounts it route-driven whenever the URL is in the /calendar tree
                (deep links work on every tab) and widget-driven when the tab's
                plan includes the events widget. */}
            <Route
              path="calendar"
              element={
                <Suspense fallback={<LoadingSpinner />}>
                  <CrdSpaceTabbedPages />
                </Suspense>
              }
            />
            <Route
              path={`calendar/:${nameOfUrl.calendarEventNameId}`}
              element={
                <Suspense fallback={<LoadingSpinner />}>
                  <CrdSpaceTabbedPages />
                </Suspense>
              }
            />

            <Route
              path={`${EntityPageSection.Collaboration}/:${nameOfUrl.calloutNameId}`}
              element={
                <Suspense fallback={<LoadingSpinner />}>
                  <CrdSpaceCalloutPage />
                </Suspense>
              }
            />

            <Route
              path={`${EntityPageSection.Collaboration}/:${nameOfUrl.calloutNameId}/*`}
              element={
                <Suspense fallback={<LoadingSpinner />}>
                  <CrdSpaceCalloutPage />
                </Suspense>
              }
            />

            <Route
              path={`${EntityPageSection.Settings}/*`}
              element={
                <Suspense fallback={<LoadingSpinner />}>
                  <CrdSpaceSettingsPage />
                </Suspense>
              }
            />
          </Route>

          {/* Subspaces have their own protections (the subspace-level `canRead` guard in
              CrdSubspaceProtectedRoutes), so they must sit OUTSIDE the parent space's read gate.
              Otherwise a user invited to a private subspace — who has no access to the parent —
              gets bounced to the parent's About ("Apply") and can never reach the subspace's own
              About to accept the invitation. Mirrors the legacy MUI SpaceRoutes. */}
          <Route
            path={subspaceRoute.path}
            element={
              <SubspaceContextProvider>
                <Suspense fallback={<LoadingSpinner />}>
                  <SubspaceRoutes />
                </Suspense>
              </SubspaceContextProvider>
            }
          />
          {/* Legacy route redirects — old bookmarks/links use path-based sections */}
          <Route
            path={EntityPageSection.Dashboard}
            element={<Navigate to={`../?${TabbedLayoutParams.Section}=1`} replace={true} />}
          />
          <Route
            path={EntityPageSection.Community}
            element={<Navigate to={`../?${TabbedLayoutParams.Section}=2`} replace={true} />}
          />
          <Route
            path={EntityPageSection.Subspaces}
            element={<Navigate to={`../?${TabbedLayoutParams.Section}=3`} replace={true} />}
          />
          <Route
            path={EntityPageSection.KnowledgeBase}
            element={<Navigate to={`../?${TabbedLayoutParams.Section}=4`} replace={true} />}
          />
          <Route
            path={EntityPageSection.Custom}
            element={<Navigate to={`../?${TabbedLayoutParams.Section}=5`} replace={true} />}
          />
          <Route
            path={EntityPageSection.Contribute}
            element={<Navigate to={`../?${TabbedLayoutParams.Section}=1`} replace={true} />}
          />
          <Route path="explore/*" element={<Navigate to={`../?${TabbedLayoutParams.Section}=1`} replace={true} />} />
        </Route>
      </Routes>
    </SpaceContextProvider>
  );
}
