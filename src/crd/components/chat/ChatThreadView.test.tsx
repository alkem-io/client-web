import { act, fireEvent, render, screen, waitFor, within } from '@testing-library/react';
import { useState } from 'react';
import { afterEach, beforeEach, describe, expect, test, vi } from 'vitest';
import { Dialog, DialogContent, DialogTitle } from '@/crd/primitives/dialog';
import type { ChatMessage, ChatThreadHeader } from './types';

vi.mock('react-i18next', () => ({
  useTranslation: () => ({ t: (key: string, opts?: { time?: string }) => (opts?.time ? `${key} ${opts.time}` : key) }),
}));
vi.mock('@/crd/primitives/avatar');

const { ChatPanel } = await import('./ChatPanel');
const { ChatThreadView } = await import('./ChatThreadView');

const NOW = new Date(2026, 9, 14, 15, 0);
const at = (day: number, hours: number, minutes: number) => new Date(2026, 9, day, hours, minutes).getTime();

const alice = { id: 'alice', name: 'Alice Smith' };
const bob = { id: 'bob', name: 'Bob Jones' };

let seq = 0;
const msg = (timestampMs: number, overrides: Partial<ChatMessage> = {}): ChatMessage => {
  seq += 1;
  return {
    id: `m${seq}`,
    author: alice,
    content: `message ${seq}`,
    timestampMs,
    reactions: [],
    isOwn: false,
    ...overrides,
  };
};

const group: ChatThreadHeader = { id: 'c1', displayName: 'Group', isGroup: true, isGuidance: false };
const direct: ChatThreadHeader = { id: 'c2', displayName: 'Alice', isGroup: false, isGuidance: false };

const renderThread = (messages: ChatMessage[], conversation: ChatThreadHeader = direct) =>
  render(
    <ChatThreadView
      conversation={conversation}
      messages={messages}
      messagesLoading={false}
      locale="en-GB"
      canReact={true}
      onAddReaction={vi.fn()}
    />
  );

const optionsButtonIn = (row: HTMLElement) => within(row).queryByRole('button', { name: 'thread.messageOptions' });

const openOptions = (row: HTMLElement) => {
  fireEvent.click(within(row).getByRole('button', { name: 'thread.messageOptions' }));
  return screen.getByRole('menu');
};

/** The names of the actions in the message's menu, which is closed again; none without a menu. */
const optionsOf = (row: HTMLElement) => {
  if (!optionsButtonIn(row)) return [];
  const menu = openOptions(row);
  const names = within(menu)
    .getAllByRole('menuitem')
    .map(item => item.textContent);
  fireEvent.keyDown(menu, { key: 'Escape' });
  return names;
};

const chooseOption = (row: HTMLElement, name: string) =>
  fireEvent.click(within(openOptions(row)).getByRole('menuitem', { name }));

/** Past the focus handling of a menu or dialog, which runs a tick after it closes. */
const afterClose = () => act(() => new Promise(resolve => setTimeout(resolve, 20)));

// Visible text of an element, leaving out screen-reader-only and aria-hidden parts.
const rowFor = (content: string) => screen.getByText(content).closest('[data-chat-message]') as HTMLElement;

// Hovering the row's empty space opens nothing; hovering the box opens the time.
// The tooltip's open delay runs on fake timers, so no real time is spent waiting.
const expectTooltipOnlyOver = (box: HTMLElement, row: HTMLElement, exactTime: string) => {
  vi.useFakeTimers({ toFake: ['Date', 'setTimeout', 'clearTimeout'], now: NOW });
  fireEvent.pointerMove(row, { pointerType: 'mouse' });
  act(() => {
    vi.advanceTimersByTime(500);
  });
  expect(screen.queryByRole('tooltip')).not.toBeInTheDocument();

  fireEvent.pointerMove(box, { pointerType: 'mouse' });
  act(() => {
    vi.advanceTimersByTime(500);
  });
  expect(screen.getByRole('tooltip')).toHaveTextContent(exactTime);
};

// jsdom has no PointerEvent, so `pointerType` would never reach the handler.
class TestPointerEvent extends MouseEvent {
  pointerType: string;
  constructor(type: string, init: PointerEventInit = {}) {
    super(type, init);
    this.pointerType = init.pointerType ?? '';
  }
}

const tap = (element: HTMLElement) => {
  fireEvent.pointerUp(element, { pointerType: 'touch' });
  fireEvent.click(element);
};

beforeEach(() => {
  vi.stubGlobal('PointerEvent', TestPointerEvent);
  seq = 0;
  vi.useFakeTimers({ toFake: ['Date'] });
  vi.setSystemTime(NOW);
  Element.prototype.scrollIntoView = vi.fn();
});

afterEach(() => {
  vi.useRealTimers();
  vi.unstubAllGlobals();
});

