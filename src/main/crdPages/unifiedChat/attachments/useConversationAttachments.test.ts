import { act, render, renderHook } from '@testing-library/react';
import { createElement, StrictMode, useLayoutEffect } from 'react';
import { beforeEach, describe, expect, test, vi } from 'vitest';
import type { StorageConfig } from '@/domain/storage/StorageBucket/useStorageConfig';
import { useConversationAttachments } from './useConversationAttachments';

const mockUpload = vi.fn();
const mockLegacyUpload = vi.fn();
const roomContext = { roomID: 'room-A' };
const identityT = (key: string) => key;
const mockT = vi.hoisted(() => vi.fn());
vi.mock('react-i18next', () => ({ useTranslation: () => ({ t: mockT }) }));
vi.mock('@/core/matrix/activeClient', () => ({
  useMatrixClient: () => ({ getUserId: () => '@me:matrix.test', http: { authedRequest: mockUpload } }),
}));
beforeEach(() => mockT.mockImplementation(identityT));
vi.mock('@/core/apollo/generated/apollo-hooks', () => ({
  useUploadRoomMessageAttachmentMutation: () => [mockLegacyUpload, { loading: false }],
}));

const bucketConfig: StorageConfig = {
  storageBucketId: 'bucket',
  allowedMimeTypes: ['image/png'],
  maxFileSize: 50 * 1024 * 1024,
  canUpload: true,
};
const file = (name: string, type = 'image/png') => new File(['bytes'], name, { type });
const uploadedAttachment = (mediaId: string, displayName = 'a.png') => ({
  externalReference: `mxc://matrix.test/${mediaId}`,
  displayName,
  mimeType: 'image/png',
});
const uploadResult = (mediaId: string) => ({ content_uri: `mxc://matrix.test/${mediaId}` });

