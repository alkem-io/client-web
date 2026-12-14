import { act, render } from '@testing-library/react';
import { beforeEach, describe, expect, it, vi } from 'vitest';
import { ConversationThread } from './ConversationThread';

type View = {
  onSendMessage: (text: string) => Promise<boolean>;
  onAttachFiles: (files: File[]) => void;
  onReply?: (messageId: string) => void;
  onCancelReply: () => void;
  replyTarget?: { id: string };
  newTabLinks?: string;
};
const harness = vi.hoisted(() => ({ view: null as View | null }));
vi.mock('@/crd/components/chat/ChatThreadView', () => ({
  ChatThreadView: (props: View) => {
    harness.view = props;
    return null;
  },
}));
vi.mock('react-i18next', () => ({ useTranslation: () => ({ t: (key: string) => key }) }));
vi.mock('./attachments/useConversationStorageConfig', () => ({
  useConversationStorageConfig: () => ({
    storageConfig: {
      storageBucketId: 'bucket',
      allowedMimeTypes: ['image/png'],
      maxFileSize: 50 * 1024 * 1024,
      canUpload: true,
    },
  }),
}));

const renderedView = () => {
  if (!harness.view) throw new Error('Conversation composer not rendered');
  return harness.view;
};

const upload = vi.fn();
vi.mock('@/core/matrix/activeClient', () => ({
  useMatrixClient: () => ({ getUserId: () => '@me:matrix.test', http: { authedRequest: upload } }),
}));
beforeEach(() => {
  upload.mockReset().mockResolvedValue({ content_uri: 'mxc://matrix.test/media-1' });
});

describe('links in messages', () => {
  const renderThread = () =>
    render(
      <ConversationThread
        conversationId="conversation"
        roomId="room"
        attachmentsAllowed={true}
        messages={[]}
        messagesLoading={false}
        sendEvent={vi.fn()}
        onClearDraft={vi.fn()}
        onRestoreDraft={vi.fn()}
      />
    );

  it('opens every web link in a new tab in a browser', () => {
    renderThread();
    expect(renderedView().newTabLinks).toBe('all');
  });

  it('keeps links to the platform in place inside the native app', () => {
    vi.stubGlobal('Capacitor', { isNativePlatform: () => true });
    renderThread();
    expect(renderedView().newTabLinks).toBe('external');
  });
});

describe('native conversation composer', () => {
  it.each([true, false])('waits for native text acknowledgement before uploading a file (%s)', async confirmed => {
    let acknowledge!: (accepted: boolean) => void;
    const pending = new Promise<boolean>(resolve => {
      acknowledge = resolve;
    });
    const send = vi.fn().mockReturnValueOnce(pending).mockResolvedValue(true);
    const clear = vi.fn();
    const restore = vi.fn();
    render(
      <ConversationThread
        conversationId="conversation"
        roomId="room"
        attachmentsAllowed={true}
        messages={[]}
        messagesLoading={false}
        sendEvent={send}
        onClearDraft={clear}
        onRestoreDraft={restore}
      />
    );
    const selected = new File(['original'], 'résumé.png', { type: 'image/png' });
    act(() => harness.view?.onAttachFiles([selected]));
    let sending!: Promise<boolean>;
    act(() => {
      sending = renderedView().onSendMessage('draft text');
    });
    expect(clear).toHaveBeenCalledTimes(1);
    expect(send).toHaveBeenCalledExactlyOnceWith('draft text', undefined, undefined);
    expect(upload).not.toHaveBeenCalled();
    await act(async () => {
      acknowledge(confirmed);
      await sending;
    });
    if (confirmed) {
      expect(restore).not.toHaveBeenCalled();
      expect(upload).toHaveBeenCalledExactlyOnceWith(
        'POST',
        '/upload',
        { filename: 'résumé.png' },
        selected,
        expect.objectContaining({ prefix: '/_matrix/media/v3' })
      );
      expect(send).toHaveBeenLastCalledWith('', {
        externalReference: 'mxc://matrix.test/media-1',
        displayName: 'résumé.png',
        mimeType: 'image/png',
      });
    } else {
      expect(restore).toHaveBeenCalledExactlyOnceWith('draft text');
      expect(upload).not.toHaveBeenCalled();
      expect(send).toHaveBeenCalledTimes(1);
    }
  });

  it('a rejected reference send preserves the uploaded reference without restoring confirmed text', async () => {
    const send = vi.fn().mockResolvedValueOnce(true).mockResolvedValueOnce(false).mockResolvedValue(true);
    const clear = vi.fn();
    const restore = vi.fn();
    render(
      <ConversationThread
        conversationId="conversation"
        roomId="room"
        attachmentsAllowed={true}
        messages={[]}
        messagesLoading={false}
        sendEvent={send}
        onClearDraft={clear}
        onRestoreDraft={restore}
      />
    );
    act(() => harness.view?.onAttachFiles([new File(['original'], 'photo.png', { type: 'image/png' })]));
    await act(async () => {
      expect(await renderedView().onSendMessage('confirmed text')).toBe(false);
    });
    expect(restore).not.toHaveBeenCalled();
    expect(clear).toHaveBeenCalledTimes(1);
    await act(async () => {
      expect(await renderedView().onSendMessage('')).toBe(true);
    });
    expect(upload).toHaveBeenCalledTimes(1);
    expect(send).toHaveBeenLastCalledWith('', {
      externalReference: 'mxc://matrix.test/media-1',
      displayName: 'photo.png',
      mimeType: 'image/png',
    });
    expect(clear).toHaveBeenCalledTimes(1);
  });
});

