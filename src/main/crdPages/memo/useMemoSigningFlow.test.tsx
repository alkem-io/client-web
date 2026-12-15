import { ApolloError } from '@apollo/client';
import { act, renderHook } from '@testing-library/react';
import { describe, expect, it, vi } from 'vitest';
import { useMemoSigningFlow } from './useMemoSigningFlow';

const deferred = <T,>() => {
  let resolve!: (value: T) => void;
  let reject!: (reason?: unknown) => void;
  const promise = new Promise<T>((onResolve, onReject) => {
    resolve = onResolve;
    reject = onReject;
  });
  return { promise, resolve, reject };
};

const session = {
  attemptId: 'attempt-1',
  previewUrl: '/api/files/preview-1',
  redirectUrl: 'https://cleverbase.example/authorize',
};

describe('useMemoSigningFlow', () => {
  it('shows preparation immediately and waits for durability before asking the server to render', async () => {
    const durability = deferred<void>();
    const order: string[] = [];
    const requestDurability = vi.fn(async () => {
      order.push('durability');
      await durability.promise;
    });
    const requestSignature = vi.fn(async () => {
      order.push('requestSignature');
      return session;
    });
    const { result } = renderHook(() =>
      useMemoSigningFlow({ documentId: 'memo-1', requestDurability, requestSignature, navigate: vi.fn() })
    );

    let preparation!: Promise<void>;
    let duplicate!: Promise<void>;
    act(() => {
      preparation = result.current.prepare();
      duplicate = result.current.prepare();
    });
    expect(result.current.stage).toBe('preparing');
    expect(requestDurability).toHaveBeenCalledOnce();
    expect(requestSignature).not.toHaveBeenCalled();

    await act(async () => {
      durability.resolve();
      await Promise.all([preparation, duplicate]);
    });
    expect(order).toEqual(['durability', 'requestSignature']);
    expect(requestSignature).toHaveBeenCalledWith('memo-1');
    expect(result.current.stage).toBe('preview');
    expect(result.current.attempt).toEqual(session);
  });

  it('signs an Office or PDF document as saved, with no durability request', async () => {
    const requestSignature = vi.fn(async () => session);
    const { result } = renderHook(() =>
      useMemoSigningFlow({ documentId: 'document-1', requestSignature, navigate: vi.fn() })
    );

    await act(() => result.current.prepare());

    expect(requestSignature).toHaveBeenCalledWith('document-1');
    expect(result.current.stage).toBe('preview');
  });

  it('does not claim the exact copy was prepared when offline durability fails', async () => {
    const requestSignature = vi.fn();
    const { result } = renderHook(() =>
      useMemoSigningFlow({
        documentId: 'memo-1',
        requestDurability: () => Promise.reject(new Error('offline')),
        requestSignature,
        navigate: vi.fn(),
      })
    );

    await act(() => result.current.prepare());

    expect(result.current.stage).toBe('prepare-error');
    expect(requestSignature).not.toHaveBeenCalled();
  });

  it.each([
    [{ code: 'PDF_COSIGNING_NOT_AVAILABLE' }, 'pdf-cosigning-not-available'],
    [{ code: 'VALIDATION', details: { code: 'PDF_CERTIFIED_NO_CHANGES' } }, 'pdf-certified-no-changes'],
    [{ code: 'VALIDATION', details: { code: 'UNRELATED' } }, 'prepare-error'],
  ] as const)('maps the served signing refusal %j', async (extensions, stage) => {
    const requestSignature = vi
      .fn()
      .mockRejectedValueOnce(new ApolloError({ graphQLErrors: [{ message: 'Server detail', extensions }] }));
    const navigate = vi.fn();
    const { result } = renderHook(() => useMemoSigningFlow({ documentId: 'pdf-1', requestSignature, navigate }));

    await act(() => result.current.prepare());
    act(() => result.current.continueSigning());

    expect(result.current.stage).toBe(stage);
    expect(result.current.attempt).toBeUndefined();
    expect(navigate).not.toHaveBeenCalled();
  });

  it.each(['durability', 'requestSignature'] as const)(
    'clears the previous attempt when a later %s request fails',
    async failurePoint => {
      const requestDurability =
        failurePoint === 'durability'
          ? vi.fn().mockResolvedValueOnce(undefined).mockRejectedValueOnce(new Error('offline'))
          : vi.fn().mockResolvedValue(undefined);
      const requestSignature =
        failurePoint === 'requestSignature'
          ? vi.fn().mockResolvedValueOnce(session).mockRejectedValueOnce(new Error('render failed'))
          : vi.fn().mockResolvedValue(session);
      const { result } = renderHook(() =>
        useMemoSigningFlow({ documentId: 'memo-1', requestDurability, requestSignature, navigate: vi.fn() })
      );

      await act(() => result.current.prepare());
      expect(result.current.attempt).toEqual(session);

      await act(() => result.current.prepare());

      expect(result.current.stage).toBe('prepare-error');
      expect(result.current.attempt).toBeUndefined();
    }
  );

  it.each([
    [
      'framing',
      { userId: 'user-1', documentId: 'memo-1', documentKind: 'memo', kind: 'framing', calloutId: 'callout-1' },
    ],
    [
      'contribution',
      {
        userId: 'user-1',
        documentId: 'whiteboard-2',
        documentKind: 'whiteboard',
        kind: 'contribution',
        calloutId: 'callout-1',
        contributionId: 'contribution-1',
      },
    ],
  ] as const)(
    'Continue stores one minimal %s return record, then navigates to the consent once',
    async (_kind, returnContext) => {
      window.sessionStorage.clear();
      const order: string[] = [];
      const navigate = vi.fn(() => order.push('navigate'));
      const storagePrototype = Object.getPrototypeOf(window.sessionStorage) as Storage;
      const originalSetItem = storagePrototype.setItem;
      const setItem = vi.spyOn(storagePrototype, 'setItem').mockImplementation(function (this: Storage, key, value) {
        order.push('store');
        return originalSetItem.call(this, key, value);
      });
      const { result } = renderHook(() =>
        useMemoSigningFlow({
          documentId: returnContext.documentId,
          requestSignature: () => Promise.resolve(session),
          navigate,
          returnContext,
        })
      );

      await act(() => result.current.prepare());
      act(() => result.current.continueSigning());

      expect(result.current.stage).toBe('continuing');
      expect(navigate).toHaveBeenCalledOnce();
      expect(navigate).toHaveBeenCalledWith('https://cleverbase.example/authorize');
      expect(setItem).toHaveBeenCalledOnce();
      expect(setItem.mock.calls[0]?.[0]).toBe('alkemio.memo-signing-return.v1:attempt-1');
      expect(JSON.parse(setItem.mock.calls[0]?.[1] ?? '{}')).toEqual({
        version: 1,
        expiresAt: expect.any(Number),
        attemptId: 'attempt-1',
        ...returnContext,
      });
      expect(order).toEqual(['store', 'navigate']);
      setItem.mockRestore();
    }
  );

  it('surfaces a session without a consent URL as a continuation failure, without navigating', async () => {
    const navigate = vi.fn();
    const { result } = renderHook(() =>
      useMemoSigningFlow({
        documentId: 'memo-1',
        requestSignature: () => Promise.resolve({ ...session, redirectUrl: null }),
        navigate,
      })
    );

    await act(() => result.current.prepare());
    act(() => result.current.continueSigning());

    expect(result.current.stage).toBe('continue-error');
    expect(navigate).not.toHaveBeenCalled();
  });
});