describe('useConversationAttachments', () => {
  beforeEach(() => {
    mockUpload.mockReset();
    mockLegacyUpload.mockReset();
  });

  test('selection and removal are local, including under StrictMode', () => {
    const { result } = renderHook(() => useConversationAttachments(bucketConfig, roomContext), { wrapper: StrictMode });
    act(() => result.current.attachFiles([file('a.png')]));
    expect(result.current.attachments).toHaveLength(1);
    expect(result.current.accept).toBe('image/png,.png');
    expect(mockUpload).not.toHaveBeenCalled();
    act(() => result.current.removeAttachment(result.current.attachments[0].id));
    expect(result.current.attachments).toHaveLength(0);
  });

  test('no writable bucket means no attachment selection', () => {
    const { result } = renderHook(() => useConversationAttachments({ ...bucketConfig, canUpload: false }, roomContext));
    act(() => result.current.attachFiles([file('a.png')]));
    expect(result.current.enabled).toBe(false);
    expect(result.current.attachments).toHaveLength(0);
    expect(mockUpload).not.toHaveBeenCalled();
  });

  test('validates type, byte size and the count from pending selections', () => {
    const { result } = renderHook(() => useConversationAttachments({ ...bucketConfig, maxFileSize: 10 }, roomContext));
    act(() => result.current.attachFiles([file('a.pdf', 'application/pdf')]));
    expect(result.current.error).toBe('comments.attachments.errorUnsupportedType');
    act(() => result.current.attachFiles([new File(['a'.repeat(11)], 'large.png', { type: 'image/png' })]));
    expect(result.current.error).toBe('comments.attachments.errorTooLarge');
    act(() => {
      result.current.attachFiles(Array.from({ length: 6 }, (_, i) => file(`a${i}.png`)));
      result.current.attachFiles(Array.from({ length: 6 }, (_, i) => file(`b${i}.png`)));
    });
    expect(result.current.attachments).toHaveLength(10);
    expect(result.current.error).toBe('comments.attachments.errorTooMany');
    expect(mockUpload).not.toHaveBeenCalled();
  });

  test('an explicitly empty MIME allow-list rejects selection', () => {
    const { result } = renderHook(() =>
      useConversationAttachments({ ...bucketConfig, allowedMimeTypes: [] }, roomContext)
    );
    act(() => result.current.attachFiles([file('a.png')]));
    expect(result.current.attachments).toHaveLength(0);
    expect(result.current.error).toBe('comments.attachments.errorUnsupportedType');
    expect(mockUpload).not.toHaveBeenCalled();
  });

  test.each([true, false])('after unmount, clears text only when send is confirmed (%s)', async confirmed => {
    let finish!: (confirmed: boolean) => void;
    const sendEvent = vi.fn().mockReturnValue(
      new Promise<boolean>(resolve => {
        finish = resolve;
      })
    );
    const textSent = vi.fn();
    const { result, unmount } = renderHook(() => useConversationAttachments(bucketConfig, roomContext));
    act(() => result.current.attachFiles([file('a.png')]));
    let sending!: Promise<boolean>;
    act(() => {
      sending = result.current.send('hello', sendEvent, textSent);
    });
    unmount();
    await act(async () => {
      finish(confirmed);
      expect(await sending).toBe(false);
    });
    expect(textSent).toHaveBeenCalledTimes(confirmed ? 1 : 0);
    expect(sendEvent).toHaveBeenCalledExactlyOnceWith('hello');
    expect(mockUpload).not.toHaveBeenCalled();
  });

  test('streams the unchanged File to the gateway route without an actor header or whole-file read', async () => {
    const selected = file('résumé photo.png');
    const readAll = vi.fn(() => {
      throw new Error('Must not buffer a file');
    });
    Object.defineProperty(selected, 'arrayBuffer', { value: readAll });
    mockUpload.mockResolvedValue(uploadResult('native-media'));
    const sendEvent = vi.fn().mockResolvedValue(true);
    const { result } = renderHook(() => useConversationAttachments(bucketConfig, roomContext));
    act(() => result.current.attachFiles([selected]));
    await act(async () => {
      expect(await result.current.send('', sendEvent, vi.fn())).toBe(true);
    });
    expect(mockUpload).toHaveBeenCalledExactlyOnceWith('POST', '/upload', { filename: selected.name }, selected, {
      prefix: '/_matrix/media/v3',
      headers: { 'Content-Type': 'image/png' },
      abortSignal: expect.any(AbortSignal),
    });
    expect(readAll).not.toHaveBeenCalled();
    expect(sendEvent).toHaveBeenCalledExactlyOnceWith('', uploadedAttachment('native-media', selected.name));
    expect(mockLegacyUpload).not.toHaveBeenCalled();
  });

  test.each([401, 413, 500])('does not publish media after HTTP upload failure %s', async status => {
    mockUpload.mockRejectedValue(new Error(`HTTP ${status}`));
    const sendEvent = vi.fn();
    const { result } = renderHook(() => useConversationAttachments(bucketConfig, roomContext));
    act(() => result.current.attachFiles([file('a.png')]));
    await act(async () => {
      expect(await result.current.send('', sendEvent, vi.fn())).toBe(false);
    });
    expect(sendEvent).not.toHaveBeenCalled();
    expect(result.current.error).toBe('comments.attachments.uploadFailed');
    expect(result.current.attachments).toHaveLength(1);
  });

  test('sends text and each uploaded file separately, clearing only confirmed items', async () => {
    mockUpload.mockResolvedValueOnce(uploadResult('first')).mockResolvedValueOnce(uploadResult('second'));
    const sendEvent = vi.fn().mockResolvedValue(true);
    const textSent = vi.fn();
    const { result } = renderHook(() => useConversationAttachments(bucketConfig, roomContext));
    act(() => result.current.attachFiles([file('a.png'), file('b.png')]));
    await act(async () => {
      expect(await result.current.send('hello', sendEvent, textSent)).toBe(true);
    });
    expect(sendEvent.mock.calls).toEqual([
      ['hello'],
      ['', uploadedAttachment('first')],
      ['', uploadedAttachment('second', 'b.png')],
    ]);
    expect(textSent).toHaveBeenCalledTimes(1);
    expect(mockUpload).toHaveBeenCalledWith(
      'POST',
      '/upload',
      { filename: 'a.png' },
      expect.any(File),
      expect.objectContaining({ headers: { 'Content-Type': 'image/png' } })
    );
    expect(result.current.attachments).toHaveLength(0);
    expect(mockLegacyUpload).not.toHaveBeenCalled();
  });

  test('second-file failure keeps it and remaining files; retry reuses its upload', async () => {
    mockUpload
      .mockResolvedValueOnce(uploadResult('first'))
      .mockResolvedValueOnce(uploadResult('second'))
      .mockResolvedValueOnce(uploadResult('third'));
    const sendEvent = vi
      .fn()
      .mockResolvedValueOnce(true)
      .mockResolvedValueOnce(true)
      .mockResolvedValueOnce(false)
      .mockResolvedValue(true);
    const textSent = vi.fn();
    const { result } = renderHook(() => useConversationAttachments(bucketConfig, roomContext));
    act(() => result.current.attachFiles([file('a.png'), file('b.png'), file('c.png')]));
    await act(async () => {
      expect(await result.current.send('hello', sendEvent, textSent)).toBe(false);
    });
    expect(result.current.attachments.map(item => item.name)).toEqual(['b.png', 'c.png']);
    expect(result.current.error).toBe('comments.attachments.sendUnconfirmed');
    expect(mockUpload).toHaveBeenCalledTimes(2);
    expect(result.current.attachments[0]).toMatchObject({ uploadedAttachment: uploadedAttachment('second', 'b.png') });
    expect(result.current.attachments[0]).not.toHaveProperty('documentId');
    expect(textSent).toHaveBeenCalledTimes(1);
    await act(async () => {
      expect(await result.current.send('', sendEvent, textSent)).toBe(true);
    });
    expect(sendEvent.mock.calls).toEqual([
      ['hello'],
      ['', uploadedAttachment('first')],
      ['', uploadedAttachment('second', 'b.png')],
      ['', uploadedAttachment('second', 'b.png')],
      ['', uploadedAttachment('third', 'c.png')],
    ]);
    expect(mockUpload).toHaveBeenCalledTimes(3);
    expect(result.current.attachments).toHaveLength(0);
    expect(textSent).toHaveBeenCalledTimes(1);
  });

  test('an upload failure stops before media publication and retains the files', async () => {
    mockUpload.mockRejectedValue(new Error('upload unavailable'));
    const sendEvent = vi.fn();
    const { result } = renderHook(() => useConversationAttachments(bucketConfig, roomContext));
    act(() => result.current.attachFiles([file('a.png'), file('b.png')]));
    await act(async () => {
      expect(await result.current.send('', sendEvent, vi.fn())).toBe(false);
    });
    expect(result.current.attachments.map(item => item.name)).toEqual(['a.png', 'b.png']);
    expect(result.current.error).toBe('comments.attachments.uploadFailed');
    expect(sendEvent).not.toHaveBeenCalled();
    expect(mockUpload).toHaveBeenCalledTimes(1);
  });

  test('unmount aborts the native upload and never publishes its media', async () => {
    let signal!: AbortSignal;
    mockUpload.mockImplementation((_method, _path, _query, _body, options) => {
      signal = options.abortSignal;
      return new Promise((_resolve, reject) =>
        signal.addEventListener('abort', () => reject(new DOMException('Aborted', 'AbortError')))
      );
    });
    const sendEvent = vi.fn();
    const { result, unmount } = renderHook(() => useConversationAttachments(bucketConfig, roomContext));
    act(() => result.current.attachFiles([file('a.png')]));
    let pending!: Promise<boolean>;
    act(() => {
      pending = result.current.send('', sendEvent, vi.fn());
    });
    unmount();
    expect(signal.aborted).toBe(true);
    await expect(pending).resolves.toBe(false);
    expect(sendEvent).not.toHaveBeenCalled();
  });

  test('a successful HTTP response without a media reference is not published or cached', async () => {
    mockUpload.mockResolvedValue({});
    const sendEvent = vi.fn();
    const { result } = renderHook(() => useConversationAttachments(bucketConfig, roomContext));
    act(() => result.current.attachFiles([file('a.png')]));
    await act(async () => {
      expect(await result.current.send('', sendEvent, vi.fn())).toBe(false);
    });
    expect(sendEvent).not.toHaveBeenCalled();
    expect(result.current.attachments[0].uploadedAttachment).toBeUndefined();
    expect(result.current.error).toBe('comments.attachments.uploadFailed');
  });

  test('busy send rejects another send and selection changes', async () => {
    let finish!: (value: ReturnType<typeof uploadResult>) => void;
    mockUpload.mockReturnValue(
      new Promise(resolve => {
        finish = resolve;
      })
    );
    const sendEvent = vi.fn().mockResolvedValue(true);
    const { result } = renderHook(() => useConversationAttachments(bucketConfig, roomContext));
    act(() => result.current.attachFiles([file('a.png')]));
    let sending!: Promise<boolean>;
    act(() => {
      sending = result.current.send('', sendEvent, vi.fn());
    });
    act(() => {
      result.current.removeAttachment(result.current.attachments[0].id);
      result.current.attachFiles([file('b.png')]);
    });
    expect(result.current.attachments.map(item => item.name)).toEqual(['a.png']);
    expect(await result.current.send('', sendEvent, vi.fn())).toBe(false);
    await act(async () => {
      finish(uploadResult('first'));
      await sending;
    });
    expect(mockUpload).toHaveBeenCalledTimes(1);
    expect(sendEvent).toHaveBeenCalledTimes(1);
  });

  // Original A→B→A regression: adapted to upload-on-Send and the actual keyed lifetime.
  test('returning to a conversation does not resume its discarded upload draft', async () => {
    let finishFirst!: () => void;
    mockUpload
      .mockImplementationOnce(
        () =>
          new Promise(resolve => {
            finishFirst = () => resolve(uploadResult('old-first'));
          })
      )
      .mockResolvedValue(uploadResult('old-second'));
    let current!: ReturnType<typeof useConversationAttachments>;
    function Draft() {
      const draft = useConversationAttachments(bucketConfig, roomContext);
      useLayoutEffect(() => {
        current = draft;
      }, [draft]);
      return null;
    }
    const view = render(createElement(Draft, { key: 'conv-A' }));
    const sendEvent = vi.fn().mockResolvedValue(true);
    act(() => current.attachFiles([file('old-1.png'), file('old-2.png')]));
    let sending!: Promise<boolean>;
    act(() => {
      sending = current.send('', sendEvent, vi.fn());
    });
    view.rerender(createElement(Draft, { key: 'conv-B' }));
    view.rerender(createElement(Draft, { key: 'conv-A' }));
    await act(async () => {
      finishFirst();
      await sending;
    });
    expect(current.attachments).toHaveLength(0);
    expect(mockUpload).toHaveBeenCalledTimes(1);
    expect(sendEvent).not.toHaveBeenCalled();
  });
});

