import { ApolloError } from '@apollo/client';
import { act, renderHook } from '@testing-library/react';
import { afterEach, beforeEach, describe, expect, test, vi } from 'vitest';
import { FileUploadRejection } from '@/crd/lib/fileSelection';
import type { StorageConfig } from '@/domain/storage/StorageBucket/useStorageConfig';
import { useReferenceFileUpload } from './useReferenceFileUpload';

const requestUploadMock = vi.fn();
const fetchMock = vi.fn();
const notifyMock = vi.fn();

vi.mock('react-i18next', () => ({
  useTranslation: () => ({ t: (key: string) => key }),
}));
vi.mock('@/core/apollo/generated-v2/apollo-hooks', () => ({
  useRequestVisualUploadMutation: () => [requestUploadMock],
}));
vi.mock('@/core/ui/notifications/useNotification', () => ({
  useNotification: () => notifyMock,
}));

// The native client has no global error link: a refused non-silent upload is reported through the Apollo handler.
const handleErrorMock = vi.fn();
vi.mock('@/core/apollo/hooks/useApolloErrorHandler', async importOriginal => ({
  ...(await importOriginal<typeof import('@/core/apollo/hooks/useApolloErrorHandler')>()),
  useApolloErrorHandler: () => handleErrorMock,
}));

const ticket = { data: { requestUpload: { token: 'tok', url: '/api/storage/bucket/files' } } };
const published = (id: string) => new Response(JSON.stringify({ id }), { status: 201 });

const baseConfig: StorageConfig = {
  storageBucketId: '',
  nativeOwner: 'owner-1',
  allowedMimeTypes: [],
  maxFileSize: 1024,
  canUpload: true,
};

beforeEach(() => {
  notifyMock.mockReset();
  handleErrorMock.mockReset();
  requestUploadMock.mockReset().mockResolvedValue(ticket);
  fetchMock.mockReset().mockImplementation(async () => published('file-1'));
  vi.stubGlobal('fetch', fetchMock);
});
afterEach(() => vi.unstubAllGlobals());

describe('useReferenceFileUpload accept derivation', () => {
  test('offers .ics when text/calendar is allowed (server#6159 / server#6194)', () => {
    const { result } = renderHook(() =>
      useReferenceFileUpload({ ...baseConfig, allowedMimeTypes: ['application/pdf', 'text/calendar'] })
    );

    expect(result.current.accept?.split(',')).toContain('.ics');
    expect(result.current.accept?.split(',')).toContain('.pdf');
  });

  test('does not offer .ics when text/calendar is not allowed', () => {
    const { result } = renderHook(() =>
      useReferenceFileUpload({ ...baseConfig, allowedMimeTypes: ['application/pdf'] })
    );

    expect(result.current.accept?.split(',')).not.toContain('.ics');
  });
});

describe('useReferenceFileUpload upload', () => {
  const file = new File(['x'], 'ref.pdf', { type: 'application/pdf' });
  const oversized = new File(['x'.repeat(2048)], 'big.pdf', { type: 'application/pdf' });

  test("attaches the file to the storage's owner and answers its file URL", async () => {
    const { result } = renderHook(() => useReferenceFileUpload(baseConfig));

    await expect(result.current.onFileUpload?.(file)).resolves.toBe('/api/files/file-1');
    expect(requestUploadMock).toHaveBeenCalledWith({
      variables: {
        owner: 'owner-1',
        destination: 'attachment',
        mime: 'application/pdf',
        size: 1,
        displayName: 'ref.pdf',
      },
    });
    expect(notifyMock).toHaveBeenCalledWith('components.file-upload.file-upload-success', 'success');
  });

  test("shows the server's reason once for a refused upload", async () => {
    const refusal = new ApolloError({ graphQLErrors: [{ message: 'File type not allowed' }] });
    requestUploadMock.mockRejectedValueOnce(refusal);
    const { result } = renderHook(() => useReferenceFileUpload(baseConfig));

    await expect(result.current.onFileUpload?.(file)).resolves.toBeNull();
    expect(notifyMock).not.toHaveBeenCalled();
    expect(handleErrorMock).toHaveBeenCalledExactlyOnceWith(refusal);
  });

  test('a silent upload resolves to the URL and notifies nothing; its failures reject as failed', async () => {
    const { result } = renderHook(() => useReferenceFileUpload(baseConfig));

    await expect(result.current.onFileUpload?.(file, { silent: true })).resolves.toBe('/api/files/file-1');
    requestUploadMock.mockRejectedValueOnce(new Error('network'));
    const refused = await result.current.onFileUpload?.(file, { silent: true }).catch(error => error);
    expect(refused).toBeInstanceOf(FileUploadRejection);
    expect(refused.reason).toEqual({ kind: 'failed' });
    fetchMock.mockResolvedValueOnce(new Response(null, { status: 500 }));
    const unpublished = await result.current.onFileUpload?.(file, { silent: true }).catch(error => error);
    expect(unpublished.reason).toEqual({ kind: 'failed' });
    expect(notifyMock).not.toHaveBeenCalled();
    expect(handleErrorMock).not.toHaveBeenCalled();
  });

  test('an oversized file is refused before anything is sent, loudly or silently', async () => {
    const { result } = renderHook(() => useReferenceFileUpload(baseConfig));

    await expect(result.current.onFileUpload?.(oversized)).resolves.toBeNull();
    expect(notifyMock).toHaveBeenCalledWith('components.file-upload.file-size-error', 'error');
    const rejection = await result.current.onFileUpload?.(oversized, { silent: true }).catch(error => error);
    expect(rejection.reason).toEqual({ kind: 'size', maxBytes: 1024 });
    expect(requestUploadMock).not.toHaveBeenCalled();
    expect(result.current.uploading).toBe(false);
  });
});