describe('ChatThreadView — composer', () => {
  test('the message box is worded as a message, not as a post comment', () => {
    render(<ChatThreadView conversation={direct} messages={[]} messagesLoading={false} onSendMessage={vi.fn()} />);

    const box = screen.getByRole('textbox');
    expect(box).toHaveAttribute('placeholder', 'thread.messagePlaceholder');
    expect(box).toHaveAccessibleName('thread.messagePlaceholder');
  });

  test('shows the recording bar in place of the composer while recording', () => {
    const onStartVoiceMessage = vi.fn();
    const onCancelReply = vi.fn();
    const voiceRecording = { startedAt: NOW.getTime(), onCancel: vi.fn(), onSend: vi.fn() };
    const target = msg(at(14, 9, 0), { isOwn: true });
    const props = {
      messages: [target],
      messagesLoading: false,
      onSendMessage: vi.fn(),
      attachmentsEnabled: true,
      onStartVoiceMessage,
      onCancelReply,
    };
    const { rerender } = render(<ChatThreadView {...props} />);
    fireEvent.click(screen.getByRole('button', { name: 'comments.attachments.recordVoice' }));
    expect(onStartVoiceMessage).toHaveBeenCalledTimes(1);

    rerender(<ChatThreadView {...props} editTarget={target} />);
    expect(screen.queryByRole('button', { name: 'comments.attachments.recordVoice' })).not.toBeInTheDocument();

    const pressEscapeOnBar = () => {
      const escapeKey = new KeyboardEvent('keydown', { key: 'Escape', bubbles: true, cancelable: true });
      act(() => {
        screen.getByRole('button', { name: 'voice.send' }).dispatchEvent(escapeKey);
      });
      expect(escapeKey.defaultPrevented).toBe(true);
    };
    rerender(<ChatThreadView {...props} voiceRecording={voiceRecording} />);
    expect(screen.getByRole('button', { name: 'voice.cancel' })).toBeInTheDocument();
    expect(screen.queryByRole('textbox')).not.toBeInTheDocument();
    pressEscapeOnBar();
    expect(voiceRecording.onCancel).toHaveBeenCalledTimes(1);

    rerender(<ChatThreadView {...props} voiceRecording={voiceRecording} replyTarget={target} />);
    pressEscapeOnBar();
    expect(voiceRecording.onCancel).toHaveBeenCalledTimes(2);
    expect(onCancelReply).not.toHaveBeenCalled();

    rerender(<ChatThreadView {...props} />);
    expect(screen.queryByRole('button', { name: 'voice.send' })).not.toBeInTheDocument();
    expect(screen.getByRole('textbox')).toHaveFocus();
  });

  test('Escape cancels a recording from anywhere but a text field elsewhere on the page', () => {
    const voiceRecording = { startedAt: NOW.getTime(), onCancel: vi.fn(), onSend: vi.fn() };
    render(
      <>
        <input aria-label="elsewhere" />
        <button type="button">Chat options</button>
        <input type="range" aria-label="seek" />
        <ChatThreadView
          messages={[msg(at(14, 9, 0))]}
          messagesLoading={false}
          onSendMessage={vi.fn()}
          voiceRecording={voiceRecording}
        />
      </>
    );
    // `fireEvent` answers false when the key was claimed. After a click on plain text the body has the focus.
    expect(fireEvent.keyDown(document.body, { key: 'Escape' })).toBe(false);
    expect(voiceRecording.onCancel).toHaveBeenCalledTimes(1);
    // The panel's header holds the focus after one of its menus closes.
    expect(fireEvent.keyDown(screen.getByRole('button', { name: 'Chat options' }), { key: 'Escape' })).toBe(false);
    expect(voiceRecording.onCancel).toHaveBeenCalledTimes(2);
    expect(fireEvent.keyDown(screen.getByLabelText('elsewhere'), { key: 'Escape' })).toBe(true);
    expect(voiceRecording.onCancel).toHaveBeenCalledTimes(2);
    // Seeking in another voice message leaves the focus on its slider, which is no text field.
    expect(fireEvent.keyDown(screen.getByLabelText('seek'), { key: 'Escape' })).toBe(false);
    expect(voiceRecording.onCancel).toHaveBeenCalledTimes(3);
  });

  test('an overlay opened over the chat takes Escape before a recording does', () => {
    const onCancel = vi.fn();
    render(
      <>
        <ChatThreadView
          messages={[]}
          messagesLoading={false}
          onSendMessage={vi.fn()}
          voiceRecording={{ startedAt: NOW.getTime(), onCancel, onSend: vi.fn() }}
        />
        <div role="dialog" aria-modal="true" aria-label="Search" />
      </>
    );
    // Left unclaimed, so the overlay's own listener, added after the recording's, still gets it.
    expect(fireEvent.keyDown(document.body, { key: 'Escape' })).toBe(true);
    expect(onCancel).not.toHaveBeenCalled();
  });

  test('a recording that ends while the user works elsewhere leaves their focus alone', () => {
    const view = (voiceRecording?: { startedAt: number; onCancel: () => void; onSend: () => void }) => (
      <>
        <input aria-label="elsewhere" />
        <ChatThreadView messages={[]} messagesLoading={false} onSendMessage={vi.fn()} voiceRecording={voiceRecording} />
      </>
    );
    const { rerender } = render(view({ startedAt: NOW.getTime(), onCancel: vi.fn(), onSend: vi.fn() }));
    screen.getByLabelText('elsewhere').focus();
    rerender(view());
    expect(screen.getByLabelText('elsewhere')).toHaveFocus();
  });
});

describe('ChatThreadView — date separators and times', () => {
  test('each day opens with a separator carrying the time its conversation started', () => {
    renderThread([msg(at(13, 16, 5)), msg(at(13, 16, 7)), msg(at(14, 9, 12)), msg(at(14, 9, 14))]);
    const separators = screen.getAllByTestId('chat-day-separator').map(el => el.textContent);
    expect(separators).toEqual(['Yesterday 16:05', 'Today 09:12']);
  });

  test('older days carry the date, and the year only outside the current year', () => {
    renderThread([msg(new Date(2025, 9, 6, 10, 0).getTime()), msg(at(5, 10, 0))]);
    const separators = screen.getAllByTestId('chat-day-separator').map(el => el.textContent);
    expect(separators).toEqual(['Monday, 6 October 2025 10:00', 'Monday 5 October 10:00']);
  });

  test('after an hour without messages a small time marks where the conversation continues', () => {
    renderThread([msg(at(14, 9, 0)), msg(at(14, 9, 30)), msg(at(14, 10, 45))]);
    expect(screen.getAllByTestId('chat-pause-time').map(el => el.textContent)).toEqual(['10:45']);
  });

  test('no time is shown under individual messages', () => {
    renderThread([msg(at(14, 9, 0)), msg(at(14, 9, 1), { isOwn: true, author: undefined })]);
    // The only visible times are the day separator; everything else is screen-reader text.
    const visibleTimes = screen
      .queryAllByText(/\d\d:\d\d/)
      .filter(el => !el.classList.contains('sr-only') && el.getAttribute('aria-hidden') !== 'true');
    expect(visibleTimes.map(el => el.textContent)).toEqual(['Today 09:00']);
  });

  test('every message keeps its exact time for screen readers', () => {
    renderThread([msg(at(14, 9, 12)), msg(at(14, 9, 13))]);
    expect(within(rowFor('message 1')).getByText('Today, 09:12')).toHaveClass('sr-only');
    expect(within(rowFor('message 2')).getByText('Today, 09:13')).toHaveClass('sr-only');
  });

  test('a message without a time (Guidance intro) gets no separator and no time', () => {
    renderThread([msg(0, { content: 'intro' }), msg(at(14, 9, 0))]);
    expect(within(rowFor('intro')).queryByText(/\d\d:\d\d/)).not.toBeInTheDocument();
    expect(screen.getAllByTestId('chat-day-separator').map(el => el.textContent)).toEqual(['Today 09:00']);
  });
});

