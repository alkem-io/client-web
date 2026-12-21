import { useApolloClient } from '@apollo/client';
import { createContext, type ReactNode, useLayoutEffect } from 'react';
import { Navigate, useLocation } from 'react-router-dom';
import type { SpaceLevel, UrlType } from '@/core/apollo/generated/graphql-schema';
import { useNativeRouteResolutionQuery } from '@/core/apollo/generated-v2/apollo-hooks';
import { type NativeRouteResolutionQuery, ResolveState } from '@/core/apollo/generated-v2/graphql-schema';
import { AUTH_REQUIRED_PATH } from '@/core/auth/authentication/constants/authentication.constants';
import { useNativeFoundation } from '@/core/foundation/NativeFoundationProvider';
import { log404NotFound } from '@/core/logging/sentry/log';
import { setNavigationHistoryError } from '@/core/routing/NavigationHistory';
import {
  routeResolutionQuery,
  routeResolutionVariables,
  settingsRouteSuffix,
} from '@/core/routing/routeResolutionQuery';
import Loading from '@/core/ui/loading/Loading';
import { ROUTE_USER_ME } from '@/domain/platform/routes/constants';
import { AncestorRedirectDispatcher } from '@/main/crdPages/error/AncestorRedirectDispatcher';
import { CrdRouteStatusView } from '@/main/crdPages/error/CrdNotFoundView';
import { TopLevelRoutePath } from '../TopLevelRoutePath';
import { buildReturnUrlParam } from '../urlBuilders';
import { nativeClosestAncestor, nativeRouteData } from './native/nativeRouteDataMapper';

export type SpaceHierarchyPath = string[];

export type UrlResolverContextValue = {
  providerPresent: boolean;
  resolutionComplete: boolean;
  type: UrlType | undefined;
  // Space:
  /**
   * The current Space or Subspace Id, no matter the level
   */
  spaceId: string | undefined;
  spaceLevel: SpaceLevel | undefined;
  levelZeroSpaceId: string | undefined;
  /**
   * Actual root-first hierarchy at any depth
   */
  spaceHierarchyPath: SpaceHierarchyPath | undefined;
  /**
   * The parent space id of the current space
   */
  parentSpaceId: string | undefined;

  // Collaboration:
  collaborationId: string | undefined;
  calloutsSetId: string | undefined;
  calloutId: string | undefined;
  contributionId: string | undefined;
  postId: string | undefined;
  whiteboardId: string | undefined;

  // Calendar:
  calendarId: string | undefined;
  calendarEventId: string | undefined;

  // Contributors:
  organizationId: string | undefined;
  userId: string | undefined;
  vcId: string | undefined;

  // Forum:
  discussionId: string | undefined;

  // Templates
  innovationPackId: string | undefined;
  templatesSetId: string | undefined;
  templateId: string | undefined;

  // Innovation Hubs
  innovationHubId: string | undefined;

  remainder: string[];
  loading: boolean;
  /**
   * The provider's own route resolution (D1): its readers see it in the same render as the ids above, never a cache
   * watcher of their own one render behind (useNativeRouteSpace; QA E1).
   */
  resolution?: NativeRouteResolutionQuery['resolve'];
};

const emptyResult: UrlResolverContextValue = {
  providerPresent: false,
  resolutionComplete: false,
  type: undefined,
  spaceId: undefined,
  spaceLevel: undefined,
  levelZeroSpaceId: undefined,
  spaceHierarchyPath: [],
  parentSpaceId: undefined,
  collaborationId: undefined,
  calloutsSetId: undefined,
  calloutId: undefined,
  contributionId: undefined,
  postId: undefined,
  whiteboardId: undefined,
  calendarId: undefined,
  calendarEventId: undefined,
  organizationId: undefined,
  userId: undefined,
  vcId: undefined,
  discussionId: undefined,
  innovationPackId: undefined,
  templatesSetId: undefined,
  templateId: undefined,
  innovationHubId: undefined,
  remainder: [],
  loading: true,
};

const providerEmptyResult: UrlResolverContextValue = {
  ...emptyResult,
  providerPresent: true,
};

const UrlResolverContext = createContext<UrlResolverContextValue>(emptyResult);

