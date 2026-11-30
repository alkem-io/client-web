import { MockedProvider, type MockedResponse } from '@apollo/client/testing';
import { act, renderHook, waitFor } from '@testing-library/react';
import type { PropsWithChildren } from 'react';
import { expect, it, vi } from 'vitest';
import { NativeAccountSpaceCandidatesDocument } from '@/core/apollo/generated-v2/apollo-hooks';
import { createV2Cache } from '@/core/apollo/v2/createV2ApolloClient';
import { useAccountSpaceCandidates } from '@/main/crdPages/space/callout/useAccountSpaceCandidates';

const host = 'host';
const query = NativeAccountSpaceCandidatesDocument;
const node = (id: string, depth: number, parent: string | null) => ({
  __typename: 'Space',
  id,
  depth,
  parent: parent && { __typename: 'Space', id: parent },
  about: { __typename: 'About', displayName: id },
});
const page = (row: ReturnType<typeof node>, endCursor: string | null) => ({
  data: {
    spaces: {
      __typename: 'SpaceConnection',
      edges: [{ __typename: 'SpaceEdge', node: row }],
      pageInfo: { __typename: 'PageInfo', hasNextPage: !!endCursor, endCursor },
    },
  },
});
const firstRequest = { query, variables: { hostSpaceId: host } };
const nextRequest = { query, variables: { hostSpaceId: host, after: 'next' } };
const renderPicker = (mocks: MockedResponse[]) => {
  function Wrapper({ children }: PropsWithChildren) {
    return (
      <MockedProvider mocks={mocks} cache={createV2Cache()}>
        {children}
      </MockedProvider>
    );
  }

  return renderHook(() => useAccountSpaceCandidates({ hostSpaceId: host }), { wrapper: Wrapper });
};

it('reads the host account once per cursor and resolves ancestry across pages before exposing candidates', async () => {
  const continuation = vi.fn(() => page(node(host, 0, null), null));
  const { result } = renderPicker([
    { request: firstRequest, result: page(node('child', 1, host), 'next') },
    { request: nextRequest, result: continuation },
  ]);
  expect(result.current.loading).toBe(true);
  expect(result.current.candidates).toEqual([]);
  await waitFor(() => expect(result.current.loading).toBe(false));
  expect(result.current.error).toBeUndefined();
  expect(result.current.candidates).toMatchObject([
    { id: host, isHost: true },
    { id: 'child', ancestorPath: [{ id: host }], inHostTree: true },
  ]);
  expect(continuation).toHaveBeenCalledTimes(1);
});

it('shows a failed continuation and replaces the candidate set when it is refetched', async () => {
  const { result } = renderPicker([
    { request: firstRequest, result: page(node('child', 1, host), 'next') },
    { request: nextRequest, error: new Error('Continuation failed') },
    { request: firstRequest, result: page(node(host, 0, null), null) },
  ]);
  await waitFor(() => expect(result.current.error?.message).toBe('Continuation failed'));
  expect(result.current.loading).toBe(false);
  expect(result.current.candidates).toEqual([]);

  act(() => result.current.refetch());
  await waitFor(() => expect(result.current.candidates.map(candidate => candidate.id)).toEqual([host]));
  expect(result.current.error).toBeUndefined();
});
