import { MockedProvider } from '@apollo/client/testing';
import { act, renderHook, waitFor } from '@testing-library/react';
import { beforeEach, describe, expect, it, vi } from 'vitest';
import { WhiteboardPreviewMode } from '@/core/apollo/generated/graphql-schema';
import {
  DocumentCollaborationMetadataDocument,
  UpdateWhiteboardPreviewSettingsDocument,
} from '@/core/apollo/generated-v2/apollo-hooks';
import { UpdatePolicy } from '@/core/apollo/generated-v2/graphql-schema';
import { createV2Cache } from '@/core/apollo/v2/createV2ApolloClient';
import { useDocumentCollaborationMetadata } from '../../realTimeCollaboration/CollaborationSettings/useDocumentCollaborationMetadata';
import useUpdateWhiteboardPreviewSettings from './useUpdateWhiteboardPreviewSettings';
import { readWhiteboardPreviewSettings } from './WhiteboardPreviewSettingsModel';

const notify = vi.fn();
vi.mock('react-i18next', () => ({ useTranslation: () => ({ t: (key: string) => key }) }));
vi.mock('@/core/ui/notifications/useNotification', () => ({ useNotification: () => notify }));

describe('useUpdateWhiteboardPreviewSettings', () => {
  beforeEach(() => vi.clearAllMocks());

  it.each([
    { mode: WhiteboardPreviewMode.Auto },
    { mode: WhiteboardPreviewMode.Custom, coordinates: { x: 1, y: 2, width: 30, height: 40 } },
    { mode: WhiteboardPreviewMode.Fixed, coordinates: { x: 5, y: 6, width: 70, height: 80 } },
  ])('writes $mode to the document and refreshes the crop used by the editor', async previewSettings => {
    const id = 'whiteboard';
    const saved = { ...previewSettings, mode: previewSettings.mode.toLowerCase() };
    const mocks = [
      {
        request: { query: DocumentCollaborationMetadataDocument, variables: { id, withWhiteboardSettings: true } },
        result: {
          data: {
            node: {
              __typename: 'Document',
              id,
              updatePolicy: UpdatePolicy.Owner,
              updatedAt: '2026-12-11T00:00:00Z',
              previewSettings: null,
              createdBy: null,
              can: { __typename: 'DocumentCan', rename: true },
            },
          },
        },
      },
      {
        request: {
          query: UpdateWhiteboardPreviewSettingsDocument,
          variables: { id, settings: { previewSettings: saved } },
        },
        result: { data: { updateDocument: { __typename: 'Document', id, previewSettings: saved } } },
      },
    ];
    const { result } = renderHook(
      () => ({
        document: useDocumentCollaborationMetadata(id, true),
        save: useUpdateWhiteboardPreviewSettings(id).updateWhiteboardPreviewSettings,
      }),
      {
        wrapper: ({ children }) => (
          <MockedProvider cache={createV2Cache()} mocks={mocks}>
            {children}
          </MockedProvider>
        ),
      }
    );
    await waitFor(() => expect(result.current.document?.previewSettings).toBeNull());
    await act(async () => expect(await result.current.save(previewSettings)).toBe(true));
    await waitFor(() =>
      expect(readWhiteboardPreviewSettings(result.current.document?.previewSettings)).toEqual(previewSettings)
    );
    expect(notify).not.toHaveBeenCalled();
  });

  it('reports a failed write once and lets the dialog stay open for retry', async () => {
    const id = 'whiteboard';
    const mocks = [
      {
        request: {
          query: UpdateWhiteboardPreviewSettingsDocument,
          variables: { id, settings: { previewSettings: { mode: 'auto' } } },
        },
        error: new Error('offline'),
      },
    ];
    const { result } = renderHook(() => useUpdateWhiteboardPreviewSettings(id), {
      wrapper: ({ children }) => <MockedProvider mocks={mocks}>{children}</MockedProvider>,
    });
    await act(async () =>
      expect(await result.current.updateWhiteboardPreviewSettings({ mode: WhiteboardPreviewMode.Auto })).toBe(false)
    );
    expect(notify).toHaveBeenCalledExactlyOnceWith('apollo.errors.generic', 'error');
  });
});
