import type { PropsWithChildren } from 'react';
import { ExplorerRootSpacesDocument, useNativeConfigurationQuery } from '@/core/apollo/generated-v2/apollo-hooks';
import type {
  ExplorerRootSpacesQuery,
  ExplorerRootSpacesQueryVariables,
} from '@/core/apollo/generated-v2/graphql-schema';
import { useWasNotServed } from '@/core/apollo/v2/readAvailability';
import { preparedRouteQuery } from '@/core/routing/preparedRouteQuery';
import type { PreparedRoute } from '@/core/routing/RouteWorkProviders';
import { TopLevelRoutePath } from '@/main/routing/TopLevelRoutePath';

// Use the same initial whole-row batch as the grid before it measures its columns.
export const DEFAULT_EXPLORER_COLUMNS = 4;
const BATCH_SIZE = 24;
export const explorerRootPageSize = (columns: number) => Math.max(1, Math.round(BATCH_SIZE / columns)) * columns;

export const explorerRoots = preparedRouteQuery<ExplorerRootSpacesQuery, ExplorerRootSpacesQueryVariables>(
  ExplorerRootSpacesDocument
);

function ExplorerRootRead({ children, pathname }: PropsWithChildren<{ pathname?: string }>) {
  const { data } = useNativeConfigurationQuery({ skip: !pathname, fetchPolicy: 'cache-only' });
  const refused = useWasNotServed('explorer', data?.config.platformId);
  const variables = pathname && !refused ? { first: explorerRootPageSize(DEFAULT_EXPLORER_COLUMNS) } : undefined;
  return <explorerRoots.Provider variables={variables}>{children}</explorerRoots.Provider>;
}

export const explorerRoute = {
  path: TopLevelRoutePath.Spaces,
  load: () => import('./SpaceExplorerPage'),
  reads: [ExplorerRootRead],
} satisfies PreparedRoute;
