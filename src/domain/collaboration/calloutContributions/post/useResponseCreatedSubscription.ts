import type { Reference, StoreObject } from '@apollo/client';
import {
  PostCardFragmentDoc,
  ResponseCardFragmentDoc,
  useResponseCreatedSubscription as useResponseCreated,
} from '@/core/apollo/generated-v2/apollo-hooks';
import { sortBySortOrder } from '@/core/utils/sortBySortOrder';

const ordinary = (field: string) => field.includes('"channel":"ORDINARY"');

type ResponseConnection = {
  edges: { __typename: 'PostEdge'; node: Reference; cursor: string }[];
  pageInfo: { hasNextPage: boolean; endCursor: string | null };
  totalCount: number;
};

export function useResponseCreatedSubscription(post: string, skip: boolean) {
  useResponseCreated({
    variables: { post },
    skip,
    fetchPolicy: 'no-cache',
    ignoreResults: true,
    onData: ({ client: { cache }, data }) => {
      const response = data.data?.responseCreated;
      if (!response || response.contentKind === 'form_response' || response.parentPost?.id !== post) return;
      const id = cache.identify({ __typename: 'Post', id: post });
      const responseId = cache.identify({ __typename: 'Post', id: response.id });
      // The create mutation can return only the ID. A cached card, unlike that stub, already follows the server read
      // or a previous push, including when it fell outside a bounded preview.
      if (
        !id ||
        !responseId ||
        cache.readFragment({ id: responseId, fragment: ResponseCardFragmentDoc, fragmentName: 'ResponseCard' })
      )
        return;

      cache.batch({
        update: cache => {
          const node = cache.writeFragment({ fragment: PostCardFragmentDoc, fragmentName: 'PostCard', data: response });
          if (!node) return;
          cache.modify<{ responses: ResponseConnection; responseCount: number; content: StoreObject | null }>({
            id,
            fields: {
              responses(existing, { storeFieldName, readField, isReference }) {
                if (!ordinary(storeFieldName) || isReference(existing)) return existing;
                const { first, after, mine, order } = JSON.parse(storeFieldName.slice('responses('.length, -1));
                if (after || mine || (order && order !== 'MANUAL')) return existing;
                const { edges, pageInfo } = existing;
                const totalCount = existing.totalCount + 1;
                if (edges.some(edge => readField('id', edge.node) === response.id)) return existing;
                const index = edges.findIndex(
                  ({ node }) =>
                    sortBySortOrder(response, {
                      id: readField('id', node),
                      sortOrder: readField('sortOrder', node) ?? 0,
                    }) < 0
                );
                if (pageInfo.hasNextPage && index < 0) return { ...existing, totalCount };
                const next = [...edges];
                // Pushes have no cursor. Keep the server cursor used to continue the loaded page.
                next.splice(index < 0 ? edges.length : index, 0, { __typename: 'PostEdge', node, cursor: '' });
                if (first !== 4 && first !== 6) return { ...existing, totalCount, edges: next };
                next.length = Math.min(next.length, first);
                return {
                  ...existing,
                  totalCount,
                  edges: next,
                  pageInfo: {
                    ...pageInfo,
                    endCursor: next.at(-1)?.cursor || pageInfo.endCursor,
                    hasNextPage: totalCount > next.length,
                  },
                };
              },
              responseCount(count, { storeFieldName }) {
                return ordinary(storeFieldName) ? count + 1 : count;
              },
              content(content, { readField, isReference }) {
                if (!content || isReference(content) || content.__typename !== 'TaskBoardContent') return content;
                const tasks = readField<Reference[]>('tasks', content);
                if (!tasks || tasks.some(task => readField('id', task) === response.id)) return content;
                return { ...content, tasks: [...tasks, node] };
              },
            },
          });
        },
      });
    },
  });
}