describe('ChatThreadView — exact time on demand', () => {
  test('keyboard focus on a message shows its exact time in a tooltip', async () => {
    renderThread([msg(at(14, 9, 12))]);
    const bubble = screen.getByText('message 1').closest('[tabindex]') as HTMLElement;
    expect(bubble).toHaveAttribute('tabIndex', '0');
    expect(bubble).not.toBe(rowFor('message 1'));
    await act(async () => {
      bubble.focus();
    });
    expect(await screen.findByRole('tooltip')).toHaveTextContent('Today, 09:12');
  });

  test('hovering the bubble opens its exact time; hovering beside it does not', async () => {
    renderThread([msg(at(14, 9, 12), { author: alice }), msg(at(14, 9, 13), { author: bob })], group);
    const row = rowFor('message 2');
    const bubble = screen.getByText('message 2').closest('.rounded-2xl') as HTMLElement;
    expect(row).not.toBe(bubble);

    expectTooltipOnlyOver(bubble, row, 'Today, 09:13');
  });

  test('a message with only attachments opens its time over the attachments, not beside them', () => {
    const photo = { displayName: 'photo.png', mimeType: 'image/png', url: 'https://example.test/photo.png' };
    renderThread([msg(at(14, 9, 12), { content: '', attachments: [photo] })]);
    const row = screen.getByRole('list').closest('[data-chat-message]') as HTMLElement;
    const box = screen.getByRole('list').closest('[tabindex="0"]') as HTMLElement;
    expect(box).not.toBe(row);
    expect(row.contains(box)).toBe(true);
    expectTooltipOnlyOver(box, row, 'Today, 09:12');
  });

  test('tapping a message opens its time underneath and shows the reaction trigger; tapping again closes', () => {
    renderThread([msg(at(14, 9, 12))]);
    const row = rowFor('message 1');
    const trigger = () => within(row).getByRole('button', { name: 'thread.addReaction' });
    const revealedTime = () => row.querySelector('[data-testid="chat-revealed-time"]');

    expect(revealedTime()).toBeNull();
    expect(trigger()).toHaveClass('[@media(hover:none)]:hidden');

    tap(row);
    expect(revealedTime()).toHaveTextContent('Today, 09:12');
    expect(trigger()).not.toHaveClass('[@media(hover:none)]:hidden');

    tap(row);
    expect(revealedTime()).toBeNull();

    // A real tap lands on the bubble (the tooltip trigger), not the row around it.
    const bubble = screen.getByText('message 1').closest('[tabindex="0"]') as HTMLElement;
    expect(bubble).not.toBe(row);
    tap(bubble);
    expect(revealedTime()).toHaveTextContent('Today, 09:12');
    tap(bubble);
    expect(revealedTime()).toBeNull();
  });

  test('a tap shows the actions only with its click, which would otherwise press the one under the finger', () => {
    renderThread([msg(at(14, 9, 12))]);
    const row = rowFor('message 1');
    const trigger = within(row).getByRole('button', { name: 'thread.addReaction' });
    fireEvent.pointerUp(row, { pointerType: 'touch' });
    expect(trigger).toHaveClass('[@media(hover:none)]:hidden');
    fireEvent.click(row);
    expect(trigger).not.toHaveClass('[@media(hover:none)]:hidden');
  });

  test('a mouse click does not toggle the time (hover covers it)', () => {
    renderThread([msg(at(14, 9, 12))]);
    const row = rowFor('message 1');
    fireEvent.pointerUp(row, { pointerType: 'mouse' });
    fireEvent.click(row);
    expect(row.querySelector('[data-testid="chat-revealed-time"]')).toBeNull();
  });

  test('a tap inside the emoji picker, which is portalled out of the message, keeps the message revealed', () => {
    renderThread([msg(at(14, 9, 12))]);
    const row = rowFor('message 1');
    tap(row);
    fireEvent.click(within(row).getByRole('button', { name: 'thread.addReaction' }));
    const picker = screen.getByRole('dialog');
    expect(row).not.toContainElement(picker);

    tap(picker);
    expect(row.querySelector('[data-testid="chat-revealed-time"]')).toHaveTextContent('Today, 09:12');
  });

  test("a tap on an own message's menu button or in its menu does not toggle the time", () => {
    render(
      <ChatThreadView
        conversation={direct}
        messages={[msg(at(14, 9, 12), { isOwn: true })]}
        messagesLoading={false}
        onReply={vi.fn()}
      />
    );
    const row = rowFor('message 1');
    tap(optionsButtonIn(row) as HTMLElement);
    tap(within(openOptions(row)).getByRole('menuitem'));
    expect(row.querySelector('[data-testid="chat-revealed-time"]')).toBeNull();
  });

  test("a tap on the message's own buttons does not toggle the time", () => {
    renderThread([msg(at(14, 9, 12), { reactions: [{ emoji: '👍', count: 1, hasReacted: false }] })]);
    const row = rowFor('message 1');
    tap(within(row).getByRole('button', { name: /^👍/ }));
    expect(row.querySelector('[data-testid="chat-revealed-time"]')).toBeNull();
  });

  // The native player's controls live in its shadow root, so their taps target the <audio>.
  test('a tap on a voice player does not toggle the time', () => {
    const voice = {
      id: 'att-voice',
      url: 'https://alkem.io/storage/document/voice-1',
      displayName: 'Voice message',
      mimeType: 'audio/ogg',
      voice: { durationMs: 7300, waveform: [] },
    };
    const { container } = renderThread([msg(at(14, 9, 12), { content: 'Voice message', attachments: [voice] })]);
    const row = container.querySelector('[data-chat-message]') as HTMLElement;
    fireEvent.pointerUp(within(row).getByRole('slider'), { pointerType: 'touch' });
    fireEvent.pointerUp(within(row).getByRole('button', { name: 'messageAttachments.playVoice' }), {
      pointerType: 'touch',
    });
    expect(row.querySelector('[data-testid="chat-revealed-time"]')).toBeNull();
  });
});

