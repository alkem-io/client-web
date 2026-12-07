/** @vitest-environment jsdom */
import { MockedProvider, type MockedResponse } from '@apollo/client/testing';
import { act, renderHook, waitFor } from '@testing-library/react';
import { GraphQLError } from 'graphql';
import { createElement, type PropsWithChildren } from 'react';
import { expect, test, vi } from 'vitest';
import { NativeTransferAccountsDocument } from '@/core/apollo/generated-v2/apollo-hooks';
import useAccountSearch from './useAccountSearch';

const handleError = vi.hoisted(() => vi.fn());
vi.mock('@/core/apollo/hooks/useApolloErrorHandler', async importOriginal => ({
  ...(await importOriginal<typeof import('@/core/apollo/hooks/useApolloErrorHandler')>()),
  useApolloErrorHandler: () => handleError,
}));

const wrapper = (...mocks: MockedResponse[]) =>
  function Wrapper({ children }: PropsWithChildren) {
    return createElement(MockedProvider, { mocks }, children as React.ReactElement);
  };

const request = (type: 'user' | 'organization') => ({
  query: NativeTransferAccountsDocument,
  variables: { filter: { terms: 'Al', types: [type], admin: true, hasAccount: true, canAcceptTransfer: true } },
});
const node = (__typename: string, id: string, displayName: string, canAcceptTransfer: boolean) => ({
  node: { __typename, about: { displayName }, account: { id, canAcceptTransfer } },
});

test('searches each separately authorized family and selects eligible accounts', async () => {
  const { result } = renderHook(useAccountSearch, {
    wrapper: wrapper(
      {
        request: request('user'),
        result: {
          data: { actors: { edges: [node('User', 'acc-1', 'Alice', true), node('User', 'acc-3', 'Alan', false)] } },
        },
      },
      {
        request: request('organization'),
        result: { data: { actors: { edges: [node('Organization', 'acc-2', 'Alpha Corp', true)] } } },
      }
    ),
  });
  act(() => result.current.handleSearch('A'));
  expect(result.current.hasSearched).toBe(false);
  act(() => result.current.handleSearch('Al'));
  await waitFor(() =>
    expect(result.current.results.map(item => item.name)).toEqual(['Alice (User)', 'Alpha Corp (Organization)'])
  );
  expect(result.current.denied).toBe(false);
});

test.each([
  ['FORBIDDEN', true],
  ['INTERNAL', false],
] as const)('treats a %s search error appropriately', async (code, denied) => {
  handleError.mockClear();
  const { result } = renderHook(useAccountSearch, {
    wrapper: wrapper(
      {
        request: request('user'),
        result: { errors: [new GraphQLError('Account search failed', { extensions: { code } })] },
      },
      {
        request: request('organization'),
        result: { data: { actors: { edges: [] } } },
      }
    ),
  });
  act(() => result.current.handleSearch('Al'));
  await waitFor(() => expect(result.current.hasSearched && !result.current.loading).toBe(true));
  expect(result.current.denied).toBe(denied);
  expect(handleError).toHaveBeenCalledTimes(denied ? 0 : 1);
});
