import { useEffect, useState } from 'react';
import { ActorType } from '@/core/apollo/generated/graphql-schema';
import { useCurrentUserContext } from '@/domain/community/userCurrent/useCurrentUserContext';
import { isGuidanceConversation } from '@/main/crdPages/unifiedChat/dataMapper';
import { useUnifiedChatContext } from '@/main/crdPages/unifiedChat/UnifiedChatProvider';
import { directPeers } from '@/main/crdPages/unifiedChat/useUnifiedConversations';
import { storeFor, useConversationSummaries } from '../matrix/conversationSummaryStore';
import { nativeEntityId } from '../matrix/matrixRooms';
import { useActorProfiles } from '../matrix/useActorProfiles';
import { useUserMessagingContext } from '../UserMessagingContext';
import { useIsDocumentActive } from '../useIsDocumentActive';
import { useNativeConversationRooms } from '../useUnreadConversationsCount';
import { isCallsConfigured } from './callConfig';
import { type CallDismissals, dismissCall, isCallDismissed, useCallDismissals } from './callDismissalStore';
import { type IncomingCall, type IncomingCallRooms, setIncomingCallRooms } from './incomingCallStore';
import { type LiveCall, useLiveCalls } from './useActiveCallRooms';
import {
  type CallableConversation,
  isBetaTester,
  isCallableConversation,
  membersWithoutKind,
  withMemberKinds,
} from './useCallEligibility';

/** A native room as the watcher reads it: its members carry their ids, the session knows only some kinds. */
type SessionConversation = CallableConversation & {
  readonly name?: string;
  readonly members: readonly { readonly id: string; readonly type?: ActorType; readonly displayName?: string }[];
};

// Kept off the startup path, like the unread count.
const DELAY_MS = 2000;

/** Joined on any device, seen in its open conversation, or already dealt with in some tab. */
const isDealtWith = (call: LiveCall, roomId: string, isSeen: boolean, dismissals: CallDismissals): boolean =>
  call.withMe || isSeen || isCallDismissed(dismissals, roomId, call.startedTs);

/**
 * Watches every callable conversation of the user, with the chat panel closed
 * too, for calls the user has not dealt with yet, and publishes them for the
 * unread signals. A call is dealt with, in every tab, once the user joins it on
 * any device, leaves it, or declines it; also once the user opens its
 * conversation while it runs and, in a 1:1, its ring has stopped.
 * It also tells the conversation summaries in which conversations a ring, or a group call, is an entry.
 * The sound for a call starting comes from its notification event (useSyncChatSound).
 */
