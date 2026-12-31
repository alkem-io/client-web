import { act, render, waitFor } from '@testing-library/react';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import type { ChatMessage } from '@/crd/components/chat/types';
import { ConversationThread } from './ConversationThread';

type View = {
  onSendMessage: (text: string) => Promise<boolean>;
  onAttachFiles: (files: File[]) => void;
  onReply?: (messageId: string) => void;
  onCancelReply: () => void;
  onDraftChange: (value: string) => void;
  replyTarget?: { id: string };
  onEdit?: (messageId: string) => void;
  editTarget?: { id: string };
  onCancelEdit: () => void;
  draft?: string;
  attachments?: { id: string }[];
  onRemoveAttachment: (id: string) => void;
  newTabLinks?: string;
  messages: ChatMessage[];
  onStartVoiceMessage?: () => void;
  voiceRecording?: { startedAt: number; onCancel: () => void; onSend: () => void };
  attachmentError?: string;
  isSending?: boolean;
};
const harness = vi.hoisted(() => ({ view: null as View | null }));
vi.mock('@/crd/components/chat/ChatThreadView', () => ({
  ChatThreadView: (props: View) => {
    harness.view = props;
    return null;
  },
}));
const drafts = vi.hoisted(() => ({ clear: vi.fn(), set: vi.fn(), value: '' }));
vi.mock('@/main/userMessaging/ConversationDraftsContext', () => ({
  useConversationDrafts: () => ({
    drafts: {},
    getDraft: () => drafts.value,
    setDraft: drafts.set,
    clearDraft: drafts.clear,
  }),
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
  drafts.value = '';
  drafts.clear.mockReset();
  drafts.set.mockReset();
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
  it('tells the host of a draft the reader changes, and not of one put back after a refused send', async () => {
    const onDraftChange = vi.fn();
    render(
      <ConversationThread
        conversationId="conversation"
        roomId="room"
        attachmentsAllowed={false}
        messages={[]}
        messagesLoading={false}
        sendEvent={vi.fn().mockResolvedValue(false)}
        onDraftChange={onDraftChange}
      />
    );
    await act(async () => {
      await renderedView().onSendMessage('hi');
    });
    expect(drafts.set).toHaveBeenCalledExactlyOnceWith('conversation', 'hi');
    expect(onDraftChange).not.toHaveBeenCalled();

    act(() => renderedView().onDraftChange('hi there'));
    expect(drafts.set).toHaveBeenLastCalledWith('conversation', 'hi there');
    expect(onDraftChange).toHaveBeenCalledExactlyOnceWith('hi there');
  });

  const photo = (name = 'photo.png') => new File(['original'], name, { type: 'image/png' });
  const uploaded = (name = 'photo.png') => ({
    externalReference: 'mxc://matrix.test/media-1',
    displayName: name,
    mimeType: 'image/png',
  });
  const renderComposer = (send = vi.fn().mockResolvedValue(true)) => {
    render(
      <ConversationThread
        conversationId="conversation"
        roomId="room"
        attachmentsAllowed={true}
        messages={[]}
        messagesLoading={false}
        sendEvent={send}
      />
    );
    return send;
  };
  const submit = async (text: string) => {
    let sent: boolean | undefined;
    await act(async () => {
      sent = await renderedView().onSendMessage(text);
    });
    return sent;
  };

  it('text and an image are one send, and the draft leaves the composer only once the image is uploaded', async () => {
    let finishUpload!: (value: { content_uri: string }) => void;
    upload.mockReturnValueOnce(new Promise(resolve => (finishUpload = resolve)));
    const send = renderComposer();
    const selected = photo('résumé.png');
    act(() => renderedView().onAttachFiles([selected]));
    let sending!: Promise<boolean>;
    act(() => {
      sending = renderedView().onSendMessage('caption');
    });
    expect(upload).toHaveBeenCalledExactlyOnceWith(
      'POST',
      '/upload',
      { filename: 'résumé.png' },
      selected,
      expect.objectContaining({ prefix: '/_matrix/media/v3' })
    );
    expect(send).not.toHaveBeenCalled();
    expect(drafts.clear).not.toHaveBeenCalled();

    await act(async () => {
      finishUpload({ content_uri: 'mxc://matrix.test/media-1' });
      expect(await sending).toBe(true);
    });
    expect(send).toHaveBeenCalledExactlyOnceWith('caption', uploaded('résumé.png'), undefined);
    expect(drafts.clear).toHaveBeenCalledExactlyOnceWith('conversation');
    expect(drafts.set).not.toHaveBeenCalled();
    expect(renderedView().attachments).toEqual([]);
  });

  it('with several files the text goes with the first, and the others follow without text', async () => {
    const send = renderComposer();
    act(() => renderedView().onAttachFiles([photo('a.png'), photo('b.png'), photo('c.png')]));
    expect(await submit('caption')).toBe(true);
    expect(send.mock.calls).toEqual([
      ['caption', uploaded('a.png'), undefined],
      ['', uploaded('b.png')],
      ['', uploaded('c.png')],
    ]);
    expect(drafts.clear).toHaveBeenCalledExactlyOnceWith('conversation');
  });

  it('an image without text is sent alone and leaves the draft as it is', async () => {
    const send = renderComposer();
    act(() => renderedView().onAttachFiles([photo()]));
    expect(await submit('')).toBe(true);
    expect(send).toHaveBeenCalledExactlyOnceWith('', uploaded());
    expect(drafts.clear).not.toHaveBeenCalled();
  });

  it('a failed upload posts nothing and keeps both the text and the file', async () => {
    upload.mockRejectedValueOnce(new Error('HTTP 500'));
    const send = renderComposer();
    act(() => renderedView().onAttachFiles([photo()]));
    expect(await submit('caption')).toBe(false);
    expect(send).not.toHaveBeenCalled();
    expect(drafts.clear).not.toHaveBeenCalled();
    expect(renderedView().attachments).toHaveLength(1);
  });

  it('a captioned send that is not confirmed puts the text back, and the retry does not upload again', async () => {
    const send = renderComposer(vi.fn().mockResolvedValueOnce(false).mockResolvedValue(true));
    act(() => renderedView().onAttachFiles([photo()]));
    expect(await submit('caption')).toBe(false);
    expect(drafts.set).toHaveBeenCalledExactlyOnceWith('conversation', 'caption');
    expect(renderedView().attachments).toHaveLength(1);

    expect(await submit('caption')).toBe(true);
    expect(upload).toHaveBeenCalledOnce();
    expect(send).toHaveBeenLastCalledWith('caption', uploaded(), undefined);
  });

  it('a later file that is not confirmed does not bring back the text already sent', async () => {
    const send = renderComposer(
      vi.fn().mockResolvedValueOnce(true).mockResolvedValueOnce(false).mockResolvedValue(true)
    );
    act(() => renderedView().onAttachFiles([photo('a.png'), photo('b.png')]));
    expect(await submit('caption')).toBe(false);
    expect(drafts.set).not.toHaveBeenCalled();
    expect(renderedView().attachments).toHaveLength(1);

    expect(await submit('')).toBe(true);
    expect(send).toHaveBeenLastCalledWith('', uploaded('b.png'));
  });
});

describe('replies', () => {
  const message = (id: string) => ({ id, content: id, timestampMs: 0, reactions: [], isOwn: false });
  const renderThread = (props: Partial<Parameters<typeof ConversationThread>[0]> = {}) => {
    const send = vi.fn().mockResolvedValue(true);
    render(
      <ConversationThread
        conversationId="conversation"
        roomId="room"
        attachmentsAllowed={true}
        canReply={true}
        messages={[message('$parent'), message('$other')]}
        messagesLoading={false}
        sendEvent={send}
        {...props}
      />
    );
    return { send };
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
    renderThread({ sendEvent: vi.fn().mockResolvedValue(result) });
    act(() => renderedView().onReply?.('$parent'));
    await act(async () => {
      await renderedView().onSendMessage('yes');
    });
    expect(drafts.set).toHaveBeenCalledExactlyOnceWith('conversation', 'yes');
    expect(renderedView().replyTarget?.id).toBe('$parent');
  });

  it('a send that fails gets its reply back with its draft', async () => {
    renderThread({ sendEvent: vi.fn().mockRejectedValue(new Error('refused')) });
    act(() => renderedView().onReply?.('$parent'));
    await act(async () => {
      await renderedView()
        .onSendMessage('yes')
        .catch(() => undefined);
    });
    expect(drafts.set).toHaveBeenCalledExactlyOnceWith('conversation', 'yes');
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
    expect(send).toHaveBeenCalledOnce();
    expect(send.mock.calls[0][2]).toBeUndefined();
  });
});