function UnresolvedRoute({
  resolution,
  resolvedUrl,
  isAuthenticated,
}: {
  resolution: NonNullable<NativeRouteResolutionQuery['resolve']>;
  resolvedUrl: string;
  isAuthenticated: boolean;
}) {
  const { pathname, search, hash } = useLocation();
  const path = pathname + search + hash;
  const notFound = resolution.state === ResolveState.NotFound;
  const { cache } = useApolloClient();
  useLayoutEffect(() => {
    setNavigationHistoryError(path);
    if (notFound) log404NotFound({ logToConsole: false });
  }, [path, notFound]);
  // A not-found answer holds only while it is shown: the URL may be taken later in the same session (an entity
  // created with the name of a deleted one), so the next visit must ask the server instead of reading this answer.
  // Dropped quietly: the reads of the route being left must not ask again on their way out. A newer answer that a
  // refresh wrote while this page was shown is kept.
  useLayoutEffect(() => {
    if (!notFound) return;
    const url = JSON.stringify(resolvedUrl);
    return () => {
      cache.modify({
        id: 'ROOT_QUERY',
        broadcast: false,
        fields: {
          resolve: (value, { storeFieldName, readField, DELETE }) =>
            storeFieldName.includes(url) && readField('state', value) === ResolveState.NotFound ? DELETE : value,
        },
      });
    };
  }, [cache, resolvedUrl, notFound]);

  // As legacy: only FORBIDDEN asks an anonymous visitor to sign in; NOT_FOUND redirects to the closest ancestor.
  if (!isAuthenticated && !notFound) return <Navigate to={`${AUTH_REQUIRED_PATH}${buildReturnUrlParam(path)}`} />;
  return (
    <>
      <CrdRouteStatusView status={notFound ? 'notFound' : 'forbidden'} />
      <AncestorRedirectDispatcher closestAncestor={nativeClosestAncestor(resolution)} />
    </>
  );
}

const UrlResolverProvider = ({ children, withSpacePage }: { children: ReactNode; withSpacePage?: boolean }) => {
  const { data: foundation, loading: loadingViewer } = useNativeFoundation();
  const isAuthenticated = !!foundation?.viewer.session.authenticated;
  const location = useLocation();
  // The library is a static catalogue page and has no entity route to resolve.
  const path = location.pathname.replace(/\/$/, '');
  const skip =
    path === `/${TopLevelRoutePath.InnovationLibrary}` ||
    path === ROUTE_USER_ME ||
    path.startsWith(`${ROUTE_USER_ME}/`);
  const variables = routeResolutionVariables(location.pathname, withSpacePage);
  const prepared = routeResolutionQuery.useResult(skip ? undefined : variables);
  const query = useNativeRouteResolutionQuery({ variables, skip: skip || !!prepared });
  const { data, error, loading } = prepared ?? query;
  const resolvedOwner = !skip && !loading ? data?.resolve : undefined;
  const suffix = settingsRouteSuffix(path);
  const resolution =
    resolvedOwner && suffix && resolvedOwner.state === ResolveState.Ok
      ? { ...resolvedOwner, remainder: [...resolvedOwner.remainder, ...suffix.split('/').filter(Boolean)] }
      : resolvedOwner;

  if (!skip && error) throw error;
  if (loadingViewer && (resolution?.state === ResolveState.NotFound || resolution?.state === ResolveState.Forbidden))
    return <Loading />;
  // Legacy (71f8 UrlResolverProvider:170-176) resolved a space a signed-in viewer may see but not read, and its protected
  // routes sent them to its About (CrdSpaceProtectedRoutes). The native resolve answers such a space FORBIDDEN with the
  // space itself, so it resolves the same way; anything else FORBIDDEN stays not authorized.
  const faceOnlySpace =
    isAuthenticated &&
    resolution?.state === ResolveState.Forbidden &&
    resolution.node?.entityType === 'space' &&
    Boolean(resolution.space);
  if (resolution?.state === ResolveState.NotFound || (resolution?.state === ResolveState.Forbidden && !faceOnlySpace)) {
    return <UnresolvedRoute resolution={resolution} resolvedUrl={variables.url} isAuthenticated={isAuthenticated} />;
  }

  const value: UrlResolverContextValue = {
    ...providerEmptyResult,
    ...(resolution?.state === ResolveState.Ok || faceOnlySpace ? nativeRouteData(resolution) : {}),
    remainder: resolution?.remainder ?? [],
    resolution,
    resolutionComplete: skip || !loading,
    loading: !skip && loading,
  };
  return <UrlResolverContext value={value}>{children}</UrlResolverContext>;
};

export { UrlResolverContext, UrlResolverProvider };
