import { gql, type Reference, type StoreObject } from '@apollo/client';
import { useRef } from 'react';
import {
  PostCardFragmentDoc,
  ResponseCardFragmentDoc,
  SpacePostResponsesDocument,
  useResponseCreatedSubscription as useResponseCreated,
} from '@/core/apollo/generated-v2/apollo-hooks';
import { PostOrder, type SpacePostResponsesQuery } from '@/core/apollo/generated-v2/graphql-schema';
import { useSubscriptionsEnabled } from '@/core/apollo/subscriptions/useSubscribeToMore';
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
  const latestReads = useRef(new Map<number, { responseId: string }>());
  const enabled = useSubscriptionsEnabled();
  useResponseCreated({
    variables: { post },
    skip: !enabled || skip,
    fetchPolicy: 'no-cache',
    ignoreResults: true,
    onData: ({ client, data }) => {
      const response = data.data?.responseCreated;
      if (!response || response.contentKind === 'form_response') return;
      const { cache } = client;
      const id = cache.identify({ __typename: 'Post', id: post });
      const responseId = cache.identify({ __typename: 'Post', id: response.id });
      if (!id || !responseId) return;
      // A cached child may have arrived in a different query before its parent windows saw it.
      const cachedCard = cache.readFragment({
        id: responseId,
        fragment: ResponseCardFragmentDoc,
        fragmentName: 'ResponseCard',
      });

      cache.batch({
        update: cache => {
          const node: Reference | undefined = cachedCard
            ? { __ref: responseId }
            : cache.writeFragment({ fragment: PostCardFragmentDoc, fragmentName: 'PostCard', data: response });
          if (!node) return;
          let boardCount: number | undefined;
          cache.modify<{ content: StoreObject | null }>({
            id,
            fields: {
              content(content, { readField, isReference }) {
                if (!content || isReference(content) || content.__typename !== 'TaskBoardContent') return content;
                const tasks = readField<Reference[]>('tasks', content);
                if (!tasks) return content;
                const present = tasks.some(task => readField('id', task) === response.id);
                boardCount = tasks.length + Number(!present);
                return present ? content : { ...content, tasks: [...tasks, node] };
              },
            },
          });
          const refreshCount = (count?: number | null) => {
            if (count != null) {
              cache.updateFragment<{ responseCount: number }>({ id, fragment: ordinaryCount }, current =>
                current && count > current.responseCount ? { ...current, responseCount: count } : current
              );
            }
          };
          refreshCount(boardCount);
          for (const { first, stage } of [preview, { first: POST_CONNECTION_FIRST }].filter(
            window => window !== undefined
          )) {
            const variables = { post, first, mine: false, order: PostOrder.Manual };
            const fragment = { id, fragment: ordinaryWindow, variables: stage ? { first } : variables };
            const current = cache.readFragment<PostWindow>(fragment);
            if (!current) continue;
            const { edges, pageInfo, totalCount } = current.responses;
            if (edges.some(edge => edge.node.id === response.id)) {
              refreshCount(totalCount);
              continue;
            }
            const tail = edges.at(-1)?.node;
            const outside = pageInfo.hasNextPage && tail && sortBySortOrder(response, tail) > 0;
            if (latestReads.current.get(first)?.responseId === response.id) continue;
            const query = SpacePostResponsesDocument;
            const read = { responseId: response.id };
            latestReads.current.set(first, read);
            void client
              .query<SpacePostResponsesQuery>({
                query,
                variables,
                fetchPolicy: 'no-cache',
                context: { queryDeduplication: false },
              })
              .then(({ data }) => {
                const refreshed = data.post;
                if (!refreshed || latestReads.current.get(first) !== read) return;
                cache.batch({
                  update(cache) {
                    const count = refreshed.responses.totalCount;
                    refreshCount(count);
                    if (outside) {
                      if (count != null) {
                        cache.updateFragment<PostWindow>(fragment, current =>
                          current
                            ? {
                                ...current,
                                responses: {
                                  ...current.responses,
                                  totalCount: count,
                                  pageInfo: {
                                    ...current.responses.pageInfo,
                                    hasNextPage: count > current.responses.edges.length,
                                  },
                                },
                              }
                            : current
                        );
                      }
                    } else {
                      cache.writeQuery({ query, variables, data });
                      if (stage) cache.writeFragment({ ...fragment, data: refreshed });
                    }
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
