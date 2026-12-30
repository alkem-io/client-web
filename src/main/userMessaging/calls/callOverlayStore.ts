import { useSyncExternalStore } from 'react';
import type { CallIntent } from './widgetUrl';

/**
 * The one call this tab hosts, or null. A module-level store rather than
 * React state so the call outlives the chat panel and every route change:
 * the chat panel only writes it, the overlay host mounted at the root reads it.
 */
type CallOverlaySession = {
  readonly conversationId: string;
  readonly matrixRoomId: string;
  readonly intent: CallIntent;
  readonly widgetId: string;
  /** The call's own conversation shows with the call. Everything else of the platform is covered by it. */
  readonly chatOpen: boolean;
  /** The chat has been shown in this call: hidden, it stays mounted, with what the user has under way in it. */
  readonly chatOpened: boolean;
};

type OpenCallInput = Pick<CallOverlaySession, 'conversationId' | 'matrixRoomId' | 'intent'>;

type Listener = () => void;

let current: CallOverlaySession | null = null;
const listeners = new Set<Listener>();

const publish = (next: CallOverlaySession | null): void => {
  if (current === next) {
    return;
  }
  current = next;
  for (const listener of listeners) {
    listener();
  }
};

/** Opens the overlay for a call; a call already open in this tab is replaced. */
const openCall = ({ conversationId, matrixRoomId, intent }: OpenCallInput): void => {
  publish({ conversationId, matrixRoomId, intent, widgetId: crypto.randomUUID(), chatOpen: false, chatOpened: false });
};

/** Shows or hides the open call's conversation. */
const setCallChatOpen = (chatOpen: boolean): void => {
  if (current) {
    publish({ ...current, chatOpen, chatOpened: current.chatOpened || chatOpen });
  }
};

/** Closes the given call; a call opened after it in the meantime stays open. */
const closeCall = (widgetId: string): void => {
  if (current?.widgetId === widgetId) {
    publish(null);
  }
};

const getCallOverlay = (): CallOverlaySession | null => current;

const subscribeCallOverlay = (listener: Listener): (() => void) => {
  listeners.add(listener);
  return () => {
    listeners.delete(listener);
  };
};

const useCallOverlay = (): CallOverlaySession | null =>
  useSyncExternalStore(subscribeCallOverlay, getCallOverlay, () => null);

export type { CallOverlaySession, OpenCallInput };
export { closeCall, getCallOverlay, openCall, setCallChatOpen, subscribeCallOverlay, useCallOverlay };