describe('completed upload lifetime', () => {
  beforeEach(() => {
    mockUpload.mockReset();
    mockLegacyUpload.mockReset();
  });

  test('requires an actual room before accepting attachments', () => {
    const { result } = renderHook(() => useConversationAttachments(bucketConfig, undefined));
    act(() => result.current.attachFiles([file('a.png')]));
    expect(result.current.enabled).toBe(false);
    expect(result.current.attachments).toHaveLength(0);
  });

  test('uploads without room/reply context and reuses its reference after definite rejection', async () => {
    mockUpload.mockResolvedValue(uploadResult('reply-file'));
    const sendEvent = vi.fn().mockRejectedValueOnce(new Error('rejected')).mockResolvedValueOnce(true);
    const { result } = renderHook(() =>
      useConversationAttachments(bucketConfig, { roomID: 'room-A', threadID: '$parent' })
    );
    act(() => result.current.attachFiles([file('a.png')]));
    await act(async () => {
      expect(await result.current.send('', sendEvent, vi.fn())).toBe(false);
    });
    expect(mockUpload).toHaveBeenCalledExactlyOnceWith(
      'POST',
      '/upload',
      { filename: 'a.png' },
      expect.any(File),
      expect.objectContaining({ headers: { 'Content-Type': 'image/png' } })
    );
    expect(result.current.attachments[0]).toMatchObject({
      uploadedAttachment: uploadedAttachment('reply-file'),
      status: 'error',
    });
    await act(async () => {
      expect(await result.current.send('', sendEvent, vi.fn())).toBe(true);
    });
    expect(sendEvent.mock.calls).toEqual([
      ['', uploadedAttachment('reply-file')],
      ['', uploadedAttachment('reply-file')],
    ]);
    expect(mockUpload).toHaveBeenCalledTimes(1);
  });

  test('uncertain publication keeps the completed upload and never retries automatically', async () => {
    mockUpload.mockResolvedValue(uploadResult('uncertain-file'));
    const sendEvent = vi.fn().mockResolvedValue(undefined);
    const { result, rerender } = renderHook(() => useConversationAttachments(bucketConfig, roomContext));
    act(() => result.current.attachFiles([file('a.png')]));
    await act(async () => {
      expect(await result.current.send('', sendEvent, vi.fn())).toBe(false);
    });
    rerender();
    await act(async () => {
      await Promise.resolve();
    });
    expect(result.current.attachments[0]).toMatchObject({
      uploadedAttachment: uploadedAttachment('uncertain-file'),
      status: 'error',
    });
    expect(result.current.error).toBe('comments.attachments.sendUnconfirmed');
    expect(sendEvent).toHaveBeenCalledTimes(1);
    expect(mockUpload).toHaveBeenCalledTimes(1);
  });

  test.each([
    { roomID: 'room-B', threadID: '$parent' },
    { roomID: 'room-A', threadID: '$other' },
  ])('never reuses a completed upload after room/reply changes: %j', async nextContext => {
    mockUpload.mockResolvedValue(uploadResult('old-context'));
    const sendEvent = vi.fn().mockResolvedValue(false);
    const { result, rerender } = renderHook(context => useConversationAttachments(bucketConfig, context), {
      initialProps: { roomID: 'room-A', threadID: '$parent' },
    });
    act(() => result.current.attachFiles([file('a.png')]));
    await act(async () => {
      await result.current.send('', sendEvent, vi.fn());
    });
    rerender(nextContext);
    await act(async () => {
      await result.current.send('', sendEvent, vi.fn());
    });
    expect(sendEvent).toHaveBeenCalledTimes(1);
    expect(mockUpload).toHaveBeenCalledTimes(1);
  });

  test('a context change while uploading prevents the old send from publishing', async () => {
    let finish!: (result: ReturnType<typeof uploadResult>) => void;
    mockUpload.mockReturnValue(
      new Promise(resolve => {
        finish = resolve;
      })
    );
    const sendEvent = vi.fn().mockResolvedValue(true);
    const { result, rerender } = renderHook(context => useConversationAttachments(bucketConfig, context), {
      initialProps: { roomID: 'room-A' },
    });
    act(() => result.current.attachFiles([file('a.png')]));
    let pending!: Promise<boolean>;
    act(() => {
      pending = result.current.send('', sendEvent, vi.fn());
    });
    const signal = mockUpload.mock.calls[0][4].abortSignal as AbortSignal;
    expect(signal.aborted).toBe(false);
    rerender({ roomID: 'room-B' });
    expect(signal.aborted).toBe(true);
    await act(async () => {
      finish(uploadResult('old-context'));
      expect(await pending).toBe(false);
    });
    expect(sendEvent).not.toHaveBeenCalled();
    expect(result.current.isSending).toBe(false);
  });

  test('a rejected completed upload never silently uploads again', async () => {
    mockUpload.mockResolvedValue(uploadResult('rejected-file'));
    const sendEvent = vi.fn().mockRejectedValue(new Error('attachment rejected'));
    const { result, rerender } = renderHook(() => useConversationAttachments(bucketConfig, roomContext));
    act(() => result.current.attachFiles([file('a.png')]));
    await act(async () => {
      expect(await result.current.send('', sendEvent, vi.fn())).toBe(false);
    });
    rerender();
    expect(result.current.attachments[0]).toMatchObject({
      uploadedAttachment: uploadedAttachment('rejected-file'),
      status: 'error',
    });
    expect(mockUpload).toHaveBeenCalledTimes(1);
    expect(sendEvent).toHaveBeenCalledTimes(1);
    expect(result.current.error).toBe('comments.attachments.sendUnconfirmed');
  });
});