describe('ChatThreadView — voice messages', () => {
  afterEach(() => {
    vi.restoreAllMocks();
  });

  test('starting one voice message pauses the other, and no other sound on the page', () => {
    vi.spyOn(HTMLMediaElement.prototype, 'play').mockImplementation(function (this: HTMLMediaElement) {
      fireEvent.play(this);
      return Promise.resolve();
    });
    const pause = vi.spyOn(HTMLMediaElement.prototype, 'pause').mockImplementation(function (this: HTMLMediaElement) {
      fireEvent.pause(this);
    });
    const call = document.body.appendChild(document.createElement('audio'));
    const voiceMessage = (id: string) =>
      msg(at(14, 9, 12), {
        attachments: [
          {
            id,
            url: `https://alkem.io/storage/document/${id}`,
            displayName: 'Voice message.ogg',
            mimeType: 'audio/ogg',
            voice: { durationMs: 7300, waveform: [] },
          },
        ],
      });
    renderThread([voiceMessage('voice-1'), voiceMessage('voice-2')]);
    const playButtons = () => screen.queryAllByRole('button', { name: 'messageAttachments.playVoice' });

    fireEvent.click(playButtons()[0]);
    expect(pause).not.toHaveBeenCalled();
    fireEvent.click(playButtons()[0]);
    expect(screen.getAllByRole('button', { name: 'messageAttachments.pauseVoice' })).toHaveLength(1);
    expect(playButtons()).toHaveLength(1);
    expect(pause.mock.contexts).not.toContain(call);
    call.remove();
  });
});

describe('ChatThreadView — grouping', () => {
  test('in a group chat the name shows once per group, again after a gap over 5 minutes', () => {
    renderThread(
      [msg(at(14, 9, 0)), msg(at(14, 9, 3)), msg(at(14, 9, 10)), msg(at(14, 9, 11), { author: bob })],
      group
    );
    const visibleNames = screen
      .queryAllByText(/Alice Smith|Bob Jones/)
      .filter(el => !el.classList.contains('sr-only'))
      .map(el => el.textContent);
    expect(visibleNames).toEqual(['Alice Smith', 'Alice Smith', 'Bob Jones']);
  });

  test('1:1 chats show no names', () => {
    renderThread([msg(at(14, 9, 0)), msg(at(14, 9, 30))], direct);
    expect(screen.queryByText('Alice Smith')).not.toBeInTheDocument();
  });

  test('bubbles of one group get the group position corners', () => {
    renderThread([msg(at(14, 9, 0)), msg(at(14, 9, 1)), msg(at(14, 9, 2))]);
    const bubble = (content: string) => rowFor(content).querySelector('.rounded-2xl');
    expect(bubble('message 2')).toHaveClass('rounded-tl-sm', 'rounded-bl-sm');
    expect(bubble('message 3')).toHaveClass('rounded-tl-sm');
    expect(bubble('message 3')).not.toHaveClass('rounded-bl-sm');
  });
});

describe('ChatThreadView — links in messages', () => {
  test('applies the host-chosen new-tab mode to every bubble', () => {
    const { container } = render(
      <ChatThreadView
        conversation={direct}
        messages={[msg(at(14, 10, 0), { content: `[a](${window.location.origin}/space/a)` })]}
        messagesLoading={false}
        newTabLinks="external"
      />
    );
    expect(container.querySelector('[data-chat-message] a')).not.toHaveAttribute('target');
  });
});

describe('ChatThreadView — loading bar', () => {
  const renderLoading = (messages: ChatMessage[], messagesLoading: boolean) =>
    render(<ChatThreadView conversation={direct} messages={messages} messagesLoading={messagesLoading} />);

  test.each([
    ['an empty thread', () => []],
    ['a thread with messages', () => [msg(at(14, 10, 0))]],
  ])('shows in the same place for %s: above the scroller, so it cannot move the messages', (_name, messages) => {
    const { container } = renderLoading(messages(), true);
    const bar = screen.getByRole('status', { name: 'thread.loading' });
    const scroller = container.querySelector('.overflow-y-auto');
    expect(scroller?.contains(bar)).toBe(false);
    expect(bar.nextElementSibling).toBe(scroller);
  });

  test('is absent when nothing is loading', () => {
    renderLoading([msg(at(14, 10, 0))], false);
    expect(screen.queryByRole('status', { name: 'thread.loading' })).not.toBeInTheDocument();
  });
});

