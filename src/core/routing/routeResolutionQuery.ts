import { type ComponentProps, createElement, useContext } from 'react';
import { NativeRouteResolutionDocument } from '@/core/apollo/generated-v2/apollo-hooks';
import type {
  NativeRouteResolutionQuery,
  NativeRouteResolutionQueryVariables,
} from '@/core/apollo/generated-v2/graphql-schema';
import { NativeFoundationContext } from '@/core/foundation/NativeFoundationContext';
import { preparedRouteQuery } from './preparedRouteQuery';

// These settings segments are client routes below an already resolved owner.
export const settingsRouteSuffix = (pathname: string) =>
  pathname.match(/^\/(?:hub|user|organization|vc|innovation-packs)\/[^/]+(\/settings(?:\/.*)?)$/)?.[1];

export const routeResolutionVariables = (pathname: string, withSpacePage = false) => {
  const suffix = settingsRouteSuffix(pathname);
  const target = suffix ? pathname.slice(0, -suffix.length) : pathname;
  return { url: new URL(target, globalThis.location.origin).href, withSpacePage };
};

const preparedSpaceRoute = preparedRouteQuery<NativeRouteResolutionQuery, NativeRouteResolutionQueryVariables>(
  NativeRouteResolutionDocument
);

const spaceRouteVariables = (variables?: NativeRouteResolutionQueryVariables) =>
  variables && { ...variables, withSpacePage: true };

// The existing Space preparation owns the full route document. During cold startup its watch adopts the shared result.
export const routeResolutionQuery = {
  Provider({ variables, fetchPolicy = 'cache-first', ...props }: ComponentProps<typeof preparedSpaceRoute.Provider>) {
    const foundation = useContext(NativeFoundationContext);
    const preparing = variables && foundation?.preparingRoute === variables.url;
    return createElement(preparedSpaceRoute.Provider, {
      ...props,
      variables: spaceRouteVariables(variables),
      // Name the later policy: with none given, the watch keeps the one it started with. A startup that did not
      // deliver the route would then leave it with neither data nor an error.
      fetchPolicy: preparing ? 'cache-only' : fetchPolicy,
    });
  },
  useResult(variables?: NativeRouteResolutionQueryVariables) {
    return preparedSpaceRoute.useResult(spaceRouteVariables(variables));
  },
};
