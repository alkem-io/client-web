/** @vitest-environment jsdom */
import { MockedProvider } from '@apollo/client/testing';
import { act, render, renderHook, screen, waitFor } from '@testing-library/react';
import type { PropsWithChildren } from 'react';
import { expect, it, vi } from 'vitest';
import {
  DocumentCollaborationMetadataDocument,
  UpdateDocumentCollaborationPolicyDocument,
  useUpdateDocumentCollaborationPolicyMutation,
} from '@/core/apollo/generated-v2/apollo-hooks';
import { UpdatePolicy } from '@/core/apollo/generated-v2/graphql-schema';
import { createV2Cache } from '@/core/apollo/v2/createV2ApolloClient';
import { useWhiteboardViewState } from '@/domain/collaboration/whiteboard/WhiteboardsManagement/useWhiteboardViewState';
import { CrdCollaborationSettings } from '@/main/crdPages/whiteboard/CrdCollaborationSettings';
import { useDocumentCollaborationMetadata } from './useDocumentCollaborationMetadata';

vi.mock('react-i18next', () => ({ useTranslation: () => ({ t: (key: string) => key }) }));
vi.mock('@/core/ui/notifications/useNotification', () => ({ useNotification: () => vi.fn() }));
vi.mock('@/domain/collaboration/whiteboard/hooks/useWhiteboardGuestAccess', () => ({
  default: () => ({}),
}));
vi.mock('@/domain/collaboration/whiteboard/containers/useWhiteboardActions', () => ({
  default: () => ({ state: {}, actions: {} }),
}));

it.each([false, true])('keeps the owner after a policy write (whiteboard: %s)', async withWhiteboardSettings => {
  const id = 'document';
  const updatedAt = '2026-11-28T00:00:00Z';
  const createdBy = {
    __typename: 'User',
    id: 'author',
    url: 'https://example.org/user/author',
    about: { __typename: 'About', displayName: 'Board author' },
  };
  const node = { __typename: 'Document', id, updatePolicy: UpdatePolicy.Owner };
  const mocks = [
    {
      request: { query: DocumentCollaborationMetadataDocument, variables: { id, withWhiteboardSettings } },
      result: {
        data: {
          node: withWhiteboardSettings
            ? { ...node, createdBy, updatedAt, previewSettings: null, can: { __typename: 'DocumentCan', rename: true } }
            : { ...node, createdBy },
        },
      },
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
      document: useDocumentCollaborationMetadata(id, withWhiteboardSettings),
      update: useUpdateDocumentCollaborationPolicyMutation()[0],
    }),
    { wrapper: Wrapper }
  );
  await waitFor(() => expect(result.current.document?.updatePolicy).toBe(UpdatePolicy.Owner));
  await act(async () => {
    await result.current.update({ variables: { id, policy: UpdatePolicy.Admins } });
  });
  await waitFor(() => expect(result.current.document?.updatePolicy).toBe(UpdatePolicy.Admins));
  expect(result.current.document?.updatedAt).toBe(withWhiteboardSettings ? updatedAt : undefined);
  expect(result.current.document?.createdBy).toEqual(createdBy);
});

it.each([true, false])('uses the whiteboard update verdict to gate its Share settings (%s)', async rename => {
  const id = 'board';
  const mocks = [
    {
      request: { query: DocumentCollaborationMetadataDocument, variables: { id, withWhiteboardSettings: true } },
      result: {
        data: {
          node: {
            __typename: 'Document',
            id,
            updatePolicy: UpdatePolicy.Admins,
            updatedAt: '2026-12-11T00:00:00Z',
            createdBy: null,
            previewSettings: null,
            can: { __typename: 'DocumentCan', rename },
          },
        },
      },
    },
  ];
  const { result } = renderHook(
    () => useWhiteboardViewState({ whiteboard: { id, nameID: 'board' }, authorization: undefined }),
    {
      wrapper: ({ children }) => (
        <MockedProvider cache={createV2Cache()} mocks={mocks}>
          {children}
        </MockedProvider>
      ),
    }
  );
  await waitFor(() => expect(result.current.hasUpdatePrivileges).toBe(rename));
  expect(result.current.updatePolicy).toBe(UpdatePolicy.Admins);
  expect(result.current.documentOwner).toBeNull();
});

it('shows the returned creator in document Share settings', () => {
  render(
    <MockedProvider cache={createV2Cache()}>
      <CrdCollaborationSettings
        element={{ id: 'board' }}
        elementType="whiteboard"
        documentOwner={{ about: { displayName: 'Board author' }, url: '/user/board-author' }}
        updatePolicy={UpdatePolicy.Owner}
      />
    </MockedProvider>
  );
  expect(screen.getByRole('link', { name: /Board author/ })).toHaveAttribute('href', '/user/board-author');
});