describe('ChatThreadView — calls', () => {
  const call = (kind: NonNullable<ChatMessage['call']>['kind'], minutes?: number) =>
    msg(at(14, 14, 2), { author: undefined, content: '', call: { kind, minutes } });
  const renderCalls = (messages: ChatMessage[], onCallBack?: () => void) =>
    render(
      <ChatThreadView
        conversation={direct}
        messages={messages}
        messagesLoading={false}
        locale="en-GB"
        onCallBack={onCallBack}
      />
    );

  test('a missed call is a row with its time and a Call back action', () => {
    const onCallBack = vi.fn();
    renderCalls([call('missed')], onCallBack);
    const row = screen.getByTestId('chat-call-row');
    expect(row).toHaveTextContent('call.row.missed · 14:02');
    fireEvent.click(within(row).getByRole('button', { name: 'call.row.callBack' }));
    expect(onCallBack).toHaveBeenCalledOnce();
  });

  test('a missed call offers no Call back when no call can be started', () => {
    renderCalls([call('missed')]);
    expect(within(screen.getByTestId('chat-call-row')).queryByRole('button')).not.toBeInTheDocument();
  });

  test('the other calls read as no answer, declined, or a call with its length when known', () => {
    renderCalls([call('noAnswer'), call('declined'), call('call', 12), call('call')], vi.fn());
    expect(screen.getAllByTestId('chat-call-row').map(row => row.textContent)).toEqual([
      'call.row.noAnswer · 14:02',
      'call.row.declined · 14:02',
      'call.row.call · call.row.minutes · 14:02',
      'call.row.call · 14:02',
    ]);
    expect(screen.queryByRole('button', { name: 'call.row.callBack' })).not.toBeInTheDocument();
  });

  test('a call sits between the messages at its time, not in a bubble', () => {
    renderCalls([msg(at(14, 14, 0), { content: 'before' }), call('missed'), msg(at(14, 14, 5), { content: 'after' })]);
    const rows = document.querySelectorAll('[data-chat-message]');
    expect(rows[0]).toHaveTextContent('before');
    expect(rows[1]).toBe(screen.getByTestId('chat-call-row'));
    expect(rows[2]).toHaveTextContent('after');
  });
});

describe('ChatThreadView — replies', () => {
  const renderReplyThread = (messages: ChatMessage[], props: Partial<Parameters<typeof ChatThreadView>[0]> = {}) => {
    const onSendMessage = vi.fn();
    const onReply = vi.fn();
    const onCancelReply = vi.fn();
    render(
      <ChatThreadView
        conversation={direct}
        messages={messages}
        messagesLoading={false}
        locale="en-GB"
        onReply={onReply}
        onCancelReply={onCancelReply}
        onSendMessage={onSendMessage}
        draft="my answer"
        onDraftChange={vi.fn()}
        {...props}
      />
    );
    const send = () => fireEvent.keyDown(screen.getByRole('textbox'), { key: 'Enter' });
    return { onSendMessage, onReply, onCancelReply, send };
  };

  test('Reply names the message to the consumer and moves to the composer', () => {
    const { onReply } = renderReplyThread([msg(at(14, 9, 0), { content: 'the question' })]);
    fireEvent.click(within(rowFor('the question')).getByRole('button', { name: 'reply.action' }));
    expect(onReply).toHaveBeenCalledExactlyOnceWith('m1');
    expect(screen.getByRole('textbox')).toHaveFocus();
    // Which message is replied to is the consumer's to hold: nothing shows until it says so.
    expect(screen.queryByTestId('chat-reply-banner')).not.toBeInTheDocument();
  });

  test('Reply in the menu of an own message leaves the focus in the composer', async () => {
    const { onReply } = renderReplyThread([msg(at(14, 9, 0), { content: 'mine', isOwn: true })]);
    chooseOption(rowFor('mine'), 'reply.action');
    await afterClose();
    expect(onReply).toHaveBeenCalledTimes(1);
    expect(screen.getByRole('textbox')).toHaveFocus();
  });

  test('the message being replied to shows above the composer, and sending passes the text alone', () => {
    const question = msg(at(14, 9, 0), { content: 'the question' });
    const { onSendMessage, send } = renderReplyThread([question], { replyTarget: question });
    const banner = screen.getByTestId('chat-reply-banner');
    expect(banner).toHaveTextContent('reply.replyingTo');
    expect(banner).toHaveTextContent('the question');

    send();
    expect(onSendMessage).toHaveBeenCalledExactlyOnceWith('my answer');
  });

  test('the cancel control asks the consumer to drop the reply', () => {
    const question = msg(at(14, 9, 0), { content: 'the question' });
    const { onCancelReply } = renderReplyThread([question], { replyTarget: question });
    fireEvent.click(screen.getByRole('button', { name: 'reply.cancel' }));
    expect(onCancelReply).toHaveBeenCalledTimes(1);
    expect(screen.getByRole('textbox')).toHaveFocus();
  });

  test('the banner shows the message as markdown, never as its source', () => {
    const question = msg(at(14, 9, 0), { content: 'the **question**' });
    renderReplyThread([question], { replyTarget: question });
    const banner = screen.getByTestId('chat-reply-banner');
    expect(banner).toHaveTextContent('the question');
    expect(banner).not.toHaveTextContent('**');
  });

  test('Escape in the composer cancels the reply, and is claimed so the panel does not act on it too', () => {
    const question = msg(at(14, 9, 0), { content: 'the question' });
    const { onCancelReply } = renderReplyThread([question], { replyTarget: question });
    const escapeKey = new KeyboardEvent('keydown', { key: 'Escape', bubbles: true, cancelable: true });
    act(() => {
      screen.getByRole('textbox').dispatchEvent(escapeKey);
    });
    expect(onCancelReply).toHaveBeenCalledTimes(1);
    expect(escapeKey.defaultPrevented).toBe(true);
  });

  test('Escape with no reply under way is left for the panel', () => {
    const { onCancelReply } = renderReplyThread([msg(at(14, 9, 0), { content: 'the question' })]);
    const escapeKey = new KeyboardEvent('keydown', { key: 'Escape', bubbles: true, cancelable: true });
    act(() => {
      screen.getByRole('textbox').dispatchEvent(escapeKey);
    });
    expect(onCancelReply).not.toHaveBeenCalled();
    expect(escapeKey.defaultPrevented).toBe(false);
  });

  test('inside a dialog, Escape in the composer cancels the reply and leaves the dialog open', () => {
    const question = msg(at(14, 9, 0), { content: 'the question' });
    const onCancelReply = vi.fn();
    const onOpenChange = vi.fn();
    const thread = (replyTarget?: ChatMessage) => (
      <Dialog open={true} onOpenChange={onOpenChange}>
        <DialogContent aria-describedby={undefined}>
          <DialogTitle>Call</DialogTitle>
          <ChatThreadView
            messages={[question]}
            messagesLoading={false}
            onSendMessage={vi.fn()}
            replyTarget={replyTarget}
            onCancelReply={onCancelReply}
          />
        </DialogContent>
      </Dialog>
    );
    const { rerender } = render(thread(question));
    act(() => screen.getByRole('textbox').focus());
    fireEvent.keyDown(screen.getByRole('textbox'), { key: 'Escape' });
    expect(onCancelReply).toHaveBeenCalledTimes(1);
    expect(onOpenChange).not.toHaveBeenCalled();

    // With no reply under way, Escape is the dialog's again.
    rerender(thread());
    fireEvent.keyDown(screen.getByRole('textbox'), { key: 'Escape' });
    expect(onCancelReply).toHaveBeenCalledTimes(1);
    expect(onOpenChange).toHaveBeenCalledExactlyOnceWith(false);
  });

  test('no Reply unless the consumer takes replies', () => {
    render(
      <ChatThreadView
        messages={[msg(at(14, 9, 0), { content: 'the question' })]}
        messagesLoading={false}
        onSendMessage={vi.fn()}
      />
    );
    expect(screen.queryByRole('button', { name: 'reply.action' })).not.toBeInTheDocument();
  });

  test('a pending message cannot be replied to', () => {
    renderReplyThread([msg(at(14, 9, 0), { content: 'on its way', isPending: true })]);
    expect(screen.queryByRole('button', { name: 'reply.action' })).not.toBeInTheDocument();
  });

  test('clicking a quote highlights its parent for a moment', () => {
    vi.useFakeTimers({ toFake: ['Date', 'setTimeout', 'clearTimeout'], now: NOW });
    renderReplyThread([
      msg(at(14, 9, 0), { content: 'the question in full' }),
      msg(at(14, 9, 1), {
        content: 'the answer',
        replyTo: { id: 'm1', authorName: 'Alice Smith', excerpt: 'the question' },
      }),
    ]);
    fireEvent.click(screen.getByRole('button', { name: /reply\.inReplyTo/ }));
    expect(rowFor('the question in full')).toHaveClass('bg-primary/10');
    act(() => {
      vi.advanceTimersByTime(1500);
    });
    expect(rowFor('the question in full')).not.toHaveClass('bg-primary/10');
  });
});

