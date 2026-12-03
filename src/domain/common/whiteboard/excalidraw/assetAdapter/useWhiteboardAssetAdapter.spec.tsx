import { act, renderHook } from '@testing-library/react';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { UPLOAD_TIMEOUT_MESSAGE, UPLOAD_TIMEOUT_MS, useWhiteboardAssetAdapter } from './useWhiteboardAssetAdapter';

// The board's inline upload (useNativeMarkdownUpload.uploadImage): bytes and the abort signal in, the file id out.
const mockUpload = vi.fn<(file: File, signal: AbortSignal) => Promise<string>>();

vi.mock('../fileStore/fileConverters', () => ({
  blobToDataURL: vi.fn(async () => 'data:image/png;base64,AAAA'),
  dataUrlToFile: vi.fn(async (_dataUrl: string, name: string) => new File(['x'], name, { type: 'image/png' })),
}));

const LOCATOR = '3c9d2a71-6b4e-4f8a-9d1c-2e5f7a8b9c0d';
const fileResponse = () => new Response('png', { headers: { 'Content-Type': 'image/png' } });

const FILE = { id: 'f1', dataURL: 'data:image/png;base64,AAAA', mimeType: 'image/png', created: 1 } as never;

describe('useWhiteboardAssetAdapter', () => {
  beforeEach(() => {
    vi.clearAllMocks();
  });
  afterEach(() => vi.unstubAllGlobals());

  it('store uploads the bytes with the board upload and returns the file id as the locator', async () => {
    const fileId = '8abb4ca0-8e51-4eb5-a8e6-180d0024ce78';
    mockUpload.mockResolvedValue(fileId);
    const { result } = renderHook(() => useWhiteboardAssetAdapter({ upload: mockUpload }));

    let locator = '';
    await act(async () => {
      locator = await result.current.assetAdapter.store(FILE);
    });

    expect(locator).toBe(fileId);
    expect(mockUpload).toHaveBeenCalledWith(expect.any(File), expect.any(AbortSignal));
    expect(result.current.uploadError).toBeUndefined();
  });

  it('store throws and records uploadError when the upload returns no id', async () => {
    mockUpload.mockResolvedValue('');
    const { result } = renderHook(() => useWhiteboardAssetAdapter({ upload: mockUpload }));

    await act(async () => {
      await expect(result.current.assetAdapter.store(FILE)).rejects.toThrow();
    });
    expect(result.current.uploadError).toBeDefined();
  });

  it('(gate 10) emits a FRESH error object per failure — two identical failures are distinct events', async () => {
    mockUpload.mockResolvedValue(''); // always "no id"
    const { result } = renderHook(() => useWhiteboardAssetAdapter({ upload: mockUpload }));

    await act(async () => {
      await expect(result.current.assetAdapter.store(FILE)).rejects.toThrow();
    });
    const first = result.current.uploadError;
    expect(first).toBeDefined();

    await act(async () => {
      await expect(result.current.assetAdapter.store(FILE)).rejects.toThrow();
    });
    const second = result.current.uploadError;

    // Same message, but a DISTINCT object identity → a host effect keyed on it re-fires on
    // the second failure (string state would bail on the identical value and drop the 2nd notify).
    expect(second).toBeDefined();
    expect(second).not.toBe(first);
    expect(second?.message).toBe(first?.message);
  });

  it("resolve loads the locator's File from the files route and returns its bytes and type", async () => {
    const fetchFile = vi.fn(async () => fileResponse());
    vi.stubGlobal('fetch', fetchFile);
    const { result } = renderHook(() => useWhiteboardAssetAdapter({ upload: mockUpload }));

    let file: { id: string; dataURL: string; mimeType: string } | undefined;
    await act(async () => {
      file = (await result.current.assetAdapter.resolve('f1' as never, LOCATOR)) as never;
    });

    expect(file?.id).toBe('f1');
    expect(file?.dataURL).toBe('data:image/png;base64,AAAA');
    expect(file?.mimeType).toBe('image/png');
    expect(fetchFile).toHaveBeenCalledWith(`/api/files/${LOCATOR}`, { credentials: 'include' });
  });

  it('resolve throws and records resolveError when the locator has no stored file', async () => {
    vi.stubGlobal(
      'fetch',
      vi.fn(async () => new Response('', { status: 404 }))
    );
    const { result } = renderHook(() => useWhiteboardAssetAdapter({ upload: mockUpload }));

    await act(async () => {
      await expect(result.current.assetAdapter.resolve('f1' as never, LOCATOR)).rejects.toThrow();
    });
    expect(result.current.resolveError).toBeDefined();
  });

  it('resolve throws and records resolveError for a locator that is not a file id, without a request', async () => {
    const fetchFile = vi.fn(async () => fileResponse());
    vi.stubGlobal('fetch', fetchFile);
    const { result } = renderHook(() => useWhiteboardAssetAdapter({ upload: mockUpload }));

    await act(async () => {
      await expect(result.current.assetAdapter.resolve('f1' as never, 'missing')).rejects.toThrow();
    });
    expect(result.current.resolveError).toBeDefined();
    expect(fetchFile).not.toHaveBeenCalled();
  });

  // ── T030 F1: the store upload is bounded by a host timeout ────────────────
  // A hung upload must never leave `store` pending forever — it would stall the
  // flush-gated save/close. Fake timers drive the deadline deterministically.

  it('(gate 1) a never-settling upload rejects at the deadline and aborts the fetch signal', async () => {
    vi.useFakeTimers();
    try {
      let capturedSignal: AbortSignal | undefined;
      mockUpload.mockImplementation((_file, signal) => {
        capturedSignal = signal;
        return new Promise(() => {}); // never settles — a hung transport
      });
      const { result } = renderHook(() => useWhiteboardAssetAdapter({ upload: mockUpload }));

      await act(async () => {
        const store = result.current.assetAdapter.store(FILE);
        const rejects = expect(store).rejects.toThrow(UPLOAD_TIMEOUT_MESSAGE);
        await vi.advanceTimersByTimeAsync(UPLOAD_TIMEOUT_MS);
        await rejects;
      });

      expect(capturedSignal?.aborted).toBe(true);
      expect(result.current.uploadError?.message).toBe(UPLOAD_TIMEOUT_MESSAGE);
    } finally {
      vi.useRealTimers();
    }
  });

  it('(gate 2) a transport that ignores the abort signal still settles via the timer race', async () => {
    vi.useFakeTimers();
    try {
      // The mock observes the signal but deliberately never rejects on abort —
      // proving the timer race, not the signal, is what guarantees settlement.
      mockUpload.mockImplementation((_file, signal) => {
        signal.addEventListener('abort', () => {
          /* ignored on purpose */
        });
        return new Promise(() => {});
      });
      const { result } = renderHook(() => useWhiteboardAssetAdapter({ upload: mockUpload }));

      await act(async () => {
        const store = result.current.assetAdapter.store(FILE);
        const rejects = expect(store).rejects.toThrow(UPLOAD_TIMEOUT_MESSAGE);
        await vi.advanceTimersByTimeAsync(UPLOAD_TIMEOUT_MS);
        await rejects;
      });

      expect(result.current.uploadError?.message).toBe(UPLOAD_TIMEOUT_MESSAGE);
    } finally {
      vi.useRealTimers();
    }
  });

  it('(gate 3) a success before the deadline clears the timer, never aborts, and returns the id', async () => {
    vi.useFakeTimers();
    try {
      let capturedSignal: AbortSignal | undefined;
      mockUpload.mockImplementation((_file, signal) => {
        capturedSignal = signal;
        return Promise.resolve('doc-fast');
      });
      const { result } = renderHook(() => useWhiteboardAssetAdapter({ upload: mockUpload }));

      let locator = '';
      await act(async () => {
        locator = await result.current.assetAdapter.store(FILE);
      });
      expect(locator).toBe('doc-fast');
      expect(capturedSignal?.aborted).toBe(false);

      // Advancing well past the deadline must NOT abort — the timer was cleared.
      await act(async () => {
        await vi.advanceTimersByTimeAsync(UPLOAD_TIMEOUT_MS + 1_000);
      });
      expect(capturedSignal?.aborted).toBe(false);
    } finally {
      vi.useRealTimers();
    }
  });

  it('(gate 4) a store retry after a timeout succeeds — no permanent failure cache', async () => {
    vi.useFakeTimers();
    try {
      mockUpload.mockImplementationOnce(() => new Promise(() => {})); // first attempt hangs
      const { result } = renderHook(() => useWhiteboardAssetAdapter({ upload: mockUpload }));

      await act(async () => {
        const store = result.current.assetAdapter.store(FILE);
        const rejects = expect(store).rejects.toThrow(UPLOAD_TIMEOUT_MESSAGE);
        await vi.advanceTimersByTimeAsync(UPLOAD_TIMEOUT_MS);
        await rejects;
      });
      expect(result.current.uploadError?.message).toBe(UPLOAD_TIMEOUT_MESSAGE);

      // Retry: the next attempt resolves normally and clears the error.
      mockUpload.mockResolvedValueOnce('doc-retry');
      let locator = '';
      await act(async () => {
        locator = await result.current.assetAdapter.store(FILE);
      });
      expect(locator).toBe('doc-retry');
      expect(result.current.uploadError).toBeUndefined();
    } finally {
      vi.useRealTimers();
    }
  });

  it('(gate 6) a late upload resolution AFTER the deadline cannot become a success', async () => {
    vi.useFakeTimers();
    try {
      let resolveUpload: ((v: string) => void) | undefined;
      mockUpload.mockImplementation(
        () =>
          new Promise<string>(resolve => {
            resolveUpload = resolve;
          })
      );
      const { result } = renderHook(() => useWhiteboardAssetAdapter({ upload: mockUpload }));

      let store!: Promise<string>;
      await act(async () => {
        store = result.current.assetAdapter.store(FILE);
        const rejects = expect(store).rejects.toThrow(UPLOAD_TIMEOUT_MESSAGE);
        await vi.advanceTimersByTimeAsync(UPLOAD_TIMEOUT_MS);
        await rejects;
      });
      expect(result.current.uploadError?.message).toBe(UPLOAD_TIMEOUT_MESSAGE);

      // The server resolves LATE — after the store already rejected. The race has
      // settled, so this can neither flip the result nor clear the error (no locator).
      await act(async () => {
        resolveUpload?.('late-doc');
        await vi.advanceTimersByTimeAsync(0);
      });
      expect(result.current.uploadError?.message).toBe(UPLOAD_TIMEOUT_MESSAGE);
      await expect(store).rejects.toThrow(UPLOAD_TIMEOUT_MESSAGE);
    } finally {
      vi.useRealTimers();
    }
  });

  it('returns a STABLE assetAdapter identity across rerenders', () => {
    const { result, rerender } = renderHook(() => useWhiteboardAssetAdapter({ upload: mockUpload }));
    const first = result.current.assetAdapter;
    rerender();
    rerender();
    expect(result.current.assetAdapter).toBe(first);
  });

  it('the stable adapter reads the latest upload after a prop change', async () => {
    const later = vi.fn(async () => 'doc-2');
    const { result, rerender } = renderHook(({ upload }) => useWhiteboardAssetAdapter({ upload }), {
      initialProps: { upload: mockUpload },
    });
    const adapter = result.current.assetAdapter;

    rerender({ upload: later });
    await act(async () => {
      await adapter.store(FILE);
    });

    expect(result.current.assetAdapter).toBe(adapter);
    expect(later).toHaveBeenCalledOnce();
    expect(mockUpload).not.toHaveBeenCalled();
  });
});