describe('replies', () => {
  const message = (id: string) => ({ id, content: id, timestampMs: 0, reactions: [], isOwn: false });
  const renderThread = (props: Partial<Parameters<typeof ConversationThread>[0]> = {}) => {
    const send = vi.fn().mockResolvedValue(true);
    const restore = vi.fn();
    render(
      <ConversationThread
        conversationId="conversation"
        roomId="room"
        attachmentsAllowed={true}
        canReply={true}
        messages={[message('$parent'), message('$other')]}
        messagesLoading={false}
        sendEvent={send}
        onClearDraft={vi.fn()}
        onRestoreDraft={restore}
        {...props}
      />
    );
    return { send, restore };
  };

  it('a text send carries the message being replied to, which is then no longer replied to', async () => {
    const { send } = renderThread();
    act(() => renderedView().onReply?.('$parent'));
    expect(renderedView().replyTarget?.id).toBe('$parent');

    await act(async () => {
      await renderedView().onSendMessage('yes');
    });
    expect(send).toHaveBeenCalledExactlyOnceWith('yes', undefined, '$parent');
    expect(renderedView().replyTarget).toBeUndefined();

    await act(async () => {
      await renderedView().onSendMessage('and also');
    });
    expect(send).toHaveBeenLastCalledWith('and also', undefined, undefined);
  });

  it('a cancelled reply is not sent', async () => {
    const { send } = renderThread();
    act(() => renderedView().onReply?.('$parent'));
    act(() => renderedView().onCancelReply());
    expect(renderedView().replyTarget).toBeUndefined();

    await act(async () => {
      await renderedView().onSendMessage('plain');
    });
    expect(send).toHaveBeenCalledExactlyOnceWith('plain', undefined, undefined);
  });

  it.each([false, undefined])('a send that is not confirmed (%s) gets its reply back with its draft', async result => {
    const { restore } = renderThread({ sendEvent: vi.fn().mockResolvedValue(result) });
    act(() => renderedView().onReply?.('$parent'));
    await act(async () => {
      await renderedView().onSendMessage('yes');
    });
    expect(restore).toHaveBeenCalledExactlyOnceWith('yes');
    expect(renderedView().replyTarget?.id).toBe('$parent');
  });

  it('a send that fails gets its reply back with its draft', async () => {
    const { restore } = renderThread({ sendEvent: vi.fn().mockRejectedValue(new Error('refused')) });
    act(() => renderedView().onReply?.('$parent'));
    await act(async () => {
      await renderedView()
        .onSendMessage('yes')
        .catch(() => undefined);
    });
    expect(restore).toHaveBeenCalledExactlyOnceWith('yes');
    expect(renderedView().replyTarget?.id).toBe('$parent');
  });

  // What the reader did about replies while the send was under way stands when that send fails.
  it.each([
    ['another reply chosen', () => renderedView().onReply?.('$other'), '$other'],
    [
      'another reply chosen and cancelled',
      () => {
        renderedView().onReply?.('$other');
        renderedView().onCancelReply();
      },
      undefined,
    ],
  ])('a failed send does not undo %s meanwhile', async (_name, meanwhile, expected) => {
    let fail!: () => void;
    const pending = new Promise<boolean>(resolve => {
      fail = () => resolve(false);
    });
    renderThread({ sendEvent: vi.fn().mockReturnValue(pending) });
    act(() => renderedView().onReply?.('$parent'));
    let sending!: Promise<boolean>;
    act(() => {
      sending = renderedView().onSendMessage('yes');
    });
    act(() => meanwhile());
    await act(async () => {
      fail();
      await sending;
    });
    expect(renderedView().replyTarget?.id).toBe(expected);
  });

  it('a message that has gone from the thread is no longer replied to', async () => {
    const { send } = renderThread();
    act(() => renderedView().onReply?.('$gone'));
    expect(renderedView().replyTarget).toBeUndefined();
    await act(async () => {
      await renderedView().onSendMessage('yes');
    });
    expect(send).toHaveBeenCalledExactlyOnceWith('yes', undefined, undefined);
  });

  it('takes no replies without canReply', () => {
    renderThread({ canReply: false });
    expect(renderedView().onReply).toBeUndefined();
  });

  it('a staged file ends the reply: its send carries none', async () => {
    const { send } = renderThread();
    act(() => renderedView().onReply?.('$parent'));
    act(() => renderedView().onAttachFiles([new File(['original'], 'photo.png', { type: 'image/png' })]));
    expect(renderedView().onReply).toBeUndefined();
    expect(renderedView().replyTarget).toBeUndefined();
    await act(async () => {
      await renderedView().onSendMessage('caption');
    });
    for (const call of send.mock.calls) expect(call[2]).toBeUndefined();
  });
});