describe('composer options', () => {
  const countingT = (key: string, opts?: { count?: number }) =>
    opts?.count !== undefined ? `${key}:${opts.count}` : key;

  beforeEach(() => {
    mockUpload.mockReset();
    mockT.mockImplementation(countingT);
  });

  test('defaults unchanged: text is sent before the images and the 11th file is refused with count 10', async () => {
    mockUpload.mockResolvedValueOnce(uploadResult('img1')).mockResolvedValueOnce(uploadResult('img2'));
    const sendEvent = vi.fn().mockResolvedValue(true);
    const { result } = renderHook(() => useConversationAttachments(bucketConfig, roomContext));
    act(() => result.current.attachFiles([file('a.png'), file('b.png')]));
    await act(async () => {
      expect(await result.current.send('hello', sendEvent, vi.fn())).toBe(true);
    });
    expect(sendEvent.mock.calls).toEqual([
      ['hello'],
      ['', uploadedAttachment('img1')],
      ['', uploadedAttachment('img2', 'b.png')],
    ]);
    act(() => result.current.attachFiles(Array.from({ length: 11 }, (_, i) => file(`c${i}.png`))));
    expect(result.current.attachments).toHaveLength(10);
    expect(result.current.error).toBe('comments.attachments.errorTooMany:10');
  });

  test('maxAttachments: 1 refuses the second file and reports count 1', () => {
    const { result } = renderHook(() => useConversationAttachments(bucketConfig, roomContext, { maxAttachments: 1 }));
    act(() => result.current.attachFiles([file('a.png')]));
    expect(result.current.error).toBeUndefined();
    act(() => result.current.attachFiles([file('b.png')]));
    expect(result.current.attachments.map(item => item.name)).toEqual(['a.png']);
    expect(result.current.error).toBe('comments.attachments.errorTooMany:1');
    act(() => result.current.removeAttachment(result.current.attachments[0].id));
    act(() => result.current.attachFiles([file('c.png'), file('d.png')]));
    expect(result.current.attachments.map(item => item.name)).toEqual(['c.png']);
    expect(result.current.error).toBe('comments.attachments.errorTooMany:1');
    expect(mockUpload).not.toHaveBeenCalled();
  });

  test('textWithAttachment: the text and the image go in one send, and textSent runs after it is confirmed', async () => {
    mockUpload.mockResolvedValueOnce(uploadResult('img1'));
    const order: string[] = [];
    const sendEvent = vi.fn(async () => {
      order.push('send');
      return true;
    });
    const textSent = vi.fn(() => order.push('textSent'));
    const { result } = renderHook(() =>
      useConversationAttachments(bucketConfig, roomContext, { maxAttachments: 1, textWithAttachment: true })
    );
    act(() => result.current.attachFiles([file('a.png')]));
    await act(async () => {
      expect(await result.current.send('hello', sendEvent, textSent)).toBe(true);
    });
    expect(sendEvent.mock.calls).toEqual([['hello', uploadedAttachment('img1')]]);
    expect(order).toEqual(['send', 'textSent']);
    expect(result.current.attachments).toHaveLength(0);
  });

  test('textWithAttachment: with no staged file the text is sent alone', async () => {
    const sendEvent = vi.fn().mockResolvedValue(true);
    const textSent = vi.fn();
    const { result } = renderHook(() =>
      useConversationAttachments(bucketConfig, roomContext, { maxAttachments: 1, textWithAttachment: true })
    );
    await act(async () => {
      expect(await result.current.send('hello', sendEvent, textSent)).toBe(true);
    });
    expect(sendEvent.mock.calls).toEqual([['hello']]);
    expect(textSent).toHaveBeenCalledOnce();
    expect(mockUpload).not.toHaveBeenCalled();
  });

  test('textWithAttachment: a failed upload posts nothing, keeps the text unsent and marks the chip', async () => {
    mockUpload.mockRejectedValueOnce(new Error('HTTP 500'));
    const sendEvent = vi.fn().mockResolvedValue(true);
    const textSent = vi.fn();
    const { result } = renderHook(() =>
      useConversationAttachments(bucketConfig, roomContext, { maxAttachments: 1, textWithAttachment: true })
    );
    act(() => result.current.attachFiles([file('a.png')]));
    await act(async () => {
      expect(await result.current.send('hello', sendEvent, textSent)).toBe(false);
    });
    expect(sendEvent).not.toHaveBeenCalled();
    expect(textSent).not.toHaveBeenCalled();
    expect(result.current.attachments).toEqual([expect.objectContaining({ name: 'a.png', status: 'error' })]);
    expect(result.current.error).toBe('comments.attachments.uploadFailed');
  });

  test('textWithAttachment: an unconfirmed send keeps the text, and the retry sends both again in one call without re-uploading', async () => {
    mockUpload.mockResolvedValueOnce(uploadResult('img1'));
    const sendEvent = vi.fn().mockResolvedValueOnce(false).mockResolvedValueOnce(true);
    const textSent = vi.fn();
    const { result } = renderHook(() =>
      useConversationAttachments(bucketConfig, roomContext, { maxAttachments: 1, textWithAttachment: true })
    );
    act(() => result.current.attachFiles([file('a.png')]));
    await act(async () => {
      expect(await result.current.send('hello', sendEvent, textSent)).toBe(false);
    });
    expect(textSent).not.toHaveBeenCalled();
    expect(result.current.attachments).toEqual([expect.objectContaining({ name: 'a.png', status: 'error' })]);
    expect(result.current.error).toBe('comments.attachments.sendUnconfirmed');
    await act(async () => {
      expect(await result.current.send('hello', sendEvent, textSent)).toBe(true);
    });
    expect(sendEvent.mock.calls).toEqual([
      ['hello', uploadedAttachment('img1')],
      ['hello', uploadedAttachment('img1')],
    ]);
    expect(mockUpload).toHaveBeenCalledOnce();
    expect(textSent).toHaveBeenCalledOnce();
    expect(result.current.attachments).toHaveLength(0);
  });
});

