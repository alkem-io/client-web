import { ApolloError } from '@apollo/client';
import { act, renderHook } from '@testing-library/react';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';

const harness = vi.hoisted(() => ({
  requestUpload: vi.fn(),
  detachFile: vi.fn(),
  reorderFile: vi.fn(),
  uploadVisual: vi.fn(),
  query: vi.fn(),
  handleError: vi.fn(),
  notify: vi.fn(),
}));

vi.mock('@apollo/client', async importOriginal => ({
  ...(await importOriginal<typeof import('@apollo/client')>()),
  useApolloClient: () => ({ query: harness.query }),
}));
vi.mock('react-i18next', () => ({ useTranslation: () => ({ t: (key: string) => key }) }));
vi.mock('@/core/ui/notifications/useNotification', () => ({ useNotification: () => harness.notify }));
vi.mock('@/core/apollo/hooks/useApolloErrorHandler', () => ({ useApolloErrorHandler: () => harness.handleError }));
vi.mock('@/core/apollo/generated-v2/apollo-hooks', () => ({
  PostDetailDocument: 'PostDetailDocument',
  useRequestVisualUploadMutation: () => [harness.requestUpload],
  useGalleryDetachFileMutation: () => [harness.detachFile],
  useGalleryReorderFileMutation: () => [harness.reorderFile],
}));
vi.mock('@/core/apollo/generated/apollo-hooks', () => ({
  useUploadVisualMutation: () => [harness.uploadVisual],
}));

import useUploadMediaGalleryVisuals from './useUploadMediaGalleryVisuals';

const ticket = { data: { requestUpload: { url: '/api/storage/bucket-1/files', token: 'signed' } } };
const image = new File(['bytes'], 'sunset.png', { type: 'image/png' });

const run = async (
  params: Parameters<ReturnType<typeof useUploadMediaGalleryVisuals>['uploadMediaGalleryVisuals']>[0]
) => {
  const { result } = renderHook(() => useUploadMediaGalleryVisuals());
  await act(() => result.current.uploadMediaGalleryVisuals(params));
  return result;
};

