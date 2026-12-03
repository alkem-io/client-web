import { ApolloError } from '@apollo/client';
import { act, renderHook } from '@testing-library/react';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { FileUploadRejection } from '@/crd/lib/fileSelection';

vi.mock('react-i18next', () => ({ useTranslation: () => ({ t: (key: string) => key }) }));
const requestUpload = vi.hoisted(() => vi.fn());
vi.mock('@/core/apollo/generated-v2/apollo-hooks', () => ({ useRequestVisualUploadMutation: () => [requestUpload] }));
const handleError = vi.hoisted(() => vi.fn());
vi.mock('@/core/apollo/hooks/useApolloErrorHandler', () => ({ useApolloErrorHandler: () => handleError }));
const notify = vi.hoisted(() => vi.fn());
vi.mock('@/core/ui/notifications/useNotification', () => ({ useNotification: () => notify }));

import { useNativeReferenceFileUpload } from './useNativeReferenceFileUpload';

const limits = { maxFileSize: 1024, allowedMimeTypes: ['application/pdf', 'image/png'], canUpload: true };
const pdf = () => new File(['%PDF'], 'brief.pdf', { type: 'application/pdf' });
const fetchMock = vi.fn();

beforeEach(() => {
  requestUpload.mockReset().mockResolvedValue({
    data: { requestUpload: { __typename: 'UploadToken', token: 'tok', url: '/api/storage/bucket/files' } },
  });
  handleError.mockReset();
  notify.mockReset();
  fetchMock.mockReset().mockResolvedValue(new Response(JSON.stringify({ id: 'file-1' }), { status: 201 }));
  vi.stubGlobal('fetch', fetchMock);
});

afterEach(() => vi.unstubAllGlobals());

describe('useNativeReferenceFileUpload', () => {
  it('uploads the file as an attachment of the owner and answers its file URL', async () => {
    const { result } = renderHook(() => useNativeReferenceFileUpload('owner-1', limits));
    expect(result.current.accept).toBe('.pdf,.png');
    let url: string | null = null;
    await act(async () => {
      url = (await result.current.onFileUpload?.(pdf())) ?? null;
    });
    expect(url).toBe('/api/files/file-1');
    expect(requestUpload).toHaveBeenCalledWith({
      variables: {
        owner: 'owner-1',
        mime: 'application/pdf',
        size: 4,
        destination: 'attachment',
        displayName: 'brief.pdf',
      },
    });
    expect(fetchMock).toHaveBeenCalledWith(
      '/api/storage/bucket/files',
      expect.objectContaining({ method: 'PUT', headers: expect.objectContaining({ Authorization: 'Bearer tok' }) })
    );
    expect(notify).toHaveBeenCalledWith('components.file-upload.file-upload-success', 'success');
    expect(result.current.uploading).toBe(false);
  });

  it('refuses an oversized file before sending it, loudly or silently', async () => {
    const { result } = renderHook(() => useNativeReferenceFileUpload('owner-1', { ...limits, maxFileSize: 2 }));
    await act(async () => {
      expect(await result.current.onFileUpload?.(pdf())).toBeNull();
    });
    expect(notify).toHaveBeenCalledWith('components.file-upload.file-size-error', 'error');
    await expect(result.current.onFileUpload?.(pdf(), { silent: true })).rejects.toBeInstanceOf(FileUploadRejection);
    expect(requestUpload).not.toHaveBeenCalled();
  });

  it("shows the server's refusal once, and silently rejects it for a multi-file selection", async () => {
    const refusal = new ApolloError({ graphQLErrors: [{ message: 'forbidden' } as never] });
    requestUpload.mockRejectedValue(refusal);
    const { result } = renderHook(() => useNativeReferenceFileUpload('owner-1', limits));
    await act(async () => {
      expect(await result.current.onFileUpload?.(pdf())).toBeNull();
    });
    expect(handleError).toHaveBeenCalledExactlyOnceWith(refusal);
    await expect(result.current.onFileUpload?.(pdf(), { silent: true })).rejects.toBeInstanceOf(FileUploadRejection);
    expect(fetchMock).not.toHaveBeenCalled();
  });

  it('reports a failed PUT with the upload error', async () => {
    fetchMock.mockResolvedValue(new Response(null, { status: 500 }));
    const { result } = renderHook(() => useNativeReferenceFileUpload('owner-1', limits));
    await act(async () => {
      expect(await result.current.onFileUpload?.(pdf())).toBeNull();
    });
    expect(notify).toHaveBeenCalledWith('components.file-upload.file-upload-error', 'error');
  });

  it('offers no upload without an owner or the upload verdict', () => {
    expect(
      renderHook(() => useNativeReferenceFileUpload(undefined, limits)).result.current.onFileUpload
    ).toBeUndefined();
    const refused = renderHook(() => useNativeReferenceFileUpload('owner-1', { ...limits, canUpload: false }));
    expect(refused.result.current.onFileUpload).toBeUndefined();
    expect(refused.result.current.canUpload).toBe(false);
  });
});