describe('voice recordings', () => {
  const voice = { durationMs: 3200, waveform: [0, 512, 1024] };
  const recording = () => file('Voice message.webm', 'audio/webm');

  beforeEach(() => {
    mockUpload.mockReset();
  });

  test('uploads a voice recording and publishes it as a voice attachment', async () => {
    mockUpload.mockResolvedValue(uploadResult('voice-1'));
    const sendEvent = vi.fn().mockResolvedValue(true);
    const recorded = recording();
    const { result } = renderHook(() => useConversationAttachments(bucketConfig, roomContext));
    let sending!: Promise<boolean>;
    act(() => {
      sending = result.current.sendVoice(recorded, voice, sendEvent);
    });
    expect(result.current.isSending).toBe(true);
    await act(async () => {
      expect(await sending).toBe(true);
    });
    expect(mockUpload).toHaveBeenCalledExactlyOnceWith(
      'POST',
      '/upload',
      { filename: 'Voice message.webm' },
      recorded,
      expect.objectContaining({ headers: { 'Content-Type': 'audio/webm' } })
    );
    expect(sendEvent).toHaveBeenCalledExactlyOnceWith('', {
      externalReference: 'mxc://matrix.test/voice-1',
      displayName: 'Voice message.webm',
      mimeType: 'audio/webm',
      voice,
    });
    expect(result.current.isSending).toBe(false);
    expect(result.current.attachments).toHaveLength(0);
    expect(result.current.error).toBeUndefined();
  });

  test.each(['a rejected upload', 'a foreign media reference', 'another send in progress'])(
    'drops a voice recording after a failed upload (%s)',
    async reason => {
      const sendEvent = vi.fn();
      const { result } = renderHook(() => useConversationAttachments(bucketConfig, roomContext));
      let finishText: (confirmed: boolean) => void = () => {};
      let sendingText: Promise<boolean> | undefined;
      if (reason === 'a rejected upload') mockUpload.mockRejectedValue(new Error('HTTP 500'));
      if (reason === 'a foreign media reference')
        mockUpload.mockResolvedValue({ content_uri: 'mxc://elsewhere.test/x' });
      if (reason === 'another send in progress') {
        act(() => {
          sendingText = result.current.send('hello', () => new Promise(resolve => (finishText = resolve)), vi.fn());
        });
      }
      await act(async () => {
        expect(await result.current.sendVoice(recording(), voice, sendEvent)).toBe(false);
      });
      expect(mockUpload).toHaveBeenCalledTimes(sendingText ? 0 : 1);
      await act(async () => {
        finishText(true);
        await sendingText;
      });
      expect(sendEvent).not.toHaveBeenCalled();
      expect(result.current.error).toBe('comments.attachments.voiceUploadFailed');
      expect(result.current.attachments).toHaveLength(0);
    }
  );

  test('drops a voice recording silently once uploads are off', async () => {
    const sendEvent = vi.fn();
    const { result } = renderHook(() => useConversationAttachments({ ...bucketConfig, canUpload: false }, roomContext));
    await act(async () => {
      expect(await result.current.sendVoice(recording(), voice, sendEvent)).toBe(false);
    });
    expect(mockUpload).not.toHaveBeenCalled();
    expect(sendEvent).not.toHaveBeenCalled();
    expect(result.current.error).toBeUndefined();
  });

  test('drops a voice recording after an unconfirmed send', async () => {
    mockUpload.mockResolvedValue(uploadResult('voice-1'));
    const { result } = renderHook(() => useConversationAttachments(bucketConfig, roomContext));
    await act(async () => {
      expect(await result.current.sendVoice(recording(), voice, vi.fn().mockResolvedValue(false))).toBe(false);
    });
    expect(result.current.error).toBe('comments.attachments.sendUnconfirmed');
    expect(result.current.attachments).toHaveLength(0);
  });

  test('shows the microphone error until the next composer action', () => {
    const { result } = renderHook(() => useConversationAttachments(bucketConfig, roomContext));
    act(() => result.current.reportMicUnavailable());
    expect(result.current.error).toBe('comments.attachments.micUnavailable');
    act(() => result.current.attachFiles([file('a.pdf', 'application/pdf')]));
    expect(result.current.error).toBe('comments.attachments.errorUnsupportedType');
    act(() => result.current.reportMicUnavailable());
    act(() => result.current.attachFiles([file('a.png')]));
    expect(result.current.error).toBeUndefined();
  });
});