describe('messages handed to the thread', () => {
  // A fresh object on every call, as the connector maps every message on every render.
  const message = (id: string, extra: Partial<ChatMessage> = {}): ChatMessage => ({
    id,
    author: { id: 'alice', name: 'Alice' },
    content: id,
    timestampMs: 1,
    reactions: [],
    attachments: [{ id: `${id}-file`, url: `https://files.test/${id}`, displayName: 'file', onLoadError: () => {} }],
    isOwn: false,
    ...extra,
  });
  const renderThread = (messages: ChatMessage[]) => {
    const props = { conversationId: 'conversation', roomId: 'room', attachmentsAllowed: true, messagesLoading: false };
    const view = render(<ConversationThread {...props} messages={messages} sendEvent={vi.fn()} />);
    return (next: ChatMessage[]) =>
      view.rerender(<ConversationThread {...props} messages={next} sendEvent={vi.fn()} />);
  };

  it('keeps the object of every message that did not change when a new one arrives', () => {
    const update = renderThread([message('$a'), message('$b')]);
    const [a, b] = renderedView().messages;
    update([message('$a'), message('$b'), message('$c')]);
    const [keptA, keptB, c] = renderedView().messages;
    expect(keptA).toBe(a);
    expect(keptB).toBe(b);
    expect(c.id).toBe('$c');
  });

  it('hands on the same list when no message changed', () => {
    const update = renderThread([message('$a')]);
    const shown = renderedView().messages;
    update([message('$a')]);
    expect(renderedView().messages).toBe(shown);
  });

  it('hands on the new object of a message that was edited, reacted to, or whose attachment is retried', () => {
    const update = renderThread([message('$a'), message('$b'), message('$c')]);
    const before = renderedView().messages;
    const edited = message('$a', { content: 'edited' });
    const reacted = message('$b', { reactions: [{ emoji: '👍', count: 1, hasReacted: true }] });
    const retried = message('$c', {
      attachments: [{ id: '$c-file', url: 'https://files.test/$c', displayName: 'file', retryKey: 1 }],
    });
    update([edited, reacted, retried]);
    expect(renderedView().messages).toEqual([edited, reacted, retried]);
    for (const [index, shown] of renderedView().messages.entries()) expect(shown).not.toBe(before[index]);
  });
});