describe('ChatThreadView reactions', () => {
  test('a reaction goes to the handlers of the latest render, with the message it is on', () => {
    const reacted = msg(at(14, 9, 0), { reactions: [{ emoji: '👍', count: 1, hasReacted: true }] });
    const others = msg(at(14, 9, 1), { reactions: [{ emoji: '🎉', count: 1, hasReacted: false }] });
    const props = { messages: [reacted, others], messagesLoading: false, canReact: true };
    const view = render(<ChatThreadView {...props} onAddReaction={vi.fn()} onRemoveReaction={vi.fn()} />);
    const onAddReaction = vi.fn();
    const onRemoveReaction = vi.fn();
    view.rerender(<ChatThreadView {...props} onAddReaction={onAddReaction} onRemoveReaction={onRemoveReaction} />);

    fireEvent.click(within(rowFor(reacted.content)).getByRole('button', { pressed: true }));
    fireEvent.click(within(rowFor(others.content)).getByRole('button', { pressed: false }));
    expect(onRemoveReaction).toHaveBeenCalledExactlyOnceWith(reacted.id, '👍');
    expect(onAddReaction).toHaveBeenCalledExactlyOnceWith(others.id, '🎉');
  });
});

describe('ChatThreadView — edits', () => {
  const renderEditThread = (messages: ChatMessage[], props: Partial<Parameters<typeof ChatThreadView>[0]> = {}) => {
    const onSendMessage = vi.fn();
    const onEdit = vi.fn();
    const onCancelEdit = vi.fn();
    render(
      <ChatThreadView
        conversation={direct}
        messages={messages}
        messagesLoading={false}
        locale="en-GB"
        onEdit={onEdit}
        onCancelEdit={onCancelEdit}
        onSendMessage={onSendMessage}
        draft="fixed text"
        onDraftChange={vi.fn()}
        {...props}
      />
    );
    return { onSendMessage, onEdit, onCancelEdit };
  };
  const photo = { displayName: 'photo.png', mimeType: 'image/png', url: 'https://example.test/photo.png' };

  test('offers Edit only on own sent text messages', () => {
    renderEditThread([
      msg(at(14, 9, 0), { content: 'mine', isOwn: true }),
      msg(at(14, 9, 1), { content: 'theirs' }),
      msg(at(14, 9, 2), { content: 'mine with a file', isOwn: true, attachments: [photo] }),
      msg(at(14, 9, 3), { content: 'mine on its way', isOwn: true, isPending: true }),
      msg(at(14, 9, 4), { content: '', isOwn: true, call: { kind: 'call' } }),
    ]);
    expect(optionsOf(rowFor('mine'))).toEqual(['edit.action']);
    expect(screen.getAllByRole('button', { name: 'thread.messageOptions' })).toHaveLength(1);
  });

  test('edit mode shows the banner, labels the send control Save and hides attachments', () => {
    const mine = msg(at(14, 9, 0), { content: 'mine', isOwn: true });
    const onAttachFiles = vi.fn();
    const { onCancelEdit } = renderEditThread([mine], {
      editTarget: mine,
      replyTarget: mine,
      draft: ' ',
      attachmentsEnabled: true,
      onAttachFiles,
    });

    const banner = screen.getByTestId('chat-edit-banner');
    expect(banner).toHaveTextContent('edit.editing');
    expect(screen.queryByTestId('chat-reply-banner')).not.toBeInTheDocument();

    const save = screen.getByRole('button', { name: 'edit.save' });
    expect(save).toHaveAttribute('title', 'edit.save');
    expect(save.querySelector('svg.lucide-check')).toBeInTheDocument();
    expect(save.querySelector('svg.lucide-send')).toBeNull();
    expect(save).toBeDisabled();
    expect(screen.queryByRole('button', { name: 'comments.attachments.attach' })).not.toBeInTheDocument();

    const image = new File(['png'], 'image.png', { type: 'image/png' });
    fireEvent.paste(screen.getByRole('textbox'), {
      clipboardData: { files: [image], types: ['Files'], getData: () => '' },
    });
    expect(onAttachFiles).not.toHaveBeenCalled();

    fireEvent.click(within(banner).getByRole('button', { name: 'edit.cancel' }));
    expect(onCancelEdit).toHaveBeenCalledTimes(1);
    expect(document.activeElement).toBe(screen.getByRole('textbox'));
  });

  test('Edit in the menu leaves the focus in the composer', async () => {
    const mine = msg(at(14, 9, 0), { content: 'mine', isOwn: true });
    const { onEdit } = renderEditThread([mine]);
    chooseOption(rowFor('mine'), 'edit.action');
    await afterClose();
    expect(onEdit).toHaveBeenCalledExactlyOnceWith(mine.id);
    expect(screen.getByRole('textbox')).toHaveFocus();
  });

  test('Escape cancels the edit without closing the panel', () => {
    const mine = msg(at(14, 9, 0), { content: 'mine', isOwn: true });
    const { onCancelEdit } = renderEditThread([mine], { editTarget: mine });
    const escapeKey = new KeyboardEvent('keydown', { key: 'Escape', bubbles: true, cancelable: true });
    act(() => {
      screen.getByRole('textbox').dispatchEvent(escapeKey);
    });
    expect(onCancelEdit).toHaveBeenCalledTimes(1);
    expect(escapeKey.defaultPrevented).toBe(true);
  });

  test('the time of an edited message also shows its edit time', async () => {
    renderThread([
      msg(at(14, 9, 12), { content: 'edited one', editedAtMs: at(14, 9, 30) }),
      msg(at(14, 9, 13), { content: 'plain one' }),
    ]);
    const exactTime = 'Today, 09:12 edit.editedAt Today, 09:30';
    const row = rowFor('edited one');
    expect(within(row).getByText(exactTime)).toHaveClass('sr-only');
    expect(row.querySelectorAll('[tabindex="0"]')).toHaveLength(1);

    const bubble = row.querySelector('[tabindex="0"]') as HTMLElement;
    await act(async () => {
      bubble.focus();
    });
    expect(await screen.findByRole('tooltip')).toHaveTextContent(exactTime);

    tap(row);
    expect(row.querySelector('[data-testid="chat-revealed-time"]')).toHaveTextContent(exactTime);

    expect(rowFor('plain one')).not.toHaveTextContent('edit.editedAt');
  });
});

