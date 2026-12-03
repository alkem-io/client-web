import { useIncomingCallsWatcher } from './calls/useIncomingCallsWatcher';
import { useShowOnlinePreference } from './matrix/useShowOnlinePreference';
import { useSyncChatSound } from './matrix/useSyncChatSound';

/**
 * Always-mounted, render-null subscriber for conversation events, so they
 * arrive with the chat panel closed too.
 *
 * Conversations stay on Matrix (WP-LIVE1): the browser's Matrix sync carries
 * their changes and message content, and also drives the chat sound. The unread badges follow sync
 * directly. Calls the user is not in count as unread and sound when they start.
 * The "Show when I'm online" setting is followed here too, so a change made on
 * another device applies while the panel is closed.
 */
export const ConversationEventsSubscriber = () => {
  useSyncChatSound();
  useIncomingCallsWatcher();
  useShowOnlinePreference();
  return null;
};
