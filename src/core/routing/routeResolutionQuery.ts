import { NativeRouteResolutionDocument } from '@/core/apollo/generated-v2/apollo-hooks';
import type {
  NativeRouteResolutionQuery,
  NativeRouteResolutionQueryVariables,
} from '@/core/apollo/generated-v2/graphql-schema';
import { preparedRouteQuery } from './preparedRouteQuery';

export const routeResolutionVariables = (pathname: string) => ({
  url: new URL(pathname, globalThis.location.origin).href,
});

export const routeResolutionQuery = preparedRouteQuery<NativeRouteResolutionQuery, NativeRouteResolutionQueryVariables>(
  NativeRouteResolutionDocument
);
