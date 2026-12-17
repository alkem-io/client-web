import type { MatrixEvent, Room } from 'matrix-js-sdk';
import { useEffect, useRef } from 'react';
import { useMatrixClient } from '@/core/matrix/activeClient';
import { playSound, stopSound } from '@/core/sound/soundPlayer';
import { useCurrentUserContext } from '@/domain/community/userCurrent/useCurrentUserContext';
import { isCallsConfigured } from '../calls/callConfig';
import { useCallOverlay } from '../calls/callOverlayStore';
import { useIncomingCallRooms } from '../calls/incomingCallStore';
import { isBetaTester } from '../calls/useCallEligibility';
import { shouldPlayChatSound } from '../shouldPlayChatSound';
import { useUserMessagingContext } from '../UserMessagingContext';
import { useChatSoundEnabled } from '../useChatSound';
import { storeFor } from './conversationSummaryStore';
import { endsRing, isMessageLike } from './matrixEvents';
import { CLIENT_SYNC, ROOM_TIMELINE } from './matrixRooms';

// Sent once by whoever joins an empty call: `ring` for a 1:1 call, `notification` for a group call.
const CALL_STARTED_EVENT_TYPES = new Set(['org.matrix.msc4075.rtc.notification', 'org.matrix.msc4075.call.notify']);

/**
 * Plays the chat sound for a new message arriving by sync in one of the
 * user's conversations, with the same rules as before: not for own messages,
 * not for the conversation being viewed in a focused tab, not for a conversation
 * the user muted (a call start still sounds), and only when the user's
 * chat-sound setting is on. The initial sync backlog never sounds.
 * A call starting follows the same rules with its own, longer sound, for those who
 * see the call controls; that sound is cut short once the call needs no more attention, and once the
 * call's own events end the ring: the caller leaves, the user joins on any device, or someone declines.
 */
export const useSyncChatSound = () => {
  const client = useMatrixClient();
  const { selectedRoomId } = useUserMessagingContext();
  const { platformRoles } = useCurrentUserContext();
  const callsShown = isBetaTester(platformRoles) && isCallsConfigured();
  const chatSoundEnabled = useChatSoundEnabled();

  // Read inside client callbacks; synced post-commit.
  const selectedRoomIdRef = useRef(selectedRoomId);
  const chatSoundEnabledRef = useRef(chatSoundEnabled);
  const callsShownRef = useRef(callsShown);
  useEffect(() => {
    selectedRoomIdRef.current = selectedRoomId;
    chatSoundEnabledRef.current = chatSoundEnabled;
    callsShownRef.current = callsShown;
  }, [selectedRoomId, chatSoundEnabled, callsShown]);

  // The call sound stops when a call opens in this tab (answered, joined), and when no call is left
  // to deal with: declined, answered elsewhere, seen, or over.
  const callOpenHere = useCallOverlay() !== null;
  const callsWaiting = useIncomingCallRooms().size > 0;
  useEffect(() => {
    if (callOpenHere || !callsWaiting) {
      stopSound('call');
    }
  }, [callOpenHere, callsWaiting]);

  useEffect(() => {
    if (!client) {
      return;
    }
    const store = storeFor(client);
    let live = client.isInitialSyncComplete();
    // The room the call sound is ringing for, and who started that call.
    let ringing: { roomId: string; ringer: string } | null = null;

    const onSync = (state: string) => {
      if (state === 'PREPARED') {
        live = true;
      }
    };
    const onTimeline = (
      event: MatrixEvent,
      room: Room | undefined,
      toStartOfTimeline: boolean,
      _removed: boolean,
      data: { liveEvent?: boolean } | undefined
    ) => {
      const type = event.getType();
      if (
        ringing &&
        live &&
        data?.liveEvent &&
        room?.roomId === ringing.roomId &&
        endsRing(
          { type, sender: event.getSender() ?? '', content: event.getContent() },
          ringing.ringer,
          client.getUserId() ?? ''
        )
      ) {
        ringing = null;
        stopSound('call');
        return;
      }
      const isCallStarted = CALL_STARTED_EVENT_TYPES.has(type) && callsShownRef.current;
      if (!live || toStartOfTimeline || !room || !data?.liveEvent || !(isMessageLike(type) || isCallStarted)) {
        return;
      }
      const alkemioRoomId = store.alkemioRoomIdFor(room.roomId);
      if (!alkemioRoomId || event.isRelation('m.replace')) {
        return;
      }
      // The store's mute shows the user's toggle at once, before the tag syncs back.
      const muted = store.getSnapshot().get(alkemioRoomId)?.muted ?? false;
      if (
        shouldPlayChatSound({
          isOwnMessage: event.getSender() === client.getUserId(),
          isViewing: alkemioRoomId === selectedRoomIdRef.current,
          hasFocus: document.hasFocus(),
          enabled: chatSoundEnabledRef.current && (isCallStarted || !muted),
        })
      ) {
        if (isCallStarted) {
          ringing = { roomId: room.roomId, ringer: event.getSender() ?? '' };
        }
        playSound(isCallStarted ? 'call' : 'chat');
      }
    };

    client.on(CLIENT_SYNC as never, onSync as never);
    client.on(ROOM_TIMELINE as never, onTimeline as never);
    return () => {
      client.removeListener(CLIENT_SYNC as never, onSync as never);
      client.removeListener(ROOM_TIMELINE as never, onTimeline as never);
    };
  }, [client]);
};
