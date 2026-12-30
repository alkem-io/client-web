import { act, fireEvent, render, screen } from '@testing-library/react';
import { afterEach, beforeEach, describe, expect, test, vi } from 'vitest';
import { hasSentinel, revealSentinels } from '@/test/sentinels';
import { ChatThreadView } from './ChatThreadView';
import type { ChatMessage } from './types';

vi.mock('react-i18next', () => ({
  useTranslation: () => ({ t: (key: string) => key }),
}));
vi.mock('@/crd/primitives/avatar');

const message = (id: string, isOwn = false): ChatMessage => ({
  id,
  author: { id: 'alice', name: 'Alice' },
  content: id,
  timestampMs: 1,
  reactions: [],
  isOwn,
});

const THREAD_HEIGHT = 1000;
const VIEWPORT_HEIGHT = 400;
const BOTTOM = THREAD_HEIGHT;

describe('ChatThreadView scrolling', () => {
  let resized: () => void = () => {};

  beforeEach(() => {
    vi.stubGlobal(
      'ResizeObserver',
      class {
        constructor(callback: () => void) {
          resized = callback;
        }
        observe() {}
        disconnect() {}
      }
    );
    // jsdom lays nothing out: give every element the thread's height, and a real scrollTop.
    vi.spyOn(HTMLElement.prototype, 'scrollHeight', 'get').mockReturnValue(THREAD_HEIGHT);
    vi.spyOn(HTMLElement.prototype, 'clientHeight', 'get').mockReturnValue(VIEWPORT_HEIGHT);
  });

  afterEach(() => {
    vi.unstubAllGlobals();
    vi.restoreAllMocks();
  });

  const renderThread = (messages: ChatMessage[], props: Partial<Parameters<typeof ChatThreadView>[0]> = {}) => {
    const view = render(<ChatThreadView messages={messages} messagesLoading={false} {...props} />);
    const scroller = view.container.querySelector('.overflow-y-auto') as HTMLElement;
    /** Puts the reader `fromBottom` pixels above the end of the thread. */
    const scrollTo = (fromBottom: number) => {
      scroller.scrollTop = THREAD_HEIGHT - VIEWPORT_HEIGHT - fromBottom;
      fireEvent.scroll(scroller);
    };
    const receive = (next: ChatMessage[]) =>
      view.rerender(<ChatThreadView messages={next} messagesLoading={false} {...props} />);
    return { scroller, scrollTo, receive };
  };

  test('contains overscroll on the message scroller, so scrolling past either end does not scroll the page behind', () => {
    const { scroller } = renderThread([]);
    expect(scroller.className).toContain('overflow-y-auto');
    expect(scroller.className).toContain('overscroll-contain');
  });

  test('opens at the latest message', () => {
    const { scroller } = renderThread([message('a'), message('b')]);
    expect(scroller.scrollTop).toBe(BOTTOM);
  });

  test('follows a new message while the reader is at the bottom', () => {
    const { scroller, scrollTo, receive } = renderThread([message('a')]);
    scrollTo(0);
    receive([message('a'), message('b')]);
    expect(scroller.scrollTop).toBe(BOTTOM);
  });

  test('keeps the reader in place when a message arrives while they read older ones', () => {
    const { scroller, scrollTo, receive } = renderThread([message('a')]);
    scrollTo(300);
    receive([message('a'), message('b')]);
    expect(scroller.scrollTop).toBe(300);
  });

  test('keeps the reader in place when their sent message is confirmed under a new id', () => {
    const { scroller, scrollTo, receive } = renderThread([message('a'), message('local', true)]);
    scrollTo(300);
    receive([message('a'), message('confirmed', true)]);
    expect(scroller.scrollTop).toBe(300);
  });

  test('sending takes a reader who had scrolled up to the bottom', () => {
    const onSendMessage = vi.fn();
    const { scroller, scrollTo } = renderThread([message('a')], {
      onSendMessage,
      draft: 'hello',
      onDraftChange: vi.fn(),
    });
    scrollTo(300);
    fireEvent.keyDown(screen.getByRole('textbox'), { key: 'Enter' });
    expect(onSendMessage).toHaveBeenCalledWith('hello');
    expect(scroller.scrollTop).toBe(BOTTOM);
  });

  test('sending a voice message takes a reader who had scrolled up to the bottom', () => {
    const onSend = vi.fn();
    const { scroller, scrollTo } = renderThread([message('a')], {
      onSendMessage: vi.fn(),
      voiceRecording: { startedAt: Date.now(), onCancel: vi.fn(), onSend },
    });
    scrollTo(300);
    fireEvent.click(screen.getByRole('button', { name: 'voice.send' }));
    expect(onSend).toHaveBeenCalledTimes(1);
    expect(scroller.scrollTop).toBe(BOTTOM);
  });

  test('stays at the bottom when media loads and makes the thread taller', () => {
    const { scroller, scrollTo } = renderThread([message('a')]);
    scrollTo(0);
    scroller.scrollTop = 0;
    act(() => resized());
    expect(scroller.scrollTop).toBe(BOTTOM);
  });

  test('a narrower window that moves the thread is not the reader scrolling up; their next scroll is', () => {
    const onFollowingChange = vi.fn();
    const { scroller, scrollTo } = renderThread([message('a')], { onFollowingChange });
    act(() => resized());
    // The messages wrap into more lines: the thread scrolls before the resize is observed.
    vi.spyOn(HTMLElement.prototype, 'scrollHeight', 'get').mockReturnValue(THREAD_HEIGHT + 500);
    scrollTo(0);
    expect(onFollowingChange).not.toHaveBeenCalled();
    act(() => resized());
    expect(scroller.scrollTop).toBe(THREAD_HEIGHT + 500);

    scrollTo(300);
    expect(onFollowingChange).toHaveBeenLastCalledWith(false);
  });

  test.each(['wheel', 'touchMove', 'pointerDown', 'keyDown'] as const)(
    'a reader who scrolls up (%s) while the thread changes height is not pulled back down',
    input => {
      const onFollowingChange = vi.fn();
      const { scroller, scrollTo } = renderThread([message('a')], { onFollowingChange });
      act(() => resized());
      vi.spyOn(HTMLElement.prototype, 'scrollHeight', 'get').mockReturnValue(THREAD_HEIGHT + 500);
      fireEvent[input](scroller);
      scrollTo(300);
      expect(onFollowingChange).toHaveBeenLastCalledWith(false);
      act(() => resized());
      expect(scroller.scrollTop).toBe(300);
    }
  );

  test('a reader who scrolls on down at the latest message while the thread grows still follows it', () => {
    const onFollowingChange = vi.fn();
    const { scroller } = renderThread([message('a')], { onFollowingChange });
    act(() => resized());
    vi.spyOn(HTMLElement.prototype, 'scrollHeight', 'get').mockReturnValue(THREAD_HEIGHT + 500);
    fireEvent.wheel(scroller);
    fireEvent.scroll(scroller);
    act(() => resized());
    expect(onFollowingChange).not.toHaveBeenCalled();
    expect(scroller.scrollTop).toBe(THREAD_HEIGHT + 500);
  });

  test('does not pull a reader who scrolled up back down when media loads', () => {
    const { scroller, scrollTo } = renderThread([message('a')]);
    scrollTo(300);
    act(() => resized());
    expect(scroller.scrollTop).toBe(300);
  });

  test('offers a jump to the latest messages only while the reader has scrolled up, and reports it', () => {
    const onFollowingChange = vi.fn();
    const { scroller, scrollTo } = renderThread([message('a')], { onFollowingChange });
    expect(screen.queryByRole('button', { name: 'thread.jumpToLatest' })).not.toBeInTheDocument();

    scrollTo(300);
    expect(onFollowingChange).toHaveBeenLastCalledWith(false);

    fireEvent.click(screen.getByRole('button', { name: 'thread.jumpToLatest' }));
    expect(scroller.scrollTop).toBe(BOTTOM);
    expect(onFollowingChange).toHaveBeenLastCalledWith(true);
    expect(screen.queryByRole('button', { name: 'thread.jumpToLatest' })).not.toBeInTheDocument();
  });

  describe('older messages', () => {
    const ROW_HEIGHT = 100;
    const LOADING_ROW_HEIGHT = 40;

    const SEPARATOR_HEIGHT = 30;
    // A row is as tall as its message plus what its media grew by; a day separator sits before its row.
    const heightOf = (element: Element) => {
      if (element.tagName === 'OUTPUT') return LOADING_ROW_HEIGHT;
      if (element.getAttribute('data-testid') === 'chat-day-separator') return SEPARATOR_HEIGHT;
      return element.hasAttribute('data-row-id') ? ROW_HEIGHT + Number(element.getAttribute('data-grown') ?? 0) : 0;
    };

    beforeEach(() => {
      // Each row sits below everything before it: rows, day separators, and the loading row while one shows.
      vi.spyOn(HTMLElement.prototype, 'offsetTop', 'get').mockImplementation(function (this: HTMLElement) {
        const parent = this.parentElement;
        if (!this.dataset.rowId || !parent) return 0;
        const siblings = Array.from(parent.children);
        return siblings.slice(0, siblings.indexOf(this)).reduce((top, element) => top + heightOf(element), 0);
      });
      vi.spyOn(HTMLElement.prototype, 'offsetHeight', 'get').mockImplementation(function (this: HTMLElement) {
        return this.dataset.rowId ? heightOf(this) : 0;
      });
    });

    const renderOlder = (messages: ChatMessage[], props: Partial<Parameters<typeof ChatThreadView>[0]>) => {
      const onLoadOlder = vi.fn();
      const view = render(
        <ChatThreadView messages={messages} messagesLoading={false} onLoadOlder={onLoadOlder} {...props} />
      );
      const scroller = view.container.querySelector('.overflow-y-auto') as HTMLElement;
      const update = (next: ChatMessage[], nextProps: Partial<Parameters<typeof ChatThreadView>[0]>) =>
        view.rerender(
          <ChatThreadView messages={next} messagesLoading={false} onLoadOlder={onLoadOlder} {...nextProps} />
        );
      return { view, scroller, onLoadOlder, update };
    };

    test('reaching the top of the thread asks for older messages once', () => {
      const { view, onLoadOlder } = renderOlder([message('c')], { hasOlder: true });
      revealSentinels(view.container);
      revealSentinels(view.container);
      expect(onLoadOlder).toHaveBeenCalledTimes(1);
    });

    test('asks for nothing at the start of the room, while a page loads, or while the first page loads', () => {
      const { view, update } = renderOlder([message('c')], { hasOlder: false });
      expect(hasSentinel(view.container)).toBe(false);
      update([message('c')], { hasOlder: true, isLoadingOlder: true });
      expect(hasSentinel(view.container)).toBe(false);
      view.rerender(<ChatThreadView messages={[message('c')]} messagesLoading={true} hasOlder={true} />);
      expect(hasSentinel(view.container)).toBe(false);
    });

    test('asks again after a page when the top of the thread is still in view', () => {
      const { view, onLoadOlder, update } = renderOlder([message('c')], { hasOlder: true });
      revealSentinels(view.container);
      update([message('c')], { hasOlder: true, isLoadingOlder: true });
      update([message('b'), message('c')], { hasOlder: true, isLoadingOlder: false });
      revealSentinels(view.container);
      expect(onLoadOlder).toHaveBeenCalledTimes(2);
    });

    test('shows a loading row while an older page loads, and none at the start of the room', () => {
      const { update } = renderOlder([message('c')], { hasOlder: true, isLoadingOlder: true });
      expect(screen.getByRole('status', { name: 'thread.loadingOlder' })).toBeInTheDocument();
      update([message('b'), message('c')], { hasOlder: false });
      expect(screen.queryByText('thread.loadingOlder')).not.toBeInTheDocument();
    });

    test('keeps the messages in view in place while an older page loads and when it is prepended', () => {
      const { scroller, update } = renderOlder([message('c'), message('d')], { hasOlder: true });
      scroller.scrollTop = 0;
      fireEvent.scroll(scroller);

      update([message('c'), message('d')], { hasOlder: true, isLoadingOlder: true });
      expect(scroller.scrollTop).toBe(LOADING_ROW_HEIGHT);

      update([message('a'), message('b'), message('c'), message('d')], { hasOlder: true });
      // Message c moved from under the loading row and its own day separator to under two prepended rows, the
      // first with the day separator: its separator is gone, so it moved down by two rows and no more.
      expect(scroller.scrollTop).toBe(2 * ROW_HEIGHT);
    });

    test('keeps the messages in view in place when an older page goes in below a first row without a time', () => {
      const intro: ChatMessage = { ...message('intro'), timestampMs: 0 };
      const { scroller, update } = renderOlder([intro, message('c'), message('d')], { hasOlder: true });
      scroller.scrollTop = 0;
      fireEvent.scroll(scroller);

      update([intro, message('c'), message('d')], { hasOlder: true, isLoadingOlder: true });
      update([intro, message('a'), message('b'), message('c'), message('d')], { hasOlder: true });
      expect(scroller.scrollTop).toBe(2 * ROW_HEIGHT);
    });

    test('moves the reader by the loading row only, when the first row grew before they scrolled up to it', () => {
      const { scroller, update } = renderOlder([message('c'), message('d')], { hasOlder: true });
      // An image in the first message finishes loading after the thread rendered.
      scroller.querySelector('[data-row-id]')?.setAttribute('data-grown', '200');
      scroller.scrollTop = 0;
      fireEvent.scroll(scroller);

      update([message('c'), message('d')], { hasOlder: true, isLoadingOlder: true });
      expect(scroller.scrollTop).toBe(LOADING_ROW_HEIGHT);
    });

    test('keeps the place of a reader who scrolled up when a message above them grows', () => {
      const { scroller } = renderOlder([message('a'), message('b'), message('c'), message('d')], {});
      // The reader looks at the third message; the first two are above the viewport.
      scroller.scrollTop = 2 * ROW_HEIGHT + 10;
      fireEvent.scroll(scroller);
      // A reaction arrives on the first message.
      scroller.querySelector('[data-row-id]')?.setAttribute('data-grown', '30');
      act(() => resized());
      expect(scroller.scrollTop).toBe(2 * ROW_HEIGHT + 10 + 30);
    });

    test('does not move a reader when the message they look at grows below its top', () => {
      const { scroller } = renderOlder([message('a'), message('b'), message('c'), message('d')], {});
      scroller.scrollTop = 2 * ROW_HEIGHT + 10;
      fireEvent.scroll(scroller);
      // An attachment in the third message, the first in view, gets its height.
      scroller.querySelectorAll('[data-row-id]')[2].setAttribute('data-grown', '300');
      act(() => resized());
      expect(scroller.scrollTop).toBe(2 * ROW_HEIGHT + 10);
    });

    test('a new message at the bottom does not move the reader as a prepend would', () => {
      const { scroller, update } = renderOlder([message('c')], { hasOlder: true });
      scroller.scrollTop = 0;
      fireEvent.scroll(scroller);
      update([message('c'), message('d')], { hasOlder: true });
      expect(scroller.scrollTop).toBe(0);
    });

    const quoting = (id: string): ChatMessage => ({
      ...message(id),
      replyTo: { id: 'parent', authorName: 'Alice', excerpt: 'parent' },
    });
    const clickQuote = () => fireEvent.click(screen.getByRole('button', { name: /reply\.inReplyTo/ }));

    test('a quote whose message is not loaded pages back until it is, then shows and highlights it', () => {
      const onFollowingChange = vi.fn();
      const { scroller, onLoadOlder, update } = renderOlder([quoting('reply')], { hasOlder: true, canSeekOlder: true });
      act(() => resized());
      clickQuote();
      expect(onLoadOlder).toHaveBeenCalledTimes(1);

      update([quoting('reply')], { hasOlder: true, canSeekOlder: true, isLoadingOlder: true });
      expect(onLoadOlder).toHaveBeenCalledTimes(1);
      // A page of only reactions and edits: still not there, so one more page.
      update([quoting('reply')], { hasOlder: true, canSeekOlder: true });
      expect(onLoadOlder).toHaveBeenCalledTimes(2);

      vi.spyOn(HTMLElement.prototype, 'scrollHeight', 'get').mockReturnValue(THREAD_HEIGHT + 500);
      update([message('parent'), quoting('reply')], { hasOlder: true, canSeekOlder: true, onFollowingChange });
      expect(onLoadOlder).toHaveBeenCalledTimes(2);
      expect(document.querySelector('[data-message-id="parent"]')).toHaveClass('bg-primary/10');

      // The page made the thread taller; the scroll to the message still ends following the latest one.
      const shownAt = scroller.scrollTop;
      fireEvent.scroll(scroller);
      act(() => resized());
      expect(scroller.scrollTop).toBe(shownAt);
      expect(onFollowingChange).toHaveBeenLastCalledWith(false);
    });

    test('a quote whose message is shown ends the seek still pending for another', () => {
      const shown: ChatMessage = { ...message('reply2'), replyTo: { id: 'c', authorName: 'Alice', excerpt: 'c' } };
      const { onLoadOlder, update } = renderOlder([message('c'), quoting('reply'), shown], {
        hasOlder: true,
        canSeekOlder: true,
      });
      const [unloadedQuote, loadedQuote] = screen.getAllByRole('button', { name: /reply\.inReplyTo/ });
      fireEvent.click(unloadedQuote);
      expect(onLoadOlder).toHaveBeenCalledTimes(1);
      update([message('c'), quoting('reply'), shown], { hasOlder: true, canSeekOlder: true, isLoadingOlder: true });
      fireEvent.click(loadedQuote);

      update([message('c'), quoting('reply'), shown], { hasOlder: true, canSeekOlder: true });
      expect(onLoadOlder).toHaveBeenCalledTimes(1);
    });

    test('a quote whose message is not loaded pages back no further at the start of the room or the seek limit', () => {
      const { onLoadOlder, update } = renderOlder([quoting('reply')], { hasOlder: false, canSeekOlder: true });
      clickQuote();
      update([quoting('reply')], { hasOlder: true, canSeekOlder: false });
      clickQuote();
      expect(onLoadOlder).not.toHaveBeenCalled();
    });
  });
});
