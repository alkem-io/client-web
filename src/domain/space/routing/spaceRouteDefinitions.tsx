import type { PropsWithChildren } from 'react';
import { ResolveState, SpaceKind } from '@/core/apollo/generated-v2/graphql-schema';
import { useWasNotServed } from '@/core/apollo/v2/readAvailability';
import type { PreparedRoute } from '@/core/routing/RouteWorkProviders';
import { routeResolutionQuery, routeResolutionVariables } from '@/core/routing/routeResolutionQuery';
import {
  spacePageNeeds,
  spacePageQuery,
  spacePageVariables,
  spaceTreeQuery,
  spaceTreeVariables,
} from '@/domain/space/hooks/spacePageQueries';
import { nameOfUrl } from '@/main/routing/urlParams';

type ReadProps = PropsWithChildren<{ pathname?: string }>;

function ResolveRead({ children, pathname }: ReadProps) {
  const variables = pathname ? routeResolutionVariables(pathname) : undefined;
  return <routeResolutionQuery.Provider variables={variables}>{children}</routeResolutionQuery.Provider>;
}

function useResolvedSpaceId(pathname?: string) {
  const variables = pathname ? routeResolutionVariables(pathname) : undefined;
  const resolution = routeResolutionQuery.useResult(variables)?.data?.resolve;
  const node = resolution?.node;
  return resolution?.state === ResolveState.Ok &&
    node?.entityType === 'space' &&
    'kind' in node &&
    node.kind === SpaceKind.Space &&
    !resolution.remainder.length
    ? node.id
    : undefined;
}

function SpacePageRead({ children, pathname }: ReadProps) {
  const id = useResolvedSpaceId(pathname);
  return (
    <spacePageQuery.Provider variables={id ? spacePageVariables(id, spacePageNeeds) : undefined}>
      {children}
    </spacePageQuery.Provider>
  );
}

function SpaceTreeRead({ children, pathname }: ReadProps) {
  const id = useResolvedSpaceId(pathname);
  const treeRefused = useWasNotServed('tree', id);
  return (
    <spaceTreeQuery.Provider
      variables={id ? spaceTreeVariables(id) : undefined}
      fetchPolicy={treeRefused ? 'cache-only' : undefined}
    >
      {children}
    </spaceTreeQuery.Provider>
  );
}

const landingReads = [SpacePageRead, SpaceTreeRead];
export const spaceIndexRoute = {
  index: true,
  load: () => import('@/main/crdPages/space/tabs/CrdSpaceTabbedPages'),
  reads: landingReads,
} satisfies PreparedRoute;
export const subspaceIndexRoute = { index: true, reads: landingReads } satisfies PreparedRoute;
export const subsubspaceRoute = {
  path: `opportunities/:${nameOfUrl.subsubspaceNameId}`,
  children: [subspaceIndexRoute],
} satisfies PreparedRoute;
export const subspaceRoute = {
  path: `challenges/:${nameOfUrl.subspaceNameId}/*`,
  load: () => import('@/main/crdPages/subspace/routing/CrdSubspaceRoutes'),
  children: [subspaceIndexRoute, subsubspaceRoute],
} satisfies PreparedRoute;
export const spaceRoute = {
  path: `:${nameOfUrl.spaceNameId}/*`,
  load: () => import('@/main/crdPages/space/routing/CrdSpaceRoutes'),
  reads: [ResolveRead],
  children: [spaceIndexRoute, subspaceRoute],
} satisfies PreparedRoute;
