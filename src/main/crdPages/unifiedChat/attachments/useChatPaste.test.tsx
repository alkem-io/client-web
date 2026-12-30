import { act, fireEvent, render, screen } from '@testing-library/react';
import type { ComponentProps } from 'react';
import { beforeEach, describe, expect, test, vi } from 'vitest';
import { CallChatPanel } from '@/crd/components/call/CallChatPanel';
import { ConversationThread } from '../ConversationThread';

const attachments = vi.hoisted(() => ({ enabled: true, isSending: false, attachFiles: vi.fn() }));
vi.mock('./useConversationAttachments', () => ({
  useConversationAttachments: () => ({ ...attachments, attachments: [], removeAttachment: vi.fn(), send: vi.fn() }),
}));
vi.mock('./useConversationStorageConfig', () => ({ useConversationStorageConfig: () => ({}) }));
vi.mock('@/main/userMessaging/ConversationDraftsContext', () => ({
  useConversationDrafts: () => ({ getDraft: () => '', setDraft: vi.fn(), clearDraft: vi.fn() }),
}));
vi.mock('react-i18next', () => ({ useTranslation: () => ({ t: (key: string) => key }) }));
vi.mock('@/crd/primitives/avatar');

describe('pasting an image into a conversation', () => {
  beforeEach(() => {
    attachments.enabled = true;
    attachments.isSending = false;
    attachments.attachFiles.mockReset();
  });

  const image = new File(['png'], 'image.png', { type: 'image/png' });
  const paste = (target: Element, types = ['Files'], files = [image]) =>
    fireEvent.paste(target, { clipboardData: { files, types, getData: () => '' } });

  const thread = (props: Partial<ComponentProps<typeof ConversationThread>> = {}) => (
    <ConversationThread
      conversationId="conversation"
      roomId="room"
      attachmentsAllowed={true}
      messages={[{ id: 'hello', content: 'hello', timestampMs: 1, reactions: [], isOwn: true }]}
      messagesLoading={false}
      sendEvent={vi.fn()}
      {...props}
    />
  );
  const composer = () => screen.getByRole('textbox', { name: 'thread.messagePlaceholder' });
  const focused = () => document.activeElement as HTMLElement;
  const nextFrame = () => act(() => new Promise(resolve => requestAnimationFrame(resolve)));

  test('a paste right after opening stages the image once and moves the focus to the composer', async () => {
    render(thread());
    await nextFrame();
    expect(paste(focused())).toBe(false);
    expect(attachments.attachFiles).toHaveBeenCalledExactlyOnceWith([image]);
    expect(composer()).toHaveFocus();
  });

  test('with the focus on a button of the chat the image is staged, wherever the event lands', () => {
    render(
      <>
        <p>page text</p>
        <div role="dialog" aria-label="Chat" data-chat="">
          <button type="button">Back</button>
          {thread()}
        </div>
      </>
    );
    act(() => screen.getByRole('button', { name: 'Back' }).focus());
    paste(screen.getByText('hello'));
    expect(attachments.attachFiles).toHaveBeenCalledTimes(1);

    act(() => screen.getByRole('button', { name: 'Back' }).focus());
    paste(screen.getByText('page text'));
    expect(attachments.attachFiles).toHaveBeenCalledTimes(2);
  });

  test.each([
    ['plain', undefined],
    ['mentions', vi.fn()],
  ])('a paste in the %s composer still stages the image once', (_name, mentionSearch) => {
    render(thread({ mentionSearch }));
    act(() => composer().focus());
    paste(composer());
    expect(attachments.attachFiles).toHaveBeenCalledExactlyOnceWith([image]);
  });

  test.each([
    ['plain', undefined],
    ['mentions', vi.fn()],
  ])('a paste that lands beside the box in the %s composer moves the focus to the box', (_name, mentionSearch) => {
    render(thread({ mentionSearch }));
    const attach = screen.getByRole('button', { name: 'comments.attachments.attach' });
    act(() => attach.focus());
    paste(attach);
    expect(attachments.attachFiles).toHaveBeenCalledExactlyOnceWith([image]);
    expect(composer()).toHaveFocus();
  });

  test('with the focus outside the chat the paste is left alone', () => {
    render(
      <>
        <main tabIndex={-1}>
          <p>page text</p>
        </main>
        <textarea aria-label="comment" />
        <div role="dialog" aria-label="Whiteboard">
          <button type="button">canvas</button>
        </div>
        <div role="dialog" aria-label="Chat" data-chat="">
          {thread()}
        </div>
      </>
    );

    for (const element of [
      screen.getByRole('main'),
      screen.getByRole('textbox', { name: 'comment' }),
      screen.getByRole('button', { name: 'canvas' }),
    ]) {
      act(() => element.focus());
      expect(paste(element)).toBe(true);
      expect(paste(document.body)).toBe(true);
    }
    act(() => focused().blur());
    expect(paste(screen.getByText('page text'))).toBe(true);
    expect(attachments.attachFiles).not.toHaveBeenCalled();
  });

  test('in a call only a paste with the focus in the chat is staged, not one on the call beside it', () => {
    render(
      <div role="dialog" aria-label="Call">
        <button type="button">Mute</button>
        <CallChatPanel open={true} label="Chat" backToCallLabel="Back to call" onBackToCall={vi.fn()}>
          {thread()}
        </CallChatPanel>
      </div>
    );
    paste(focused());
    expect(attachments.attachFiles).toHaveBeenCalledTimes(1);

    const mute = screen.getByRole('button', { name: 'Mute' });
    act(() => mute.focus());
    expect(paste(mute)).toBe(true);
    expect(attachments.attachFiles).toHaveBeenCalledTimes(1);
  });

  test('a paste something else handled is left alone', async () => {
    const handled = (event: Event) => event.preventDefault();
    document.body.addEventListener('paste', handled);
    try {
      render(thread());
      await nextFrame();
      paste(document.body);
      expect(attachments.attachFiles).not.toHaveBeenCalled();
    } finally {
      document.body.removeEventListener('paste', handled);
    }
  });

  test.each([
    ['sending', { isSending: true }, {}],
    ['uploading', {}, { isSending: true }],
    ['waiting for the assistant', { isAwaitingGuidanceResponse: true }, {}],
    ['attachments are off', {}, { enabled: false }],
  ])('nothing is staged while %s', async (_name, props, state) => {
    Object.assign(attachments, state);
    render(thread(props));
    await nextFrame();
    expect(paste(document.body)).toBe(true);
    expect(attachments.attachFiles).not.toHaveBeenCalled();
  });

  test('nothing is staged while editing a message', async () => {
    render(thread({ canReply: true }));
    await nextFrame();
    fireEvent.click(screen.getByRole('button', { name: 'thread.messageOptions' }));
    fireEvent.click(screen.getByRole('menuitem', { name: 'edit.action' }));
    expect(paste(document.body)).toBe(true);
    expect(attachments.attachFiles).not.toHaveBeenCalled();
    fireEvent.click(screen.getByRole('button', { name: 'edit.cancel' }));
    expect(paste(document.body)).toBe(false);
    expect(attachments.attachFiles).toHaveBeenCalledTimes(1);
  });

  test('text pastes keep doing nothing, and a closed thread no longer listens', async () => {
    const { unmount } = render(thread());
    await nextFrame();
    expect(paste(document.body, ['text/plain'], [])).toBe(true);
    expect(paste(document.body, ['text/plain', 'text/rtf', 'Files'])).toBe(true);
    unmount();
    expect(paste(document.body)).toBe(true);
    expect(attachments.attachFiles).not.toHaveBeenCalled();
  });
});
