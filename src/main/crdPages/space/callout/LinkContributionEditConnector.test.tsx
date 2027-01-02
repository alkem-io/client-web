import { ApolloError } from '@apollo/client';
import { act, fireEvent, render, screen, waitFor } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { afterEach, beforeEach, describe, expect, test, vi } from 'vitest';
import { LinkContributionEditConnector } from './LinkContributionEditConnector';

const updatePostMock = vi.hoisted(() => vi.fn());
const uploadFileMock = vi.hoisted(() => vi.fn());
const refetchQueries = vi.hoisted(() => vi.fn().mockResolvedValue([]));
vi.mock('@apollo/client', async importOriginal => ({
  ...(await importOriginal<typeof import('@apollo/client')>()),
  useApolloClient: () => ({ refetchQueries }),
}));
vi.mock('@/core/apollo/generated-v2/apollo-hooks', async importOriginal => ({
  ...(await importOriginal<typeof import('@/core/apollo/generated-v2/apollo-hooks')>()),
  useCalloutDeletePostMutation: () => [vi.fn()],
  // the link response's own post: About plus its one link (edit_schema {uri, title})
  useSettingsUpdateTemplatePostMutation: () => [updatePostMock],
  useRequestVisualUploadMutation: () => [uploadFileMock],
}));
vi.mock('react-i18next', () => {
  const t = (key: string) => key;
  return { useTranslation: () => ({ t }), Trans: () => null };
});

const deleteDocumentMock = vi.fn();
// The upload grant's PUT answers the published file (server cmd/file/upload.go).
const uploadGrant = { data: { requestUpload: { token: 'tok', url: '/api/storage/bucket/files' } } };
const fetchMock = vi.fn(async () => ({ ok: true, json: async () => ({ id: 'doc-1' }) }));

const notifyMock = vi.fn();
// The native client has no global error link: the upload reports a failure once through the Apollo handler.
const handleErrorMock = vi.hoisted(() => vi.fn());
vi.mock('@/core/apollo/hooks/useApolloErrorHandler', async importOriginal => ({
  ...(await importOriginal<typeof import('@/core/apollo/hooks/useApolloErrorHandler')>()),
  useApolloErrorHandler: () => handleErrorMock,
}));
vi.mock('@/core/ui/notifications/useNotification', () => ({
  useNotification: () => notifyMock,
}));

vi.mock('@/domain/storage/StorageBucket/StorageConfigContext', () => ({
  StorageConfigContextProvider: ({ children }: { children: React.ReactNode }) => children,
  useStorageConfigContext: () => ({
    storageBucketId: '',
    nativeOwner: 'callout-1',
    allowedMimeTypes: [],
    maxFileSize: 0,
    canUpload: true,
  }),
}));

vi.mock('./LinkTermsHelper', () => ({ LinkTermsHelper: () => null }));

const target = {
  contributionId: 'contribution-1',
  url: 'https://old',
  displayName: 'Old',
  description: '',
};

const renderConnector = () => {
  const onClose = vi.fn();
  render(<LinkContributionEditConnector calloutId="callout-1" target={target} onClose={onClose} />);
  return { onClose };
};

const replaceFile = async () => {
  const input = document.querySelector('input[type="file"]') as HTMLInputElement;
  await act(async () => {
    fireEvent.change(input, { target: { files: [new File(['x'], 'new.pdf')] } });
  });
};

beforeEach(() => vi.stubGlobal('fetch', fetchMock));
afterEach(() => {
  vi.clearAllMocks();
  uploadFileMock.mockReset();
  vi.unstubAllGlobals();
});

describe('LinkContributionEditConnector — the client deletes no upload', () => {
  test('replacing the file and then cancelling sends no deleteDocument', async () => {
    const user = userEvent.setup();
    uploadFileMock.mockResolvedValue(uploadGrant);
    const { onClose } = renderConnector();

    await replaceFile();
    await waitFor(() => expect(screen.getByLabelText('callout.linkUrlLabel')).toHaveValue('/api/files/doc-1'));
    await user.click(screen.getByRole('button', { name: 'dialogs.cancel' }));
    await user.click(await screen.findByRole('button', { name: 'dialogs.discardChanges.confirm' }));

    expect(onClose).toHaveBeenCalled();
    expect(deleteDocumentMock).not.toHaveBeenCalled();
  });

  test('replacing the file and then saving sends today’s update and no deleteDocument', async () => {
    const user = userEvent.setup();
    uploadFileMock.mockResolvedValue(uploadGrant);
    updatePostMock.mockResolvedValue({});
    refetchQueries.mockRejectedValueOnce(new Error('stage feed unavailable'));
    const { onClose } = renderConnector();

    await replaceFile();
    await waitFor(() => expect(screen.getByLabelText('callout.linkUrlLabel')).toHaveValue('/api/files/doc-1'));
    await user.click(screen.getByRole('button', { name: 'callout.linkSave' }));

    await waitFor(() => expect(updatePostMock).toHaveBeenCalledTimes(1));
    expect(updatePostMock).toHaveBeenCalledWith({
      variables: {
        id: 'contribution-1',
        about: { displayName: 'new.pdf', description: undefined },
        content: { uri: '/api/files/doc-1', title: 'new.pdf' },
      },
    });
    expect(deleteDocumentMock).not.toHaveBeenCalled();
    await waitFor(() => expect(onClose).toHaveBeenCalledOnce());
  });

  test("a refused upload shows the server's reason once and keeps the link", async () => {
    const failure = new ApolloError({ graphQLErrors: [{ message: 'refused' }] });
    handleErrorMock.mockClear();
    uploadFileMock.mockRejectedValue(failure);
    renderConnector();

    await replaceFile();
    await waitFor(() => expect(uploadFileMock).toHaveBeenCalledTimes(1));

    expect(notifyMock).not.toHaveBeenCalledWith(expect.anything(), 'error');
    expect(handleErrorMock).toHaveBeenCalledExactlyOnceWith(failure);
    expect(screen.getByLabelText('callout.linkUrlLabel')).toHaveValue('https://old');
  });
});
