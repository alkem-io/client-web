import { renderHook, waitFor } from '@testing-library/react';
import { beforeEach, describe, expect, it, vi } from 'vitest';
import { useConversationStorageConfig } from './useConversationStorageConfig';
import { DEFAULT_ALLOWED_ATTACHMENT_MIME_TYPES } from './validateAttachments';

const client = { getMediaConfig: vi.fn() };
vi.mock('@/core/matrix/activeClient', () => ({ useMatrixClient: () => client }));

describe('useConversationStorageConfig', () => {
  beforeEach(() => {
    client.getMediaConfig.mockReset().mockResolvedValue({ 'm.upload.size': 5 * 1024 * 1024 });
  });

  it('does not read a media limit until a room allows attachments', async () => {
    const { result, rerender } = renderHook(({ room }: { room?: string }) => useConversationStorageConfig(room), {
      initialProps: {},
    });
    expect(result.current.storageConfig).toBeUndefined();
    expect(client.getMediaConfig).not.toHaveBeenCalled();
    rerender({ room: 'room-1' });
    await waitFor(() =>
      expect(result.current.storageConfig).toEqual({
        allowedMimeTypes: DEFAULT_ALLOWED_ATTACHMENT_MIME_TYPES,
        maxFileSize: 5 * 1024 * 1024,
        canUpload: true,
      })
    );
    expect(client.getMediaConfig).toHaveBeenCalledExactlyOnceWith(true);
  });

  it('does not authorize uploads with an absent or refused media limit', async () => {
    client.getMediaConfig.mockRejectedValue(new Error('refused'));
    const { result } = renderHook(() => useConversationStorageConfig('room-1'));
    await waitFor(() => expect(client.getMediaConfig).toHaveBeenCalledOnce());
    expect(result.current.storageConfig).toBeUndefined();
  });
});