describe('edits', () => {
  const message = (id: string, content: string, isOwn: boolean): ChatMessage => ({
    id,
    content,
    timestampMs: 1,
    reactions: [],
    isOwn,
  });
  const messages = [message('$hello', 'hello', true), message('$other', 'other', false)];
  const renderThread = (props: Partial<Parameters<typeof ConversationThread>[0]> = {}) => {
    const send = vi.fn().mockResolvedValue(true);
    const all = {
      conversationId: 'conversation',
      roomId: 'room',
      attachmentsAllowed: true,
      canReply: true,
      messages,
      messagesLoading: false,
      sendEvent: send,
      ...props,
    };
    const view = render(<ConversationThread {...all} />);
    const rerender = (next: Partial<Parameters<typeof ConversationThread>[0]>) =>
      view.rerender(<ConversationThread {...all} {...next} />);
    return { send: all.sendEvent, rerender, unmount: view.unmount };
  };
  const editHello = () => {
    act(() => renderedView().onEdit?.('$hello'));
    act(() => renderedView().onDraftChange('hello world'));
  };
  beforeEach(() => {
    drafts.value = 'unsent';
  });

  it('saving an edit sends a replacement and keeps the draft', async () => {
    const { send } = renderThread();
    act(() => renderedView().onReply?.('$other'));
    act(() => renderedView().onEdit?.('$hello'));
    expect(renderedView().draft).toBe('hello');
    expect(renderedView().editTarget?.id).toBe('$hello');
    expect(renderedView().replyTarget).toBeUndefined();

    act(() => renderedView().onDraftChange('hello world'));
    await act(async () => {
      await renderedView().onSendMessage('hello world');
    });
    expect(send).toHaveBeenCalledExactlyOnceWith('hello world', undefined, undefined, '$hello', []);
    expect(renderedView().editTarget).toBeUndefined();
    expect(renderedView().draft).toBe('unsent');
    expect(drafts.set).not.toHaveBeenCalled();
    expect(drafts.clear).not.toHaveBeenCalled();
  });

  it('an unchanged edit sends nothing', async () => {
    const { send } = renderThread();
    act(() => renderedView().onEdit?.('$hello'));
    await act(async () => {
      await renderedView().onSendMessage('hello');
    });
    expect(send).not.toHaveBeenCalled();
    expect(renderedView().editTarget).toBeUndefined();
  });

  it('editing a message puts its mentions back in the composer, and saving it unchanged sends nothing', async () => {
    const ann = '11111111-2222-3333-4444-555555555555';
    const mention: ChatMessage = {
      ...message('$mention', 'hi @Ann and @Bo', true),
      formattedBody: `hi <a href="https://matrix.to/#/@${ann}:hs">Ann</a> and <a href="https://matrix.to/#/@bo:hs">Bo</a>`,
      // Only a person the message declares is a mention: the anchor to Bo is a link.
      mentions: { [`@${ann}:hs`]: { name: 'Ann' } },
    };
    // A thread that offers no mentions edits the message as the text it reads as.
    const plain = renderThread({ messages: [...messages, mention] });
    act(() => renderedView().onEdit?.('$mention'));
    expect(renderedView().draft).toBe('hi @Ann and @Bo');
    plain.unmount();

    const { send } = renderThread({ messages: [...messages, mention], mentionSearch: vi.fn() });
    act(() => renderedView().onEdit?.('$mention'));
    expect(renderedView().draft).toBe(`hi [@Ann](${ann}) and @Bo`);

    await act(async () => {
      await renderedView().onSendMessage(`hi [@Ann](${ann}) and @Bo`);
    });
    expect(send).not.toHaveBeenCalled();
    expect(renderedView().editTarget).toBeUndefined();

    // A changed edit names the people the message mentions already, so they are not told again.
    act(() => renderedView().onEdit?.('$mention'));
    await act(async () => {
      await renderedView().onSendMessage(`hey [@Ann](${ann}) and @Bo`);
    });
    expect(send).toHaveBeenCalledExactlyOnceWith(`hey [@Ann](${ann}) and @Bo`, undefined, undefined, '$mention', [
      `@${ann}:hs`,
    ]);
  });

  it('a mention sent as a link before mentions were HTML is edited as a mention of the person it declares', () => {
    const ann = '11111111-2222-3333-4444-555555555555';
    const old: ChatMessage = {
      ...message('$old', 'hi [@Ann](https://alkem.io/user/ann) and [@Zed](https://alkem.io/user/zed)', true),
      mentions: { [`@${ann}:hs`]: { name: 'Ann', href: 'https://alkem.io/user/ann' } },
    };
    renderThread({ messages: [...messages, old], mentionSearch: vi.fn() });
    act(() => renderedView().onEdit?.('$old'));
    // A link to someone the message does not declare stays a link, never an unresolvable mention.
    expect(renderedView().draft).toBe(`hi [@Ann](${ann}) and [\\@Zed](https://alkem.io/user/zed)`);
  });

  it('cancelling an edit tells the host the composer changed', () => {
    const onDraftChange = vi.fn();
    renderThread({ onDraftChange });
    editHello();
    onDraftChange.mockClear();
    act(() => renderedView().onCancelEdit?.());
    expect(onDraftChange).toHaveBeenCalled();
  });

  it('a confirmed edit leaves an edit chosen meanwhile in place', async () => {
    let confirm: (confirmed: boolean) => void = () => {};
    const sendEvent = vi.fn(() => new Promise<boolean>(resolve => (confirm = resolve)));
    renderThread({ sendEvent, messages: [...messages, message('$later', 'later', true)] });
    editHello();
    let saved: Promise<boolean> | undefined;
    act(() => {
      saved = renderedView().onSendMessage('hello world');
    });
    act(() => renderedView().onEdit?.('$later'));
    await act(async () => {
      confirm(true);
      await saved;
    });
    expect(renderedView().editTarget?.id).toBe('$later');
    expect(renderedView().draft).toBe('later');
  });

  it('a refused edit stays in edit mode with its text', async () => {
    renderThread({ sendEvent: vi.fn().mockResolvedValue(false) });
    editHello();
    await act(async () => {
      await renderedView().onSendMessage('hello world');
    });
    expect(renderedView().editTarget?.id).toBe('$hello');
    expect(renderedView().draft).toBe('hello world');
  });

  it('cancelling an edit restores the draft', () => {
    const { send } = renderThread();
    editHello();
    act(() => renderedView().onCancelEdit());
    expect(renderedView().editTarget).toBeUndefined();
    expect(renderedView().draft).toBe('unsent');
    expect(drafts.set).not.toHaveBeenCalledWith('conversation', 'hello world');
    expect(send).not.toHaveBeenCalled();
  });

  it('choosing Reply ends edit mode', () => {
    renderThread();
    act(() => renderedView().onEdit?.('$hello'));
    expect(renderedView().editTarget?.id).toBe('$hello');
    act(() => renderedView().onReply?.('$other'));
    expect(renderedView().editTarget).toBeUndefined();
    expect(renderedView().replyTarget?.id).toBe('$other');
    expect(renderedView().draft).toBe('unsent');
  });

  it('an edited message that leaves the thread ends edit mode', async () => {
    const { send, rerender } = renderThread();
    act(() => renderedView().onEdit?.('$hello'));
    expect(renderedView().editTarget?.id).toBe('$hello');
    rerender({ messages: [messages[1]] });
    expect(renderedView().editTarget).toBeUndefined();
    expect(renderedView().draft).toBe('unsent');
    await act(async () => {
      await renderedView().onSendMessage('next');
    });
    expect(send).toHaveBeenCalledExactlyOnceWith('next', undefined, undefined);
  });

  it('deleting the message being edited or replied to ends that mode', () => {
    const deleted = (target: ChatMessage) => ({ ...target, content: '', deleted: true });
    const { rerender } = renderThread();
    act(() => renderedView().onEdit?.('$hello'));
    rerender({ messages: [deleted(messages[0]), messages[1]] });
    expect(renderedView().editTarget).toBeUndefined();
    expect(renderedView().draft).toBe('unsent');

    act(() => renderedView().onReply?.('$other'));
    expect(renderedView().replyTarget?.id).toBe('$other');
    rerender({ messages: [messages[0], deleted(messages[1])] });
    expect(renderedView().replyTarget).toBeUndefined();
  });

  it('a refused deletion does not bring back the edit it ended', () => {
    const { rerender } = renderThread();
    act(() => renderedView().onEdit?.('$hello'));
    rerender({ messages: [{ ...messages[0], content: '', deleted: true }, messages[1]] });
    act(() => renderedView().onDraftChange?.('typed meanwhile'));
    expect(drafts.set).toHaveBeenLastCalledWith('conversation', 'typed meanwhile');
    drafts.value = 'typed meanwhile';

    rerender({ messages: [...messages] });
    expect(renderedView().editTarget).toBeUndefined();
    expect(renderedView().draft).toBe('typed meanwhile');
  });

  it('a refused deletion does not bring back the reply it ended', () => {
    const { rerender } = renderThread();
    act(() => renderedView().onReply?.('$other'));
    expect(renderedView().replyTarget?.id).toBe('$other');
    rerender({ messages: [messages[0], { ...messages[1], content: '', deleted: true }] });
    rerender({ messages: [...messages] });
    expect(renderedView().replyTarget).toBeUndefined();
  });

  it('offers Edit exactly when Reply is offered', () => {
    const { rerender } = renderThread();
    expect(renderedView().onEdit).toBeDefined();
    act(() => renderedView().onEdit?.('$hello'));
    expect(renderedView().editTarget?.id).toBe('$hello');
    act(() => renderedView().onCancelEdit());

    act(() => renderedView().onAttachFiles([new File(['original'], 'photo.png', { type: 'image/png' })]));
    expect(renderedView().onEdit).toBeUndefined();
    const staged = renderedView().attachments?.[0];
    if (!staged) throw new Error('No staged attachment');
    act(() => renderedView().onRemoveAttachment(staged.id));
    expect(renderedView().onEdit).toBeDefined();

    rerender({ canReply: false });
    expect(renderedView().onEdit).toBeUndefined();
  });
});

