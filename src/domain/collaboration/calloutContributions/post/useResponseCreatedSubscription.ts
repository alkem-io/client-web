import { gql, type Reference, type StoreObject } from '@apollo/client';
import { useRef } from 'react';
import {
  PostCardFragmentDoc,
  ResponseCardFragmentDoc,
  SpacePostResponsesDocument,
  useResponseCreatedSubscription as useResponseCreated,
} from '@/core/apollo/generated-v2/apollo-hooks';
import { PostOrder, type SpacePostResponsesQuery } from '@/core/apollo/generated-v2/graphql-schema';
import { error as logError } from '@/core/logging/sentry/log';
import { sortBySortOrder } from '@/core/utils/sortBySortOrder';
import { POST_CONNECTION_FIRST } from '@/domain/space/hooks/useSpacePage';

const ordinaryCount = gql`
  fragment LiveOrdinaryResponseCount on Post { responseCount(channel: ORDINARY) }
`;

// StagePostPreview omits mine and order, while SpacePostResponses supplies the default arguments.
const ordinaryWindow = gql`
  fragment LiveOrdinaryResponseWindow on Post {
    responses(first: $first, channel: ORDINARY, mine: $mine, order: $order) {
      edges { cursor node { id sortOrder } }
      pageInfo { endCursor hasNextPage }
      totalCount
    }
  }
`;

type PostWindow = {
  __typename: 'Post';
  responses: {
    edges: { __typename?: 'PostEdge'; cursor: string; node: { __typename?: 'Post'; id: string; sortOrder: number } }[];
    pageInfo: { endCursor?: string | null; hasNextPage: boolean };
    totalCount?: number | null;
  };
};

export function useResponseCreatedSubscription(
  post: string,
  skip: boolean,
  preview?: { first: number; stage?: boolean }
) {
  const latestReads = useRef(new Map<number, Promise<unknown>>());
  useResponseCreated({
    variables: { post },
    skip,
    fetchPolicy: 'no-cache',
    ignoreResults: true,
    onData: ({ client, data }) => {
      const response = data.data?.responseCreated;
      if (!response || response.contentKind === 'form_response') return;
      const { cache } = client;
      const id = cache.identify({ __typename: 'Post', id: post });
      const responseId = cache.identify({ __typename: 'Post', id: response.id });
      // An ID-only mutation result does not yet contain a card. A complete card also covers repeat pushes.
      if (
        !id ||
        !responseId ||
        cache.readFragment({
          id: responseId,
          fragment: ResponseCardFragmentDoc,
          fragmentName: 'ResponseCard',
        })
      )
        return;

      cache.batch({
        update: cache => {
          const node = cache.writeFragment({ fragment: PostCardFragmentDoc, fragmentName: 'PostCard', data: response });
          if (!node) return;
          cache.updateFragment<{ responseCount: number }>(
            { id, fragment: ordinaryCount },
            current => current && { ...current, responseCount: current.responseCount + 1 }
          );
          cache.modify<{ content: StoreObject | null }>({
            id,
            fields: {
              content(content, { readField, isReference }) {
                if (!content || isReference(content) || content.__typename !== 'TaskBoardContent') return content;
                const tasks = readField<Reference[]>('tasks', content);
                if (!tasks || tasks.some(task => readField('id', task) === response.id)) return content;
                return { ...content, tasks: [...tasks, node] };
              },
            },
          });
          for (const { first, stage } of [preview, { first: POST_CONNECTION_FIRST }].filter(
            window => window !== undefined
          )) {
            const variables = { post, first, mine: false, order: PostOrder.Manual };
            const fragment = { id, fragment: ordinaryWindow, variables: stage ? { first } : variables };
            const current = cache.readFragment<PostWindow>(fragment);
            if (!current) continue;
            const { edges, pageInfo, totalCount } = current.responses;
            const nextCount = totalCount == null ? totalCount : totalCount + 1;
            if (edges.some(edge => edge.node.id === response.id)) continue;
            const index = edges.findIndex(({ node }) => sortBySortOrder(response, node) < 0);
            const outside = pageInfo.hasNextPage && index < 0;
            const needsAnchor = edges.length === first && !outside;
            const next = [...edges];
            // Local cards can fill a complete window. The server alone sets its continuation cursor.
            if (!outside && !needsAnchor) {
              next.splice(index < 0 ? edges.length : index, 0, { __typename: 'PostEdge', cursor: '', node: response });
            }
            cache.writeFragment<PostWindow>({
              ...fragment,
              data: { ...current, responses: { ...current.responses, edges: next, totalCount: nextCount } },
            });
            if (!needsAnchor) continue;
            const query = SpacePostResponsesDocument;
            const read = client.query<SpacePostResponsesQuery>({
              query,
              variables,
              fetchPolicy: 'no-cache',
              context: { queryDeduplication: false },
            });
            latestReads.current.set(first, read);
            void read
              .then(({ data }) => {
                if (!data.post || latestReads.current.get(first) !== read) return;
                const observedCount = cache.readFragment<PostWindow>(fragment)?.responses.totalCount;
                const responses = data.post.responses;
                // A later card beyond the page can increase the local count without needing another read.
                const refreshed = {
                  ...data.post,
                  responses:
                    nextCount != null &&
                    observedCount != null &&
                    observedCount > nextCount &&
                    responses.totalCount != null
                      ? { ...responses, totalCount: Math.max(observedCount, responses.totalCount) }
                      : responses,
                };
                cache.batch({
                  update(cache) {
                    cache.writeQuery({ query, variables, data: { post: refreshed } });
                    if (stage) cache.writeFragment({ ...fragment, data: refreshed });
                  },
                });
              })
              .catch(logError)
              .finally(() => {
                if (latestReads.current.get(first) === read) latestReads.current.delete(first);
              });
          }
        },
      });
    },
  });
}
