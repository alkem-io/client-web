import { InMemoryCache } from '@apollo/client';
import { MockedProvider, type MockedResponse } from '@apollo/client/testing';
import { createElement, type PropsWithChildren } from 'react';
import { InnovationLibraryPageDocument, ManagedTemplatesDocument } from '@/core/apollo/generated-v2/apollo-hooks';
import type { TemplateKind } from '@/core/apollo/generated-v2/graphql-schema';

export const nativeTemplate = (id: string, kind: TemplateKind, displayName: string, card?: string) => ({
  __typename: 'Template',
  id,
  kind,
  url: null,
  tags: [] as string[],
  about: {
    __typename: 'About',
    displayName,
    description: `${displayName} description`,
    card: card ? [{ __typename: 'Facet', namespace: 'profile', name: 'card', value: { file_id: card } }] : [],
    classification: [],
  },
  provider: null,
  scope: {
    __typename: 'InnovationPack',
    id: 'pack-1',
    url: '/innovation-packs/pack',
    about: { displayName: 'Local pack' },
  },
  body: null,
  can: { update: true },
  ready: true,
});

type Template = ReturnType<typeof nativeTemplate>;

export const templatesMock = (scope: string, templates: Template[]): MockedResponse => ({
  request: { query: ManagedTemplatesDocument, variables: { scope } },
  result: { data: { templates } },
});

export const templateLibraryMock = (
  kinds: TemplateKind[],
  templates: Template[],
  scope?: string,
  after?: string,
  next?: string
): MockedResponse => ({
  request: {
    query: InnovationLibraryPageDocument,
    variables: { filter: { itemType: 'TEMPLATE', kinds, ...(scope && { scope }) }, first: 10, ...(after && { after }) },
  },
  result: {
    data: {
      library: {
        __typename: 'NodeConnection',
        totalCount: templates.length,
        edges: templates.map(node => ({ __typename: 'NodeEdge', cursor: node.id, node })),
        pageInfo: {
          __typename: 'PageInfo',
          hasNextPage: Boolean(next),
          hasPreviousPage: Boolean(after),
          startCursor: templates[0]?.id ?? null,
          endCursor: next ?? templates.at(-1)?.id ?? null,
        },
      },
    },
  },
});

export const nativeTemplateWrapper = (mocks: MockedResponse[]) =>
  function Wrapper({ children }: PropsWithChildren) {
    return createElement(
      MockedProvider,
      {
        mocks,
        cache: new InMemoryCache({
          typePolicies: {
            Query: {
              fields: {
                library: {
                  keyArgs: ['filter'],
                  merge(existing, incoming, { args }) {
                    return args?.after
                      ? { ...incoming, edges: [...(existing?.edges ?? []), ...incoming.edges] }
                      : incoming;
                  },
                },
              },
            },
          },
        }),
      },
      children
    );
  };
