import { SpacePageDocument, SpaceTreeDocument } from '@/core/apollo/generated-v2/apollo-hooks';
import type {
  SpacePageQuery,
  SpacePageQueryVariables,
  SpaceTreeQuery,
  SpaceTreeQueryVariables,
} from '@/core/apollo/generated-v2/graphql-schema';
import { preparedRouteQuery } from '@/core/routing/preparedRouteQuery';

// One size per list, changed later on its own (S23-LIST-PAGE-500; 021 data-model.md "Documents").
export const POSTS_FIRST = 500;
export type SpacePageNeed = 'space';
export const spacePageNeeds = ['space'] as const;

export const spacePageVariables = (space: string, needs: readonly SpacePageNeed[]): SpacePageQueryVariables => ({
  space,
  withSpace: needs.includes('space'),
});

export const spaceTreeVariables = (space: string) => ({ space, treeFirst: POSTS_FIRST });
export const spacePageQuery = preparedRouteQuery<SpacePageQuery, SpacePageQueryVariables>(SpacePageDocument);
export const spaceTreeQuery = preparedRouteQuery<SpaceTreeQuery, SpaceTreeQueryVariables>(SpaceTreeDocument);
