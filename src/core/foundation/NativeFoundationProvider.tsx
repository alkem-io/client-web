import { ApolloError } from '@apollo/client';
import { type PropsWithChildren, useContext } from 'react';
import { useLocation } from 'react-router-dom';
import { useV2FoundationQuery, useV2SpaceStartupQuery } from '@/core/apollo/generated-v2/apollo-hooks';
import {
  isInvalidSession,
  isSecondFactorRequired,
  isSessionStoreUnavailable,
} from '@/core/apollo/v2/isSessionStoreUnavailable';
import { useNotServed, useWasNotServed } from '@/core/apollo/v2/readAvailability';
import { routeResolutionVariables } from '@/core/routing/routeResolutionQuery';

import { NativeFoundationContext } from './NativeFoundationContext';

export type { NativeFoundationState } from './NativeFoundationContext';
export { NativeFoundationContext } from './NativeFoundationContext';

export const useNativeFoundation = () => {
  const state = useContext(NativeFoundationContext);
  if (!state) throw new Error('The foundation observation is not mounted');
  return state;
};

export function NativeFoundationProvider({ children, coldSpacePath }: PropsWithChildren<{ coldSpacePath?: string }>) {
  const { pathname } = useLocation();
  const forumRibbon = pathname === '/forum' || pathname.startsWith('/forum/');
  const resolveHomepage = pathname === '/' || pathname === '/home' || forumRibbon;
  const origin = new URL('/', window.location.origin).href;
  const subject = `${origin} ${resolveHomepage}`;
  const watchRoute = Boolean(coldSpacePath && pathname === coldSpacePath);
  const variables = routeResolutionVariables(pathname, true);
  const startup = useV2SpaceStartupQuery({ variables, skip: !watchRoute, errorPolicy: 'all' });
  const deniedSession =
    isSessionStoreUnavailable(startup.error) ||
    isSecondFactorRequired(startup.error?.networkError) ||
    isInvalidSession(startup.error);
  // A failure in a non-null route field must not prevent the viewer from loading independently.
  const shareStartup = watchRoute && (startup.loading || Boolean(startup.data?.viewer) || Boolean(deniedSession));
  const refused = useWasNotServed('foundation', subject);
  const viewer = useV2FoundationQuery({
    variables: { origin, resolveHomepage },
    skip: shareStartup || refused,
    notifyOnNetworkStatusChange: true,
    errorPolicy: 'all',
  });
  const query = shareStartup ? startup : viewer;
  const notServed = useNotServed('foundation', subject, query.error?.networkError ? query.error : undefined);
  const errors = query.error?.graphQLErrors.filter(
    ({ path }) => (path?.[0] !== 'viewer' || path?.[1] !== 'pageStatus') && (!forumRibbon || path?.[0] !== 'resolve')
  );
  const error =
    query.error?.networkError || errors?.length === query.error?.graphQLErrors.length
      ? query.error
      : errors?.length
        ? new ApolloError({ graphQLErrors: errors })
        : undefined;
  const retained = isSessionStoreUnavailable(error);
  // A failed refetch can answer data without its viewer: that counts as no data.
  const startupData = [startup.data, retained ? startup.previousData : undefined].find(result => result?.viewer);
  const data = shareStartup
    ? startupData && { viewer: startupData.viewer, config: startupData.config }
    : [viewer.data, retained ? viewer.previousData : undefined].find(result => result?.viewer);
  return (
    <NativeFoundationContext
      value={{
        data: error?.graphQLErrors.length ? undefined : data,
        loading: query.loading,
        error,
        refetch: shareStartup
          ? async () => {
              const { data, ...result } = await startup.refetch();
              return { ...result, data: { config: data.config, viewer: data.viewer } };
            }
          : viewer.refetch,
        notServed,
        preparingRoute: shareStartup && (startup.loading || deniedSession) ? variables.url : undefined,
      }}
    >
      {children}
    </NativeFoundationContext>
  );
}
