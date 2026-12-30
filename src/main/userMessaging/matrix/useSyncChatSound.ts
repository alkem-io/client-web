import type { MatrixEvent, Room } from 'matrix-js-sdk';
import { useEffect, useRef } from 'react';
import { useMatrixClient } from '@/core/matrix/activeClient';
import { playSound, setCallSoundMuted, stopSound } from '@/core/sound/soundPlayer';
import { useCurrentUserContext } from '@/domain/community/userCurrent/useCurrentUserContext';
import { isCallsConfigured } from '../calls/callConfig';
import { getCallOverlay, useCallOverlay } from '../calls/callOverlayStore';
import { useIncomingCallRooms } from '../calls/incomingCallStore';
import { isBetaTester } from '../calls/useCallEligibility';
import { shouldPlayChatSound } from '../shouldPlayChatSound';
import { useUserMessagingContext } from '../UserMessagingContext';
import { useChatSoundEnabled } from '../useChatSound';
import { storeFor } from './conversationSummaryStore';
import { endsRing, isMessageLike } from './matrixEvents';
import { CLIENT_ACCOUNT_DATA, CLIENT_SYNC, isMuted, joinedConversationId, ROOM_TIMELINE } from './matrixRooms';

// Sent once by whoever joins an empty call: `ring` for a 1:1 call, `notification` for a group call.
const CALL_STARTED_EVENT_TYPES = new Set(['org.matrix.msc4075.rtc.notification', 'org.matrix.msc4075.call.notify']);

/**
 * Plays sounds for live messages and incoming calls in unmuted conversations
 * when chat sounds are enabled. Own events, the conversation open in a focused
 * tab, and the initial sync backlog stay silent. Users with call controls hear
 * a distinct ring that stops when the caller leaves, the user joins on any
 * device, the call is declined, no incoming call needs attention, or the
 * conversation is muted.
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
    let ringing: { room: Room; alkemioRoomId: string; ringer: string; silenced: boolean } | null = null;

    // The local toggle takes effect at once, ahead of the push rule from sync.
    const muteState = (alkemioRoomId: string, room: Room) =>
      store.getSnapshot().get(alkemioRoomId) ?? { muted: isMuted(client, room.roomId), mutePending: false };
    // An open call covers the chat panel: only the call's own chat can be in view then.
    const isViewing = (alkemioRoomId: string, room: Room) => {
      const call = getCallOverlay();
      return call ? call.chatOpen && call.matrixRoomId === room.roomId : alkemioRoomId === selectedRoomIdRef.current;
    };
    const canSound = (alkemioRoomId: string, room: Room, sender: string | undefined) =>
      shouldPlayChatSound({
        isOwnMessage: sender === client.getUserId(),
        isViewing: isViewing(alkemioRoomId, room),
        hasFocus: document.hasFocus(),
        enabled: chatSoundEnabledRef.current,
      });
    const updateRingMute = () => {
      if (!ringing) {
        return;
      }
      const { muted, mutePending } = muteState(ringing.alkemioRoomId, ringing.room);
      const becameIneligible =
        !muted &&
        ringing.silenced &&
        (!callsShownRef.current || !canSound(ringing.alkemioRoomId, ringing.room, ringing.ringer));
      if ((muted && !mutePending) || becameIneligible) {
        ringing = null;
        stopSound('call');
      } else if (ringing.silenced !== muted) {
        // A failed toggle restores the original cue within its existing ring window.
        ringing.silenced = muted;
        setCallSoundMuted(muted);
      }
    };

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
        room?.roomId === ringing.room.roomId &&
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
      // The call already open in this tab does not ring in it.
      const isCallStarted =
        CALL_STARTED_EVENT_TYPES.has(type) && callsShownRef.current && getCallOverlay()?.matrixRoomId !== room?.roomId;
      if (!live || toStartOfTimeline || !room || !data?.liveEvent || !(isMessageLike(type) || isCallStarted)) {
        return;
      }
      // Asked of the room, not of the summary store: the store knows only the conversations a mounted chat panel
      // watches, and the sound has to play with the panel closed too. A Space's own rooms stay silent.
      const alkemioRoomId = joinedConversationId(room, client);
      if (!alkemioRoomId || event.isRelation('m.replace')) {
        return;
      }
      const sender = event.getSender();
      if (!muteState(alkemioRoomId, room).muted && canSound(alkemioRoomId, room, sender)) {
        const played = playSound(isCallStarted ? 'call' : 'chat');
        if (isCallStarted && played) {
          ringing = { room, alkemioRoomId, ringer: sender ?? '', silenced: false };
        }
      }
    };

    const unsubscribe = store.subscribe(updateRingMute);
    client.on(CLIENT_SYNC as never, onSync as never);
    client.on(CLIENT_ACCOUNT_DATA as never, updateRingMute as never);
    client.on(ROOM_TIMELINE as never, onTimeline as never);
    return () => {
      unsubscribe();
      client.removeListener(CLIENT_SYNC as never, onSync as never);
      client.removeListener(CLIENT_ACCOUNT_DATA as never, updateRingMute as never);
      client.removeListener(ROOM_TIMELINE as never, onTimeline as never);
    };
  }, [client]);
};