describe('useReferenceFileUpload type check (silent only, declared type against the bucket list)', () => {
  const typed = (type: string) => new File(['x'], 'file', { type });
  const allowed = ['application/pdf', 'text/csv'];

  test('a silent file of an unlisted or empty type rejects as type and sends nothing', async () => {
    const { result } = renderHook(() => useReferenceFileUpload({ ...baseConfig, allowedMimeTypes: allowed }));

    for (const type of ['application/zip', '']) {
      const rejection = await result.current.onFileUpload?.(typed(type), { silent: true }).catch(error => error);
      expect(rejection.reason).toEqual({ kind: 'type' });
    }
    expect(requestUploadMock).not.toHaveBeenCalled();
  });

  test('a one-file (non-silent) upload sends any type, and an empty list rejects no type', async () => {
    const listed = renderHook(() => useReferenceFileUpload({ ...baseConfig, allowedMimeTypes: allowed }));
    await expect(listed.result.current.onFileUpload?.(typed('text/plain'))).resolves.toBe('/api/files/file-1');
    const open = renderHook(() => useReferenceFileUpload(baseConfig));
    await expect(open.result.current.onFileUpload?.(typed('application/zip'), { silent: true })).resolves.toBe(
      '/api/files/file-1'
    );
  });
});

describe('useReferenceFileUpload uploading', () => {
  test('is true from the first unsettled call to the last settlement', async () => {
    const file = new File(['x'], 'ref.pdf', { type: 'application/pdf' });
    let settle: () => void = () => {};
    requestUploadMock.mockReturnValueOnce(new Promise(resolve => (settle = () => resolve(ticket))));
    const { result } = renderHook(() => useReferenceFileUpload(baseConfig));
    expect(result.current.uploading).toBe(false);

    let call: Promise<unknown> = Promise.resolve();
    act(() => {
      call = result.current.onFileUpload?.(file) ?? call;
    });
    expect(result.current.uploading).toBe(true);

    await act(async () => {
      settle();
      await call;
    });
    expect(result.current.uploading).toBe(false);
  });
});

describe('useReferenceFileUpload refused storage read', () => {
  const unavailable = new ApolloError({ graphQLErrors: [{ message: 'Storage is not served yet' }] });
  const refused: StorageConfig = { ...baseConfig, nativeOwner: undefined, canUpload: false, unavailable };

  test('keeps the paperclip and shows the refusal, sending nothing', async () => {
    const { result } = renderHook(() => useReferenceFileUpload(refused));

    expect(result.current.canUpload).toBe(false);
    await expect(result.current.onFileUpload?.(new File(['x'], 'ref.pdf'))).resolves.toBeNull();
    expect(handleErrorMock).toHaveBeenCalledExactlyOnceWith(unavailable);
    const rejection = await result.current
      .onFileUpload?.(new File(['x'], 'ref.pdf'), { silent: true })
      .catch(error => error);
    expect(rejection.reason).toMatchObject({ kind: 'unavailable' });
    expect(requestUploadMock).not.toHaveBeenCalled();
  });
});