export const useIncomingCallsWatcher = () => {
  const { isEnabled, selectedRoomId } = useUserMessagingContext();
  const { platformRoles, userModel } = useCurrentUserContext();
  const enabled = isEnabled && isBetaTester(platformRoles) && isCallsConfigured();
  const [ready, setReady] = useState(false);

  useEffect(() => {
    if (!enabled) return;
    const timer = setTimeout(() => setReady(true), DELAY_MS);
    return () => clearTimeout(timer);
  }, [enabled]);

  // The chat panel's own conversations, the joined native rooms of the chat session, read here even while it is
  // closed: direct or group, and the member kinds the session knows (the user, the guidance assistant); the actor
  // directory gives the other kinds below.
  const { client, rooms, direct } = useNativeConversationRooms(enabled && ready);
  const { guidanceVcId } = useUnifiedChatContext();
  const peers = client ? directPeers(client, direct) : new Map<string, string>();
  const sessionConversations: SessionConversation[] = client
    ? rooms.map(({ id, room }) => {
        const members = room.getJoinedMembers().flatMap(member => {
          const memberId = nativeEntityId(member.userId, '@', client);
          if (!memberId) return [];
          const type =
            memberId === userModel?.id
              ? ActorType.User
              : memberId === guidanceVcId
                ? ActorType.VirtualContributor
                : undefined;
          return [{ id: memberId, type, displayName: member.rawDisplayName || member.name }];
        });
        const isGroup = !peers.has(room.roomId);
        const roomName = room.currentState.getStateEvents('m.room.name', '')?.getContent().name;
        // A group call is named after the group; a direct one after the other person, who started it.
        const name = isGroup
          ? typeof roomName === 'string' && roomName
            ? roomName
            : room.name
          : members.find(member => member.id !== userModel?.id)?.displayName;
        return {
          roomId: id,
          isGroup,
          isGuidance: isGuidanceConversation(members, guidanceVcId),
          members,
          name: name || undefined,
        };
      })
    : [];

  // The other member of a 1:1 has a kind the chat session does not carry: the actor directory gives it.
  const memberProfiles = useActorProfiles(membersWithoutKind(sessionConversations));
  const conversations = sessionConversations.map(conversation => withMemberKinds(conversation, memberProfiles));

  const liveCalls = useLiveCalls(enabled ? conversations : []);

  // A ring is a timeline entry only in a 1:1 conversation with another person: in a group any member
  // could send one, unattributed. A group's entry is a call that took place. None while calls are hidden.
  const roomsKey = (inGroup: boolean) =>
    enabled
      ? conversations
          .filter(conversation => conversation.isGroup === inGroup && isCallableConversation(conversation))
          .map(conversation => conversation.roomId)
          .sort()
          .join('\n')
      : '';
  const ringRoomsKey = roomsKey(false);
  const groupCallRoomsKey = roomsKey(true);
  useEffect(() => {
    if (client) {
      const roomSet = (key: string) => new Set(key === '' ? [] : key.split('\n'));
      storeFor(client).setRingRooms(roomSet(ringRoomsKey), roomSet(groupCallRoomsKey));
    }
  }, [client, ringRoomsKey, groupCallRoomsKey]);

  const dismissals = useCallDismissals();
  const isDocumentActive = useIsDocumentActive();
  // The conversation open here hides its call in this tab, a 1:1 one once its ring has stopped; it counts
  // as seen, for every tab, only while the user is in this tab: one left open in a background tab sees nothing.
  const openConversation = conversations.find(conversation => conversation.roomId === selectedRoomId);
  const openDirectSummary = useConversationSummaries(
    openConversation && !openConversation.isGroup ? [openConversation.roomId] : []
  )?.get(openConversation?.roomId ?? '');
  // The call's members reach this hook before its ring reaches the summary. Until the summary holds a ring
  // sent since the call started, "no ring rings there" only means the ring has not arrived yet.
  const openDirectCall = openConversation && !openConversation.isGroup ? liveCalls.get(openConversation.roomId) : null;
  const openDirectRingOver =
    openDirectCall &&
    openDirectSummary &&
    !openDirectSummary.ringing &&
    openDirectSummary.ringAt !== undefined &&
    openDirectSummary.ringAt >= openDirectCall.startedTs;
  const openSeenRoomId =
    openConversation && (openConversation.isGroup || openDirectRingOver) ? openConversation.roomId : null;
  const incoming = [...liveCalls].flatMap(([roomId, call]) =>
    isDealtWith(call, roomId, roomId === openSeenRoomId, dismissals) ? [] : [roomId]
  );

  // Remembers each call dealt with, and keeps up with members joining it later, so the call is
  // still recognised once the members who were in it back then have left.
  useEffect(() => {
    for (const [roomId, call] of liveCalls) {
      if (isDealtWith(call, roomId, isDocumentActive && roomId === openSeenRoomId, dismissals)) {
        dismissCall(roomId, call.latestTs);
      }
    }
  }, [liveCalls, openSeenRoomId, isDocumentActive, dismissals]);

  const calls = new Map<string, IncomingCall | null>(
    conversations.map(({ roomId, name, isGroup }) => [roomId, name ? { name, isGroup } : null])
  );
  const incomingCallRooms: IncomingCallRooms = new Map(incoming.map(roomId => [roomId, calls.get(roomId) ?? null]));

  useEffect(() => {
    setIncomingCallRooms(incomingCallRooms);
  }, [incomingCallRooms]);
};
