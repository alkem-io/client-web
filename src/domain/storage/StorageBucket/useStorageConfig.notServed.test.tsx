import { ApolloClient, ApolloLink, ApolloProvider, Observable } from '@apollo/client';
import { act, renderHook, waitFor } from '@testing-library/react';
import type { PropsWithChildren } from 'react';
import { describe, expect, it, vi } from 'vitest';
import { NOT_AVAILABLE_YET_KEY } from '@/core/apollo/hooks/nativeErrorWording';
import { createV2Cache } from '@/core/apollo/v2/createV2ApolloClient';
import { FileUploadRejection } from '@/crd/lib/fileSelection';
import { useReferenceFileUpload } from '@/main/crdPages/utils/useReferenceFileUpload';
import { StorageConfigContextProvider, useStorageConfigContext } from './StorageConfigContext';

const notify = vi.hoisted(() => vi.fn());
vi.mock('react-i18next', async importOriginal => ({
  ...(await importOriginal<typeof import('react-i18next')>()),
  useTranslation: () => ({ t: (key: string) => key, i18n: { language: 'en' } }),
}));
vi.mock('@/core/ui/notifications/useNotification', () => ({ useNotification: () => notify }));

// The native server's schema refusal of an operation it does not serve yet (422, located, no field path).
const notServed = { message: 'not served', locations: [{ line: 1, column: 1 }], extensions: { code: 'VALIDATION' } };

describe('a space storage read the native server does not serve yet (round-3 finding 2)', () => {
  it('keeps the reference paperclip and shows the refused lookup without sending an upload to a made-up bucket', async () => {
    const requests: string[] = [];
    const client = new ApolloClient({
      cache: createV2Cache(),
      link: new ApolloLink(
        operation =>
          new Observable(observer => {
            requests.push(operation.operationName);
            observer.next({ errors: [notServed] });
            observer.complete();
          })
      ),
    });
    const wrapper = ({ children }: PropsWithChildren) => (
      <ApolloProvider client={client}>
        <StorageConfigContextProvider locationType="space" spaceId="space-1">
          {children}
        </StorageConfigContextProvider>
      </ApolloProvider>
    );
    const { result } = renderHook(() => useReferenceFileUpload(useStorageConfigContext()), { wrapper });

    // The read is sent (upstream useStorageConfig, no force-skip) and, refused, the upload control stays; no upload
    // privilege is made up.
    await waitFor(() => expect(result.current.onFileUpload).toBeDefined());
    expect(result.current.canUpload).toBe(false);
    expect(requests).toContain('SpaceStorageConfig');

    let uri: string | null | undefined;
    await act(async () => {
      uri = await result.current.onFileUpload?.(new File(['x'], 'a.txt', { type: 'text/plain' }));
    });
    expect(uri).toBeNull();
    // No bucket was served, so nothing is uploaded: the refused lookup is what the visitor sees.
    expect(requests).not.toContain('UploadFile');
    expect(notify).toHaveBeenCalledWith(NOT_AVAILABLE_YET_KEY, 'error', undefined);

    // A multi-file selection uploads each file silently: each is left out with the refusal itself, not a generic
    // "the upload failed", and still nothing is sent.
    const silent = await Promise.allSettled(
      ['b.txt', 'c.txt'].map(name =>
        result.current.onFileUpload!(new File(['x'], name, { type: 'text/plain' }), { silent: true })
      )
    );
    for (const outcome of silent) {
      expect(outcome.status).toBe('rejected');
      const reason = (outcome as PromiseRejectedResult).reason;
      expect(reason).toBeInstanceOf(FileUploadRejection);
      expect((reason as FileUploadRejection).reason).toEqual({ kind: 'unavailable', message: NOT_AVAILABLE_YET_KEY });
    }
    expect(requests).not.toContain('UploadFile');
  });
});
