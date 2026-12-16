import { ApolloClient, ApolloProvider, InMemoryCache } from '@apollo/client';
import { renderHook } from '@testing-library/react';
import type { ReactNode } from 'react';
import { describe, expect, it, vi } from 'vitest';
import { V2VcOwnedKnowledgeDocument } from '@/core/apollo/generated-v2/apollo-hooks';
import fragmentMatcher from '@/core/apollo/generated-v2/possible-types';
import { v2TypePolicies } from '@/core/apollo/v2/v2TypePolicies';

const { spacePage } = vi.hoisted(() => ({ spacePage: { node: undefined as object | undefined } }));
vi.mock('@/domain/space/hooks/useSpacePage', () => ({
  useSpacePageData: (id: string | undefined) => (id && spacePage.node ? { node: spacePage.node } : undefined),
}));

import { useCalloutsSetAuthorization } from './useCalloutsSetAuthorization';

const newClient = () =>
  new ApolloClient({
    cache: new InMemoryCache({ possibleTypes: fragmentMatcher.possibleTypes, typePolicies: v2TypePolicies }),
  });

const writeKnowledge = (client: ApolloClient<object>, privileges: string[]) =>
  client.writeQuery({
    query: V2VcOwnedKnowledgeDocument,
    variables: { id: 'vc-1' },
    data: {
      node: { __typename: 'Agent', id: 'vc-1', can: { __typename: 'ActorCan', privileges: ['UPDATE'] } },
      subtree: {
        __typename: 'NodeConnection',
        edges: [
          {
            __typename: 'NodeEdge',
            node: {
              __typename: 'GenericNode',
              id: 'kb-1',
              entityType: 'knowledge_base',
              about: { __typename: 'About', description: null },
              privileges,
            },
          },
        ],
      },
    },
  });

const render = (client: ApolloClient<object>, calloutsSetId: string | undefined) =>
  renderHook(() => useCalloutsSetAuthorization({ calloutsSetId }), {
    wrapper: ({ children }: { children: ReactNode }) => <ApolloProvider client={client}>{children}</ApolloProvider>,
  });

describe('useCalloutsSetAuthorization', () => {
  it('resolves a knowledge base from its own privileges, without a space page', () => {
    spacePage.node = undefined;
    const client = newClient();
    writeKnowledge(client, ['READ', 'CREATE_CALLOUT', 'UPDATE']);
    const { result } = render(client, 'kb-1');
    expect(result.current).toMatchObject({
      loading: false,
      canCreateCallout: true,
      canReadCalloutsSet: true,
      canMoveCallouts: true,
    });
  });

  it('refuses creation in a knowledge base the reader may only read', () => {
    spacePage.node = undefined;
    const client = newClient();
    writeKnowledge(client, ['READ']);
    const { result } = render(client, 'kb-1');
    expect(result.current).toMatchObject({ loading: false, canCreateCallout: false, canReadCalloutsSet: true });
  });

  it('waits while neither a space page nor a knowledge base is known for the set', () => {
    spacePage.node = undefined;
    const { result } = render(newClient(), 'space-1');
    expect(result.current).toMatchObject({ loading: true, canCreateCallout: false });
  });

  it('reads a space from its page, as before', () => {
    spacePage.node = { can: { read: true, createPost: true, update: false } };
    const { result } = render(newClient(), 'space-1');
    expect(result.current).toMatchObject({
      loading: false,
      canCreateCallout: true,
      canReadCalloutsSet: true,
      canMoveCallouts: false,
    });
  });
});