describe('ChatThreadView — deletes', () => {
  const photo = { displayName: 'photo.png', mimeType: 'image/png', url: 'https://example.test/photo.png' };
  const renderDeleteThread = (messages: ChatMessage[]) => {
    const onDelete = vi.fn();
    render(
      <ChatThreadView
        conversation={direct}
        messages={messages}
        messagesLoading={false}
        locale="en-GB"
        canReact={true}
        onAddReaction={vi.fn()}
        onReply={vi.fn()}
        onEdit={vi.fn()}
        onDelete={onDelete}
      />
    );
    return { onDelete };
  };

  test('offers Delete only on own sent messages, attachments included', () => {
    renderDeleteThread([
      msg(at(14, 9, 0), { content: 'mine', isOwn: true }),
      msg(at(14, 9, 1), { content: 'theirs' }),
      msg(at(14, 9, 2), { content: 'mine with a file', isOwn: true, attachments: [photo] }),
      msg(at(14, 9, 3), { content: 'mine on its way', isOwn: true, isPending: true }),
      msg(at(14, 9, 4), { content: '', isOwn: true, call: { kind: 'call' } }),
    ]);
    expect(optionsOf(rowFor('mine'))).toEqual(['reply.action', 'edit.action', 'delete.action']);
    expect(optionsOf(rowFor('mine with a file'))).toEqual(['reply.action', 'delete.action']);
    expect(screen.getAllByRole('button', { name: 'thread.messageOptions' })).toHaveLength(2);
  });

  test('Cancel does not delete and returns the focus to the menu button; Confirm deletes once', async () => {
    const mine = msg(at(14, 9, 0), { content: 'mine', isOwn: true });
    const { onDelete } = renderDeleteThread([mine]);

    chooseOption(rowFor('mine'), 'delete.action');
    await afterClose();
    const cancel = within(screen.getByRole('alertdialog')).getByRole('button', { name: 'delete.cancel' });
    expect(cancel).toHaveFocus();
    fireEvent.click(cancel);
    expect(screen.queryByRole('alertdialog')).not.toBeInTheDocument();
    expect(onDelete).not.toHaveBeenCalled();
    await waitFor(() => expect(optionsButtonIn(rowFor('mine'))).toHaveFocus());

    chooseOption(rowFor('mine'), 'delete.action');
    const dialog = screen.getByRole('alertdialog');
    expect(dialog).toHaveTextContent('delete.confirmTitle');
    expect(dialog).toHaveTextContent('delete.confirmBody');
    fireEvent.click(within(dialog).getByRole('button', { name: 'delete.confirm' }));
    expect(onDelete).toHaveBeenCalledExactlyOnceWith(mine.id);
    expect(screen.queryByRole('alertdialog')).not.toBeInTheDocument();
  });

  test('a deleted message shows a placeholder with no actions', () => {
    renderDeleteThread([msg(at(14, 9, 0), { content: '', isOwn: true, deleted: true })]);
    const row = screen.getByText('delete.deleted').closest('[data-chat-message]') as HTMLElement;
    expect(within(row).queryAllByRole('button')).toHaveLength(0);
  });

  test('a deleted message is its placeholder alone, whatever it still carries', () => {
    renderDeleteThread([
      msg(at(14, 9, 0), {
        content: 'secret',
        isOwn: true,
        deleted: true,
        attachments: [photo],
        reactions: [{ emoji: '👍', count: 1, hasReacted: true }],
        replyTo: { id: 'parent', excerpt: 'quoted' },
      }),
    ]);
    const row = screen.getByText('delete.deleted').closest('[data-chat-message]') as HTMLElement;
    expect(within(row).queryAllByRole('button')).toHaveLength(0);
    for (const gone of ['secret', 'quoted', '👍', 'photo.png']) expect(row).not.toHaveTextContent(gone);
    expect(within(row).queryByRole('img')).not.toBeInTheDocument();
  });

  test('confirming moves focus to the placeholder; a message deleted elsewhere takes no focus', async () => {
    const mine = msg(at(14, 9, 0), { content: 'mine', isOwn: true });
    const other = msg(at(14, 9, 1), { content: 'other', isOwn: true });
    const Host = ({ gone }: { gone: string[] }) => {
      const [deleted, setDeleted] = useState<string[]>([]);
      const messages = [mine, other].map(message =>
        [...gone, ...deleted].includes(message.id) ? { ...message, content: '', deleted: true } : message
      );
      return (
        <ChatThreadView
          conversation={direct}
          messages={messages}
          messagesLoading={false}
          locale="en-GB"
          onDelete={id => setDeleted([id])}
        />
      );
    };
    const { rerender } = render(<Host gone={[]} />);
    rerender(<Host gone={[other.id]} />);
    expect(screen.getByText('delete.deleted')).not.toHaveFocus();

    chooseOption(rowFor('mine'), 'delete.action');
    fireEvent.click(within(screen.getByRole('alertdialog')).getByRole('button', { name: 'delete.confirm' }));
    await afterClose();
    expect(screen.getAllByText('delete.deleted')[0]).toHaveFocus();
  });

  test('a reply to a deleted message says so in its quote', () => {
    renderDeleteThread([msg(at(14, 9, 0), { content: 'my reply', replyTo: { id: 'gone', isDeleted: true } })]);
    const row = rowFor('my reply');
    expect(within(row).getByText('delete.deleted')).toBeInTheDocument();
    expect(within(row).queryByRole('button', { name: /reply.inReplyTo/ })).not.toBeInTheDocument();
  });
});

