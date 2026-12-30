import { EventEmitter } from 'node:events';
import { act, render, screen, waitFor } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { createClient, MatrixEvent, NotificationCountType, ReceiptType, Room, RoomEvent } from 'matrix-js-sdk';
import { afterEach, beforeAll, beforeEach, describe, expect, it, vi } from 'vitest';

const harness = vi.hoisted(() => ({
  client: null as unknown,
  isJoinedHere: false,
  apis: [] as Array<{
    widget: { definition: { id: string; url: string; creatorUserId: string; waitForIframeLoad?: boolean } };
    iframe: HTMLIFrameElement;
    emit: (event: string, ...args: unknown[]) => boolean;
    transport: { reply: ReturnType<typeof vi.fn>; send: ReturnType<typeof vi.fn> };
    setViewedRoomId: ReturnType<typeof vi.fn>;
    stop: ReturnType<typeof vi.fn>;
    driver: {
      sendDelayedEvent: (delay: number, type: string, content: unknown, stateKey: string) => Promise<unknown>;
      sendScheduledDelayedEvent: (delayId: string) => Promise<void>;
    };
  }>,
}));

vi.mock('matrix-widget-api', async () => {
  const { EventEmitter: Emitter } = await import('node:events');
  const { vi: vitest } = await import('vitest');
  class ClientWidgetApi extends Emitter {
    transport = { reply: vitest.fn(), send: vitest.fn(async () => ({})) };
    setViewedRoomId = vitest.fn();
    stop = vitest.fn();
    feedEvent = vitest.fn(async () => {});
    feedStateUpdate = vitest.fn(async () => {});
    constructor(
      readonly widget: unknown,
      readonly iframe: HTMLIFrameElement,
      readonly driver: unknown
    ) {
      super();
      harness.apis.push(this as never);
    }
  }
  class Widget {
    constructor(readonly definition: unknown) {}
  }
  class WidgetDriver {}
  return { ClientWidgetApi, Widget, WidgetDriver, OpenIDRequestState: { Allowed: 'allowed', Blocked: 'blocked' } };
});
vi.mock('react-i18next', () => ({
  useTranslation: () => ({ t: (key: string) => key, i18n: { language: 'en' } }),
}));
vi.mock('@/core/matrix/activeClient', () => ({ useMatrixClient: () => harness.client }));
vi.mock('./useRoomCallSession', () => ({
  useRoomCallSession: () => ({ participants: [], participantCount: 0, isJoinedHere: harness.isJoinedHere }),
}));
vi.mock('@/main/crdPages/unifiedChat/CallChat', () => ({
  default: ({ conversationId, inView }: { conversationId: string; inView: boolean }) => (
    <>
      <textarea aria-label={`chat of ${conversationId}`} data-in-view={inView} />
      <DropdownMenu>
        <DropdownMenuTrigger>message menu</DropdownMenuTrigger>
        <DropdownMenuContent>
          <DropdownMenuItem>reply</DropdownMenuItem>
        </DropdownMenuContent>
      </DropdownMenu>
    </>
  ),
}));
vi.mock('./callConfig', () => ({ getCallConfig: () => ({ livekitServiceUrl: 'https://hs.example/livekit/jwt' }) }));

import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuTrigger,
} from '@/crd/primitives/dropdown-menu';
import { CallOverlayHost } from './CallOverlayHost';
import { closeCall, getCallOverlay, openCall } from './callOverlayStore';

const makeRoom = () => {
  let unread = 0;
  const room = Object.assign(new EventEmitter(), {
    myUserId: '@me:hs.example',
    getLiveTimeline: () => ({ getEvents: () => [] }),
    getEventReadUpTo: () => null,
    getUnreadNotificationCount: () => unread,
    setUnread: (count: number) => {
      unread = count;
      room.emit('Room.UnreadNotifications');
    },
  });
  return room;
};

const makeClient = (room: unknown = makeRoom()) =>
  Object.assign(new EventEmitter(), {
    getRoom: (roomId: string) => (roomId === '!room:hs.example' ? room : null),
    getUserId: () => '@me:hs.example',
    getDeviceId: () => 'DEV1',
    _unstable_sendDelayedStateEvent: vi.fn(async () => ({ delay_id: 'leave-1' })),
    http: { authedRequest: vi.fn(async () => ({})) },
  });