describe('useUploadMediaGalleryVisuals', () => {
  let fetchMock: ReturnType<typeof vi.fn>;

  beforeEach(() => {
    for (const fn of Object.values(harness)) fn.mockReset();
    harness.requestUpload.mockResolvedValue(ticket);
    harness.detachFile.mockResolvedValue({ data: { detachFile: { id: 'post-1' } } });
    harness.query.mockResolvedValue({ data: {} });
    fetchMock = vi.fn().mockResolvedValue({ ok: true });
    vi.stubGlobal('fetch', fetchMock);
  });

  afterEach(() => {
    vi.unstubAllGlobals();
  });

  it("uploads a new image into the post's gallery slot at its sortOrder, then PUTs the bytes", async () => {
    await run({ mediaGalleryId: 'post-1', visuals: [{ file: image, altText: 'Sunset', sortOrder: 3 }] });

    expect(harness.requestUpload).toHaveBeenCalledWith({
      variables: {
        owner: 'post-1',
        destination: 'gallery',
        sortOrder: 3,
        alt: 'Sunset',
        mime: 'image/png',
        size: image.size,
        displayName: 'sunset.png',
      },
    });
    expect(fetchMock).toHaveBeenCalledWith(
      '/api/storage/bucket-1/files',
      expect.objectContaining({ method: 'PUT', body: image })
    );
  });

  it('a new image without a sortOrder takes its form position, and its name as alt text', async () => {
    await run({ mediaGalleryId: 'post-1', visuals: [{ id: 'file-0', uri: '/api/files/file-0' }, { file: image }] });

    expect(harness.requestUpload).toHaveBeenCalledWith({
      variables: expect.objectContaining({ sortOrder: 1, alt: 'sunset.png' }),
    });
  });

  it('detaches an image removed from the form from the gallery', async () => {
    await run({
      mediaGalleryId: 'post-1',
      visuals: [{ id: 'file-1', uri: '/api/files/file-1' }],
      existingVisualIds: ['file-1', 'file-2'],
    });

    expect(harness.detachFile).toHaveBeenCalledTimes(1);
    expect(harness.detachFile).toHaveBeenCalledWith({ variables: { owner: 'post-1', file: 'file-2' } });
    expect(harness.requestUpload).not.toHaveBeenCalled();
  });

  it('re-uploads a template image from its URL into the new gallery', async () => {
    fetchMock.mockResolvedValueOnce({ ok: true, blob: async () => new Blob(['bytes'], { type: 'image/png' }) });

    await run({
      mediaGalleryId: 'post-2',
      visuals: [{ id: 'file-1', uri: '/api/files/file-1', name: 'map.png', sortOrder: 0 }],
      reuploadVisuals: true,
    });

    expect(fetchMock).toHaveBeenNthCalledWith(1, '/api/files/file-1');
    expect(harness.requestUpload).toHaveBeenCalledWith({
      variables: expect.objectContaining({ owner: 'post-2', destination: 'gallery', sortOrder: 0, alt: 'map.png' }),
    });
  });

  it('a reorder re-attaches every kept image in place at its new position, uploading and detaching nothing', async () => {
    await run({
      mediaGalleryId: 'post-1',
      visuals: [
        { id: 'file-2', uri: '/api/files/file-2', altText: 'Second', sortOrder: 0 },
        { id: 'file-1', uri: '/api/files/file-1', altText: 'First', sortOrder: 1 },
      ],
      existingVisualIds: ['file-1', 'file-2'],
      originalSortOrders: { 'file-1': 0, 'file-2': 0 },
    });

    expect(harness.reorderFile.mock.calls.map(([options]) => options.variables)).toEqual([
      { owner: 'post-1', file: 'file-2', displayName: 'file-2', sortOrder: 0, alt: 'Second' },
      { owner: 'post-1', file: 'file-1', displayName: 'file-1', sortOrder: 1, alt: 'First' },
    ]);
    expect(harness.detachFile).not.toHaveBeenCalled();
    expect(harness.requestUpload).not.toHaveBeenCalled();
    expect(fetchMock).not.toHaveBeenCalled();
  });

  it('an unchanged order re-attaches nothing', async () => {
    await run({
      mediaGalleryId: 'post-1',
      visuals: [{ id: 'file-1', uri: '/api/files/file-1' }, { file: image }],
      existingVisualIds: ['file-1'],
      originalSortOrders: { 'file-1': 0 },
    });

    expect(harness.reorderFile).not.toHaveBeenCalled();
    expect(harness.requestUpload).toHaveBeenCalledOnce();
  });

  it('re-reads the post afterwards so the gallery shows what was saved', async () => {
    await run({ mediaGalleryId: 'post-1', visuals: [{ file: image }] });

    expect(harness.query).toHaveBeenCalledWith({
      query: 'PostDetailDocument',
      variables: { id: 'post-1' },
      fetchPolicy: 'network-only',
    });
  });

  it("reports a refusal with the server's reason and a failed upload with the upload error, then still re-reads", async () => {
    const refusal = new ApolloError({ graphQLErrors: [{ message: 'forbidden', extensions: {} } as never] });
    harness.detachFile.mockRejectedValueOnce(refusal);
    fetchMock.mockResolvedValueOnce({ ok: false, status: 413 });

    await run({
      mediaGalleryId: 'post-1',
      visuals: [{ file: image }],
      existingVisualIds: ['file-2'],
    });

    expect(harness.handleError).toHaveBeenCalledWith(refusal);
    expect(harness.notify).toHaveBeenCalledWith('components.file-upload.file-upload-error', 'error');
    expect(harness.query).toHaveBeenCalledTimes(1);
  });

  it('does nothing without a gallery', async () => {
    await run({ mediaGalleryId: undefined, visuals: [{ file: image }] });

    expect(harness.requestUpload).not.toHaveBeenCalled();
    expect(harness.query).not.toHaveBeenCalled();
  });
});
