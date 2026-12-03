import { renderHook } from '@testing-library/react';
import { describe, expect, it, vi } from 'vitest';

const storage = vi.hoisted(() => ({
  config: undefined as { storageBucketId: string; nativeOwner?: string } | undefined,
}));
vi.mock('@/domain/storage/StorageBucket/StorageConfigContext', () => ({
  useStorageConfigContext: () => storage.config,
}));
const nativeUpload = vi.hoisted(() => vi.fn());
const nativeOwner = vi.hoisted(() => vi.fn());
vi.mock('./useNativeMarkdownUpload', () => ({
  useNativeMarkdownUpload: (owner: string | undefined) => {
    nativeOwner(owner);
    return { onImageUpload: nativeUpload, iframeAllowedUrls: [], onError: vi.fn() };
  },
}));

import { useMarkdownEditorIntegration } from './useMarkdownEditorIntegration';

describe('useMarkdownEditorIntegration', () => {
  it('uploads to the owner of the ambient storage', async () => {
    nativeUpload.mockResolvedValueOnce('/api/files/file-1');
    storage.config = { storageBucketId: '', nativeOwner: 'space-1' };
    const { result } = renderHook(() => useMarkdownEditorIntegration());

    await expect(result.current.onImageUpload(new File(['x'], 'a.png'))).resolves.toBe('/api/files/file-1');
    expect(nativeOwner).toHaveBeenLastCalledWith('space-1');
  });

  it('names no owner while the storage is unresolved or refused', () => {
    storage.config = undefined;
    renderHook(() => useMarkdownEditorIntegration());
    expect(nativeOwner).toHaveBeenLastCalledWith(undefined);
  });
});
