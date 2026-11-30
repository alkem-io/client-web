/** @vitest-environment jsdom */
import { MockedProvider } from '@apollo/client/testing';
import { act, renderHook, waitFor } from '@testing-library/react';
import type { PropsWithChildren } from 'react';
import { expect, it } from 'vitest';
import {
  DocumentCollaborationMetadataDocument,
  UpdateDocumentCollaborationPolicyDocument,
  useUpdateDocumentCollaborationPolicyMutation,
} from '@/core/apollo/generated-v2/apollo-hooks';
import { UpdatePolicy } from '@/core/apollo/generated-v2/graphql-schema';
import { createV2Cache } from '@/core/apollo/v2/createV2ApolloClient';
import { useDocumentCollaborationMetadata } from './useDocumentCollaborationMetadata';

it.each([false, true])('keeps the document metadata after a policy write (include date: %s)', async withUpdatedAt => {
  const id = 'document';
  const updatedAt = '2026-11-28T00:00:00Z';
  const node = { __typename: 'Document', id, updatePolicy: UpdatePolicy.Owner };
  const mocks = [
    {
      request: { query: DocumentCollaborationMetadataDocument, variables: { id, withUpdatedAt } },
      result: { data: { node: withUpdatedAt ? { ...node, updatedAt } : node } },
    },
    {
      request: {
        query: UpdateDocumentCollaborationPolicyDocument,
        variables: { id, policy: UpdatePolicy.Admins },
      },
      result: { data: { updateDocument: { ...node, updatePolicy: UpdatePolicy.Admins } } },
    },
  ];
  function Wrapper({ children }: PropsWithChildren) {
    return (
      <MockedProvider cache={createV2Cache()} mocks={mocks}>
        {children}
      </MockedProvider>
    );
  }
  const { result } = renderHook(
    () => ({
      document: useDocumentCollaborationMetadata(id, withUpdatedAt),
      update: useUpdateDocumentCollaborationPolicyMutation()[0],
    }),
    { wrapper: Wrapper }
  );
  await waitFor(() => expect(result.current.document?.updatePolicy).toBe(UpdatePolicy.Owner));
  await act(async () => {
    await result.current.update({ variables: { id, policy: UpdatePolicy.Admins } });
  });
  await waitFor(() => expect(result.current.document?.updatePolicy).toBe(UpdatePolicy.Admins));
  expect(result.current.document?.updatedAt).toBe(withUpdatedAt ? updatedAt : undefined);
});
