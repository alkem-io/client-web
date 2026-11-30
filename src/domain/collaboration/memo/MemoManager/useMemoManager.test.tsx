import { MockedProvider, type MockedResponse } from '@apollo/client/testing';
import { renderHook, waitFor } from '@testing-library/react';
import type { ReactNode } from 'react';
import { describe, expect, it } from 'vitest';
import { AuthorizationPrivilege } from '@/core/apollo/generated/graphql-schema';
import { MemoDocumentDocument } from '@/core/apollo/generated-v2/apollo-hooks';
import useMemoManager from './useMemoManager';

const served = (can: { edit: boolean; rename: boolean; delete: boolean; sign: boolean }): MockedResponse => ({
  request: { query: MemoDocumentDocument, variables: { id: 'memo-1' } },
  result: {
    data: {
      node: {
        __typename: 'Document',
        id: 'memo-1',
        url: '/memo-1',
        about: { __typename: 'About', displayName: 'Board decision' },
        can: { __typename: 'DocumentCan', ...can },
      },
    },
  },
});

const render = (mocks: MockedResponse[]) =>
  renderHook(() => useMemoManager({ id: 'memo-1' }), {
    wrapper: ({ children }: { children: ReactNode }) => <MockedProvider mocks={mocks}>{children}</MockedProvider>,
  });

describe('useMemoManager', () => {
  it("reads the memo from the native Document node, with the editor writable on the server's edit verdict", async () => {
    const { result } = render([served({ edit: true, rename: true, delete: false, sign: true })]);
    await waitFor(() => expect(result.current.memo).toBeDefined());
    expect(result.current.memo).toEqual({
      id: 'memo-1',
      displayName: 'Board decision',
      url: '/memo-1',
      myPrivileges: [
        AuthorizationPrivilege.Contribute,
        AuthorizationPrivilege.UpdateContent,
        AuthorizationPrivilege.Update,
      ],
      canSign: true,
    });
  });

  it('keeps the editor read-only, rename and delete hidden and Sign off when the server refuses them', async () => {
    const { result } = render([served({ edit: false, rename: false, delete: false, sign: false })]);
    await waitFor(() => expect(result.current.memo).toBeDefined());
    expect(result.current.memo?.myPrivileges).toEqual([]);
    expect(result.current.memo?.canSign).toBe(false);
  });
});