describe('voice messages', () => {
  const isTypeSupported = vi.fn<(mimeType: string) => boolean>();
  const getUserMedia = vi.fn();
  /** The smallest recording there is: an Opus header and one packet. */
  const RECORDED = new Uint8Array([0x63, 0xa2, 0x81, 1, 0xa3, 0x85, 0x81, 0, 0, 0x80, 0xf8]);
  class StubRecorder {
    static isTypeSupported = isTypeSupported;
    state = 'inactive';
    ondataavailable?: (event: { data: Blob }) => void;
    onstop?: () => void;
    constructor(readonly stream: MediaStream) {}
    start() {
      this.state = 'recording';
    }
    stop() {
      this.state = 'inactive';
      queueMicrotask(() => {
        this.ondataavailable?.({ data: new Blob([RECORDED]) });
        this.onstop?.();
      });
    }
  }
  const renderThread = () => {
    const send = vi.fn().mockResolvedValue(true);
    const { unmount } = render(
      <ConversationThread
        conversationId="conversation"
        roomId="room"
        attachmentsAllowed={true}
        canReply={true}
        messages={[]}
        messagesLoading={false}
        sendEvent={send}
      />
    );
    return { send, unmount };
  };
  const startRecording = () => act(async () => renderedView().onStartVoiceMessage?.());

  beforeEach(() => {
    isTypeSupported.mockReset().mockImplementation(mimeType => mimeType === 'audio/webm;codecs=opus');
    getUserMedia.mockReset().mockResolvedValue({ getTracks: () => [{ stop: vi.fn() }] });
    vi.stubGlobal('MediaRecorder', StubRecorder);
    vi.stubGlobal(
      'OfflineAudioContext',
      class {
        decodeAudioData = async () => ({ getChannelData: () => new Float32Array(1000).fill(0.5) });
      }
    );
    vi.stubGlobal('navigator', { mediaDevices: { getUserMedia } });
  });
  afterEach(() => {
    vi.unstubAllGlobals();
  });

  it('records and sends a voice message as a voice attachment', async () => {
    let uploaded: (value: { content_uri: string }) => void = () => {};
    upload.mockImplementationOnce(() => new Promise(resolve => (uploaded = resolve)));
    const { send } = renderThread();
    expect(renderedView().onEdit).toBeTypeOf('function');
    await startRecording();
    expect(renderedView().voiceRecording?.startedAt).toBeTypeOf('number');
    expect(renderedView().onEdit).toBeUndefined();

    act(() => renderedView().voiceRecording?.onSend());
    await waitFor(() => expect(renderedView().voiceRecording).toBeUndefined());
    expect(renderedView().isSending).toBe(true);
    expect(renderedView().onEdit).toBeUndefined();
    await act(async () => uploaded({ content_uri: 'mxc://matrix.test/media-1' }));
    await waitFor(() =>
      expect(send).toHaveBeenCalledExactlyOnceWith('', {
        externalReference: 'mxc://matrix.test/media-1',
        displayName: 'Voice message.ogg',
        mimeType: 'audio/ogg',
        voice: { durationMs: expect.any(Number), waveform: Array(100).fill(1024) },
      })
    );
    expect(upload).toHaveBeenCalledTimes(1);
    await waitFor(() => expect(renderedView().onEdit).toBeTypeOf('function'));
  });

  it('offers the microphone only where the browser can record', () => {
    const { unmount } = renderThread();
    expect(renderedView().onStartVoiceMessage).toBeTypeOf('function');
    unmount();
    isTypeSupported.mockReturnValue(false);
    renderThread();
    expect(renderedView().onStartVoiceMessage).toBeUndefined();
  });

  it('shows the microphone error on the composer error line', async () => {
    getUserMedia.mockRejectedValue(new DOMException('', 'NotAllowedError'));
    renderThread();
    await startRecording();
    expect(renderedView().attachmentError).toBe('comments.attachments.micUnavailable');

    // Trying again starts clean: the line does not outlive a recording that then works.
    getUserMedia.mockReturnValueOnce(new Promise(() => {}));
    await startRecording();
    expect(renderedView().attachmentError).toBeUndefined();

    act(() => renderedView().onAttachFiles([new File(['text'], 'notes.txt', { type: 'text/plain' })]));
    expect(renderedView().attachmentError).toBe('comments.attachments.errorUnsupportedType');
  });
});