describe('ChatThreadView — a message being sent', () => {
  test('keeps its row when the server gives it its id', () => {
    const sending = msg(1_700_000_000_000, {
      id: '~room:txn',
      rowKey: 'txn',
      content: 'on its way',
      isOwn: true,
      isPending: true,
    });
    const view = renderThread([sending]);
    const row = screen.getByText('on its way').closest('[data-message-id]');
    expect(row).toHaveAttribute('data-message-id', '~room:txn');

    view.rerender(
      <ChatThreadView
        conversation={direct}
        messages={[{ ...sending, id: '$server', isPending: false }]}
        messagesLoading={false}
        locale="en-GB"
        canReact={true}
        onAddReaction={vi.fn()}
      />
    );

    const sent = screen.getByText('on its way').closest('[data-message-id]');
    expect(sent).toHaveAttribute('data-message-id', '$server');
    // The same element: the row was updated in place, not removed and put back.
    expect(sent).toBe(row);
  });
});

describe('ChatThreadView — seen', () => {
  test('the thread shows one seen label, which moves down when a newer message is read', () => {
    const messages = [
      msg(at(14, 9, 0), { content: 'first', isOwn: true }),
      msg(at(14, 9, 1), { content: 'theirs' }),
      msg(at(14, 9, 2), { content: 'second', isOwn: true }),
    ];
    const threadSeenAt = (content: string) => (
      <ChatThreadView
        conversation={direct}
        messages={messages.map(message => (message.content === content ? { ...message, seen: {} } : message))}
        messagesLoading={false}
      />
    );
    const { rerender } = render(threadSeenAt('first'));
    expect(rowFor('first')).toContainElement(screen.getByText('seen.label'));

    rerender(threadSeenAt('second'));
    expect(rowFor('second')).toContainElement(screen.getByText('seen.label'));
  });
});

describe('ChatThreadView — focus on opening', () => {
  const thread = () => (
    <ChatThreadView
      conversation={direct}
      messages={[msg(at(14, 9, 0), { id: 'hello', content: 'hello' })]}
      messagesLoading={false}
      onSendMessage={vi.fn()}
    />
  );
  const nextFrame = () => act(() => new Promise(resolve => requestAnimationFrame(resolve)));

  test('opening a conversation moves the focus into it, but not to the composer', async () => {
    const { container } = render(thread());
    await nextFrame();
    expect(container.firstElementChild).toHaveFocus();
  });

  test('closing a chat that opened straight into a conversation returns the focus to its opener', async () => {
    const page = (open: boolean) => (
      <>
        <button type="button">Message</button>
        <ChatPanel
          open={open}
          title="Ada"
          onClose={vi.fn()}
          closeLabel="Close"
          backLabel="Back"
          muteSoundLabel="Mute"
          unmuteSoundLabel="Unmute"
          expandLabel="Expand"
          collapseLabel="Collapse"
        >
          {thread()}
        </ChatPanel>
      </>
    );
    const { rerender } = render(page(false));
    const opener = screen.getByRole('button', { name: 'Message' });
    act(() => opener.focus());
    rerender(page(true));
    await waitFor(() =>
      expect(screen.getByRole('dialog', { name: 'Ada' })).toContainElement(document.activeElement as HTMLElement)
    );
    rerender(page(false));
    await waitFor(() => expect(opener).toHaveFocus());
  });

  test('a conversation that opens while someone types elsewhere does not take the focus', async () => {
    const page = (open: boolean) => (
      <>
        <textarea aria-label="comment" />
        {open && thread()}
      </>
    );
    const { rerender } = render(page(false));
    const comment = screen.getByRole('textbox', { name: 'comment' });
    act(() => comment.focus());
    rerender(page(true));
    await nextFrame();
    expect(comment).toHaveFocus();
  });
});
