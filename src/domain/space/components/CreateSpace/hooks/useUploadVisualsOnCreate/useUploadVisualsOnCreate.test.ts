import { ApolloError } from '@apollo/client';
import { renderHook } from '@testing-library/react';
import { afterEach, describe, expect, it, vi } from 'vitest';

const notify = vi.fn();
vi.mock('@/core/ui/notifications/useNotification', () => ({ useNotification: () => notify }));
vi.mock('@/core/logging/sentry/log', () => ({ error: vi.fn() }));

vi.mock('react-i18next', async importOriginal => ({
  ...(await importOriginal<typeof import('react-i18next')>()),
  useTranslation: () => ({
    t: (key: string, options?: { entity?: string }) => (options?.entity ? `${key}(${options.entity})` : key),
  }),
}));

vi.mock('@/core/apollo/hooks/useApolloErrorHandler', () => ({
  useServerErrorMessage: () => (error: unknown, fallback: string) =>
    (error as ApolloError | undefined)?.graphQLErrors?.[0]?.message ?? fallback,
}));

const requestUpload = vi.fn();
vi.mock('@/core/apollo/generated-v2/apollo-hooks', () => ({
  useRequestVisualUploadMutation: () => [requestUpload],
}));

import useUploadVisualsOnCreate from './useUploadVisualsOnCreate';

const created = 'components.visual-upload.entityCreatedErrorUploading(Space)';
const upload = (hook: ReturnType<typeof useUploadVisualsOnCreate>) =>
  hook.uploadVisuals('space-1', { avatar: { file: new File([''], 'a.png', { type: 'image/png' }), altText: '' } });
const ticket = { data: { requestUpload: { url: 'https://files.test/upload', token: 't' } } };

describe('useUploadVisualsOnCreate', () => {
  afterEach(() => {
    vi.clearAllMocks();
    vi.unstubAllGlobals();
  });

  it("a failed upload is one message: the entity was created, then the server's reason", async () => {
    requestUpload.mockRejectedValueOnce(
      new ApolloError({ graphQLErrors: [{ message: 'File too large', extensions: {} } as never] })
    );
    const { result } = renderHook(() => useUploadVisualsOnCreate({ entityName: 'Space' }));

    await upload(result.current);

    expect(notify).toHaveBeenCalledTimes(1);
    expect(notify).toHaveBeenCalledWith(`${created} File too large`, 'error');
  });

  it('a failure without a server reason still says the entity was created', async () => {
    requestUpload.mockResolvedValueOnce(ticket);
    vi.stubGlobal('fetch', vi.fn().mockResolvedValue({ ok: false, status: 503 }));
    const { result } = renderHook(() => useUploadVisualsOnCreate({ entityName: 'Space' }));

    await upload(result.current);

    expect(notify).toHaveBeenCalledTimes(1);
    expect(notify).toHaveBeenCalledWith(created, 'error');
  });

  it('a successful upload shows nothing', async () => {
    requestUpload.mockResolvedValueOnce(ticket);
    vi.stubGlobal('fetch', vi.fn().mockResolvedValue({ ok: true, status: 200 }));
    const { result } = renderHook(() => useUploadVisualsOnCreate({ entityName: 'Space' }));

    await upload(result.current);

    expect(requestUpload).toHaveBeenCalledTimes(1);
    expect(notify).not.toHaveBeenCalled();
  });
});