const CALL_MEMBER = 'org.matrix.msc3401.call.member';
const OWN_MEMBERSHIP_KEY = '_@me:hs.example_DEV1_m.call';

const closeCurrentCall = () => closeCall(getCallOverlay()?.widgetId ?? '');

const widgetAction = (action: string) =>
  new CustomEvent(`action:${action}`, { cancelable: true, detail: { action, requestId: 'r1', data: {} } });

const startCall = async () => {
  act(() => openCall({ conversationId: 'conversation-1', matrixRoomId: '!room:hs.example', intent: 'start_call' }));
  await waitFor(() => expect(harness.apis).toHaveLength(1));
  return harness.apis[0];
};

describe('CallOverlayHost', () => {
  // The host loads the call frame lazily. Load it once up front so the first test's wait
  // covers rendering the call, not compiling the frame's modules, which takes over a second
  // when the whole suite runs in parallel.
  beforeAll(async () => {
    await import('./CallWidgetFrame');
  });

  beforeEach(() => {
    harness.client = makeClient();
    harness.isJoinedHere = false;
    harness.apis.length = 0;
  });
  afterEach(() => {
    act(() => closeCurrentCall());
  });

  it('renders nothing without a call', () => {
    render(<CallOverlayHost />);
    expect(screen.queryByTestId('call-overlay')).not.toBeInTheDocument();
  });

  it('opens the call UI entry page with the call’s parameters and links it to the session', async () => {
    render(<CallOverlayHost />);
    const api = await startCall();
    const iframe = screen.getByTitle('call.overlayLabel') as HTMLIFrameElement;

    expect(iframe.getAttribute('src')?.startsWith('/element-call/index.html#?')).toBe(true);
    expect(iframe.getAttribute('src')).toContain('roomId=%21room%3Ahs.example');
    expect(iframe.getAttribute('src')).toContain('intent=start_call');
    expect(iframe.getAttribute('allow')).toBe('camera; microphone; display-capture; autoplay; clipboard-write');
    expect(api.iframe).toBe(iframe);
    expect(api.widget.definition.id).toBe(getCallOverlay()?.widgetId);
    expect(api.widget.definition.url.startsWith(`${window.location.origin}/element-call/index.html#?`)).toBe(true);
    expect(api.setViewedRoomId).toHaveBeenCalledWith('!room:hs.example');
  });

  it('waits for the call UI to say it is ready before the capability exchange', async () => {
    render(<CallOverlayHost />);
    const api = await startCall();
    expect(api.widget.definition.waitForIframeLoad).toBe(false);
  });

  it('links to the call UI license page', async () => {
    render(<CallOverlayHost />);
    await startCall();
    expect(screen.getByRole('link', { name: 'call.license (call.opensInNewTab)' })).toHaveAttribute(
      'href',
      '/element-call/SOURCE.html'
    );
  });

  it('shows no license link in the app, where a new tab would replace the page and end the call', async () => {
    window.Capacitor = { isNativePlatform: () => true };
    try {
      render(<CallOverlayHost />);
      await startCall();
      expect(screen.getByTestId('call-overlay')).toBeInTheDocument();
      expect(screen.queryByRole('link')).not.toBeInTheDocument();
    } finally {
      Reflect.deleteProperty(window, 'Capacitor');
    }
  });

  it('forwards the call room’s synced events, its own included, and state updates to the call UI, and nothing else', async () => {
    const client = harness.client as EventEmitter;
    render(<CallOverlayHost />);
    const api = (await startCall()) as unknown as {
      feedEvent: ReturnType<typeof vi.fn>;
      feedStateUpdate: ReturnType<typeof vi.fn>;
    };
    const event = (id: string, roomId: string | undefined) => ({
      getRoomId: () => roomId,
      getEffectiveEvent: () => ({ event_id: id, room_id: roomId }),
    });
    const live = event('$live', '!room:hs.example');

    // Another participant's event: the room's timeline and the client both announce it.
    client.emit('Room.timeline', live, { roomId: '!room:hs.example' }, false);
    client.emit('event', live);
    // The synced copy of an event this session sent: only the client announces it, the room merges it into its local echo.
    client.emit('event', event('$own', '!room:hs.example'));
    client.emit('event', event('$other', '!other:hs.example'));
    // Typing and receipts carry no room.
    client.emit('event', event('$typing', undefined));
    client.emit('RoomState.events', event('$state', '!room:hs.example'));
    client.emit('RoomState.events', event('$otherState', '!other:hs.example'));

    expect(api.feedEvent.mock.calls).toEqual([
      [{ event_id: '$live', room_id: '!room:hs.example' }],
      [{ event_id: '$own', room_id: '!room:hs.example' }],
    ]);
    expect(api.feedStateUpdate.mock.calls).toEqual([[{ event_id: '$state', room_id: '!room:hs.example' }]]);

    act(() => closeCurrentCall());
    expect(client.listenerCount('event')).toBe(0);
    expect(client.listenerCount('RoomState.events')).toBe(0);
  });

  it.each(['im.vector.hangup', 'io.element.close'])('closes when the call UI sends %s', async action => {
    render(<CallOverlayHost />);
    const api = await startCall();
    const event = widgetAction(action);
    act(() => {
      api.emit(`action:${action}`, event);
    });
    expect(event.defaultPrevented).toBe(true);
    expect(api.transport.reply).toHaveBeenCalledWith(event.detail, {});
    expect(getCallOverlay()).toBeNull();
    expect(screen.queryByTestId('call-overlay')).not.toBeInTheDocument();
    expect(api.stop).toHaveBeenCalled();
  });

  it.each(['io.element.join', 'set_always_on_screen'])(
    'acknowledges %s from the call UI and keeps the call',
    async action => {
      render(<CallOverlayHost />);
      const api = await startCall();
      const event = widgetAction(action);
      act(() => {
        api.emit(`action:${action}`, event);
      });
      expect(event.defaultPrevented).toBe(true);
      expect(api.transport.reply).toHaveBeenCalledWith(event.detail, {});
      expect(getCallOverlay()).not.toBeNull();
      expect(screen.getByTestId('call-overlay')).toBeInTheDocument();
      expect(api.stop).not.toHaveBeenCalled();
    }
  );

  it('closes immediately when closed before joining', async () => {
    const user = userEvent.setup({ pointerEventsCheck: 0 });
    render(<CallOverlayHost />);
    await startCall();
    await user.click(screen.getByRole('button', { name: 'call.close' }));
    expect(getCallOverlay()).toBeNull();
    expect(screen.queryByRole('alertdialog')).not.toBeInTheDocument();
  });

  it('asks before leaving a joined call, then hangs up and closes', async () => {
    harness.isJoinedHere = true;
    const user = userEvent.setup({ pointerEventsCheck: 0 });
    render(<CallOverlayHost />);
    const api = await startCall();

    await user.click(screen.getByRole('button', { name: 'call.close' }));
    expect(screen.getByRole('alertdialog', { name: 'call.leaveConfirm.title' })).toBeInTheDocument();
    expect(getCallOverlay()).not.toBeNull();

    await user.click(screen.getByRole('button', { name: 'call.leaveConfirm.confirm' }));
    await waitFor(() => expect(getCallOverlay()).toBeNull());
    expect(api.transport.send).toHaveBeenCalledWith('im.vector.hangup', {});
  });

  it('says a group call carries on without you, and a 1:1 call ends for the other person too', async () => {
    harness.isJoinedHere = true;
    const user = userEvent.setup({ pointerEventsCheck: 0 });
    render(<CallOverlayHost />);
    await startCall();
    await user.click(screen.getByRole('button', { name: 'call.close' }));
    expect(screen.getByText('call.leaveConfirm.description')).toBeInTheDocument();
    await user.click(screen.getByRole('button', { name: 'call.leaveConfirm.cancel' }));

    act(() =>
      openCall({ conversationId: 'conversation-1', matrixRoomId: '!direct:hs.example', intent: 'start_call_dm' })
    );
    await waitFor(() => expect(harness.apis).toHaveLength(2));
    await user.click(screen.getByRole('button', { name: 'call.close' }));
    expect(screen.getByText('call.leaveConfirm.descriptionDirect')).toBeInTheDocument();
  });

  it('a slow leave of one call never closes the call opened after it', async () => {
    harness.isJoinedHere = true;
    const user = userEvent.setup({ pointerEventsCheck: 0 });
    render(<CallOverlayHost />);
    const api = await startCall();
    let answerHangup: (value: unknown) => void = () => {};
    api.transport.send.mockImplementationOnce(() => new Promise(resolve => (answerHangup = resolve)));

    await user.click(screen.getByRole('button', { name: 'call.close' }));
    await user.click(screen.getByRole('button', { name: 'call.leaveConfirm.confirm' }));
    expect(api.transport.send).toHaveBeenCalledWith('im.vector.hangup', {});
    act(() => openCall({ conversationId: 'conversation-1', matrixRoomId: '!next:hs.example', intent: 'start_call' }));
    const next = getCallOverlay();
    await act(async () => answerHangup({}));

    expect(getCallOverlay()).toBe(next);
    expect(next?.matrixRoomId).toBe('!next:hs.example');
  });

  it('keeps the call when the leave confirmation is cancelled', async () => {
    harness.isJoinedHere = true;
    const user = userEvent.setup({ pointerEventsCheck: 0 });
    render(<CallOverlayHost />);
    const api = await startCall();

    await user.click(screen.getByRole('button', { name: 'call.close' }));
    await user.click(screen.getByRole('button', { name: 'call.leaveConfirm.cancel' }));
    expect(getCallOverlay()).not.toBeNull();
    expect(api.transport.send).not.toHaveBeenCalled();
    expect(api.stop).not.toHaveBeenCalled();
  });

  describe('the chat of the call', () => {
    const chatButton = (name = 'launcher.open') => screen.getByRole('button', { name });
    const chat = () => screen.getByRole('textbox', { name: 'chat of conversation-1' });
    const expectChatShown = (shown: boolean) => {
      expect(screen.getByTestId('call-chat-panel').classList.contains('invisible')).toBe(!shown);
      expect(chat()).toHaveAttribute('data-in-view', String(shown));
    };

    const startCallWithChat = async () => {
      const user = userEvent.setup({ pointerEventsCheck: 0 });
      render(<CallOverlayHost />);
      await startCall();
      await user.click(chatButton());
      await screen.findByRole('textbox', { name: 'chat of conversation-1' });
      return user;
    };

    it('is hidden when a call starts, and shows and hides without touching the call UI', async () => {
      const user = userEvent.setup({ pointerEventsCheck: 0 });
      render(<CallOverlayHost />);
      const api = await startCall();
      const iframe = screen.getByTitle('call.overlayLabel');
      expect(chatButton()).toHaveAttribute('aria-expanded', 'false');
      expect(screen.queryByTestId('call-chat-panel')).not.toBeInTheDocument();

      await user.click(chatButton());
      await screen.findByRole('textbox', { name: 'chat of conversation-1' });
      expectChatShown(true);
      await user.click(chatButton('launcher.close'));
      expectChatShown(false);

      expect(screen.getByTitle('call.overlayLabel')).toBe(iframe);
      expect(harness.apis).toEqual([api]);
      expect(api.stop).not.toHaveBeenCalled();
    });

    it('hidden, keeps what the user has under way in it', async () => {
      const user = await startCallWithChat();
      const composer = chat();
      await user.type(composer, 'half a reply');
      await user.click(chatButton('launcher.close'));
      await user.click(chatButton());
      expect(chat()).toBe(composer);
      expect(composer).toHaveValue('half a reply');
    });

    it('is hidden again in the next call', async () => {
      await startCallWithChat();
      act(() => openCall({ conversationId: 'conversation-2', matrixRoomId: '!next:hs.example', intent: 'start_call' }));
      expect(screen.queryByTestId('call-chat-panel')).not.toBeInTheDocument();
    });

    it('takes focus when shown, and the button gets it back', async () => {
      const user = await startCallWithChat();
      expect(screen.getByTestId('call-chat-panel')).toHaveFocus();
      await user.click(screen.getByRole('button', { name: 'call.chat.backToCall' }));
      expectChatShown(false);
      expect(chatButton()).toHaveFocus();
    });

    it('Escape closes an open menu, then the chat, and only then asks to leave the call', async () => {
      harness.isJoinedHere = true;
      const user = await startCallWithChat();
      await user.click(screen.getByRole('button', { name: 'message menu' }));
      expect(screen.getByRole('menu')).toBeInTheDocument();

      await user.keyboard('{Escape}');
      expect(screen.queryByRole('menu')).not.toBeInTheDocument();
      expectChatShown(true);

      await user.keyboard('{Escape}');
      expectChatShown(false);
      expect(chatButton()).toHaveFocus();
      expect(screen.queryByRole('alertdialog')).not.toBeInTheDocument();

      await user.keyboard('{Escape}');
      expect(screen.getByRole('alertdialog', { name: 'call.leaveConfirm.title' })).toBeInTheDocument();
      expect(getCallOverlay()).not.toBeNull();
    });

    it('the close button asks to leave the call also while the chat shows', async () => {
      harness.isJoinedHere = true;
      const user = await startCallWithChat();
      await user.click(screen.getByRole('button', { name: 'call.close' }));
      expect(screen.getByRole('alertdialog', { name: 'call.leaveConfirm.title' })).toBeInTheDocument();
    });

    it('unread messages of the conversation show as a dot on its button and are announced', async () => {
      const room = makeRoom();
      harness.client = makeClient(room);
      render(<CallOverlayHost />);
      await startCall();
      expect(screen.queryByTestId('call-chat-unread-dot')).not.toBeInTheDocument();
      expect(screen.getByRole('status')).toBeEmptyDOMElement();

      act(() => room.setUnread(1));
      expect(screen.getByTestId('call-chat-unread-dot')).toBeInTheDocument();
      expect(chatButton('launcher.open, call.chat.newMessages')).toBeInTheDocument();
      expect(screen.getByRole('status')).toHaveTextContent('call.chat.newMessages');

      act(() => room.setUnread(0));
      expect(screen.queryByTestId('call-chat-unread-dot')).not.toBeInTheDocument();
      expect(screen.getByRole('status')).toBeEmptyDOMElement();
    });

    describe('with rings in the conversation', () => {
      const ME = '@me:hs.example';
      const OTHER = '@other:hs.example';
      const dot = () => screen.queryByTestId('call-chat-unread-dot');

      const event = (id: string, type: string, sender: string, content: object, stateKey?: string) =>
        new MatrixEvent({
          event_id: id,
          room_id: '!room:hs.example',
          type,
          sender,
          content,
          origin_server_ts: 1,
          ...(stateKey === undefined ? {} : { state_key: stateKey }),
        });
      const ring = (id: string) =>
        event(id, 'org.matrix.msc4075.rtc.notification', OTHER, { notification_type: 'ring' });
      const message = (id: string) => event(id, 'm.room.message', OTHER, { msgtype: 'm.text', body: 'hi' });
      const ownJoin = (id: string) => event(id, CALL_MEMBER, ME, { call_id: '' }, OWN_MEMBERSHIP_KEY);
      const otherLeave = (id: string) => event(id, CALL_MEMBER, OTHER, {}, `_${OTHER}_DEVICE_m.call`);

      const read = (room: Room, id: string, type = ReceiptType.Read) =>
        room.addReceipt(new MatrixEvent({ type: 'm.receipt', content: { [id]: { [type]: { [ME]: { ts: 1 } } } } }));
      const countUnread = (room: Room, count: number) =>
        room.setUnreadNotificationCount(NotificationCountType.Total, count);

      /** A call in a room of the SDK itself, which decides what the user's receipts say is read. */
      const startCallIn = async (events: MatrixEvent[], unread: number, readUpTo?: [string, ReceiptType?]) => {
        const sdkClient = createClient({ baseUrl: 'https://hs.example', userId: ME });
        const room = new Room('!room:hs.example', sdkClient, ME);
        await room.addLiveEvents(events, { addToState: false });
        if (readUpTo) read(room, ...readUpTo);
        countUnread(room, unread);
        harness.client = makeClient(room);
        const view = render(<CallOverlayHost />);
        await startCall();
        return { room, view };
      };

      it('the ring of the call just answered is no message; the first message after it shows', async () => {
        const { room } = await startCallIn([message('$read'), ring('$ring'), ownJoin('$join')], 1, ['$read']);
        expect(dot()).not.toBeInTheDocument();
        expect(screen.getByRole('status')).toBeEmptyDOMElement();

        act(() => countUnread(room, 2));
        expect(dot()).toBeInTheDocument();
        expect(screen.getByRole('status')).toHaveTextContent('call.chat.newMessages');
      });

      it('an earlier missed call shows, besides the ring of the call answered', async () => {
        await startCallIn([message('$read'), ring('$missed'), ring('$ring'), ownJoin('$join')], 2, ['$read']);
        expect(dot()).toBeInTheDocument();
      });

      it('a missed call shows in the call the user then starts', async () => {
        const events = [message('$read'), ring('$missed'), otherLeave('$leave'), ownJoin('$join')];
        await startCallIn(events, 1, ['$read']);
        expect(dot()).toBeInTheDocument();
      });

      it('a message shows when the receipt that reads the ring comes after the count, until the call closes', async () => {
        const { room, view } = await startCallIn([message('$read'), ring('$ring'), message('$new')], 2, ['$read']);
        const listeners = () =>
          [RoomEvent.UnreadNotifications, RoomEvent.Receipt].map(name => room.listenerCount(name));
        const whileOpen = listeners();
        act(() => countUnread(room, 1));
        expect(dot()).not.toBeInTheDocument();
        act(() => read(room, '$ring'));
        expect(dot()).toBeInTheDocument();

        view.unmount();
        expect(listeners()).toEqual(whileOpen.map(count => count - 1));
      });

      it('a message shows when the ring before it was read with a private receipt', async () => {
        await startCallIn([ring('$ring'), message('$new')], 1, ['$ring', ReceiptType.ReadPrivate]);
        expect(dot()).toBeInTheDocument();
      });
    });
  });

  it('closes when the chat session goes away', async () => {
    const { rerender } = render(<CallOverlayHost />);
    const api = await startCall();
    harness.client = null;
    rerender(<CallOverlayHost />);
    expect(getCallOverlay()).toBeNull();
    expect(api.stop).toHaveBeenCalled();
  });

  it('closes when the chat session is replaced by another one', async () => {
    const { rerender } = render(<CallOverlayHost />);
    await startCall();
    harness.client = makeClient();
    rerender(<CallOverlayHost />);
    expect(getCallOverlay()).toBeNull();
  });

  it('leaves the call at once when the call UI goes away before it could leave by itself', async () => {
    const { rerender } = render(<CallOverlayHost />);
    const api = await startCall();
    await api.driver.sendDelayedEvent(18_000, CALL_MEMBER, {}, OWN_MEMBERSHIP_KEY);
    const client = harness.client as ReturnType<typeof makeClient>;
    harness.client = null;
    rerender(<CallOverlayHost />);

    expect(api.stop).toHaveBeenCalled();
    expect(client.http.authedRequest).toHaveBeenCalledTimes(1);
    expect(client.http.authedRequest).toHaveBeenCalledWith(
      'POST',
      '/delayed_events/leave-1',
      undefined,
      { action: 'send' },
      { prefix: '/_matrix/client/unstable/org.matrix.msc4140', keepAlive: true }
    );
  });

  it('hides the widget library’s failed-download error while the call is open, and only that', async () => {
    const original = console.error;
    const sink = vi.fn();
    console.error = sink;
    try {
      render(<CallOverlayHost />);
      await startCall();
      const failure = new Error('Downloading the media failed with status 500');
      console.error('error while downloading a file', failure);
      console.error('error updating delayed event: ', failure);
      expect(sink.mock.calls).toEqual([['error updating delayed event: ', failure]]);

      act(() => closeCurrentCall());
      expect(console.error).toBe(sink);
      console.error('error while downloading a file', failure);
      expect(sink).toHaveBeenCalledTimes(2);
    } finally {
      console.error = original;
    }
  });

  describe('the call UI’s "Debug tile layout" developer option', () => {
    const DEBUG_TILE_LAYOUT_KEY = 'matrix-setting-debug-tile-layout';
    const DEVELOPER_TAB_KEY = 'matrix-setting-developer-settings-tab';
    const AUDIO_INPUT_KEY = 'matrix-setting-audio-input';

    afterEach(() => {
      vi.restoreAllMocks();
      localStorage.clear();
    });

    it('is switched off before the call UI loads, and the user’s other call settings stay', async () => {
      localStorage.setItem(DEBUG_TILE_LAYOUT_KEY, 'true');
      localStorage.setItem(DEVELOPER_TAB_KEY, 'true');
      localStorage.setItem(AUDIO_INPUT_KEY, '"mic-1"');
      // Whether the call UI's iframe was already in the page each time the option was removed:
      // the call UI reads the option once, when its script starts.
      const frameWasLoading: boolean[] = [];
      const removeItem = Storage.prototype.removeItem;
      vi.spyOn(Storage.prototype, 'removeItem').mockImplementation(function (this: Storage, key: string) {
        if (key === DEBUG_TILE_LAYOUT_KEY) {
          frameWasLoading.push(document.querySelector('iframe') !== null);
        }
        removeItem.call(this, key);
      });

      render(<CallOverlayHost />);
      await startCall();

      expect(screen.getByTitle('call.overlayLabel')).toBeInTheDocument();
      expect(localStorage.getItem(DEBUG_TILE_LAYOUT_KEY)).toBeNull();
      expect(frameWasLoading.length).toBeGreaterThan(0);
      expect(frameWasLoading).not.toContain(true);
      expect(localStorage.getItem(DEVELOPER_TAB_KEY)).toBe('true');
      expect(localStorage.getItem(AUDIO_INPUT_KEY)).toBe('"mic-1"');
    });

    it('is switched off again for every call opened in the tab', async () => {
      render(<CallOverlayHost />);
      await startCall();
      // Ticked in the call UI's settings during the first call.
      localStorage.setItem(DEBUG_TILE_LAYOUT_KEY, 'true');

      act(() => openCall({ conversationId: 'conversation-1', matrixRoomId: '!next:hs.example', intent: 'start_call' }));
      await waitFor(() => expect(harness.apis).toHaveLength(2));

      expect(localStorage.getItem(DEBUG_TILE_LAYOUT_KEY)).toBeNull();
    });

    it.each([
      [
        'refuses to hand out its storage',
        () =>
          vi.spyOn(window, 'localStorage', 'get').mockImplementation(() => {
            throw new DOMException('The operation is insecure.', 'SecurityError');
          }),
      ],
      [
        'refuses to change its storage',
        () =>
          vi.spyOn(Storage.prototype, 'removeItem').mockImplementation(() => {
            throw new DOMException('The operation is insecure.', 'SecurityError');
          }),
      ],
    ])('still opens the call in a browser that %s', async (_case, blockStorage) => {
      const blocked = blockStorage();

      render(<CallOverlayHost />);
      await startCall();

      expect(blocked).toHaveBeenCalled();
      expect(screen.getByTitle('call.overlayLabel')).toBeInTheDocument();
    });
  });

  it('sends no second leave when the call UI already left before closing', async () => {
    const fetchMock = vi.fn(async () => new Response('{}'));
    vi.stubGlobal('fetch', fetchMock);
    try {
      render(<CallOverlayHost />);
      const api = await startCall();
      await api.driver.sendDelayedEvent(18_000, CALL_MEMBER, {}, OWN_MEMBERSHIP_KEY);
      await api.driver.sendScheduledDelayedEvent('leave-1');
      act(() => {
        api.emit('action:im.vector.hangup', widgetAction('im.vector.hangup'));
      });

      expect(getCallOverlay()).toBeNull();
      expect(fetchMock).not.toHaveBeenCalled();
    } finally {
      vi.unstubAllGlobals();
    }
  });
});
