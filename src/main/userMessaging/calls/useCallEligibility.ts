import type { MatrixClient } from 'matrix-js-sdk';
import { useEffect, useState } from 'react';
import { ActorType, RoleName } from '@/core/apollo/generated/graphql-schema';
import { useMatrixClient } from '@/core/matrix/activeClient';
import { useCurrentUserContext } from '@/domain/community/userCurrent/useCurrentUserContext';
import { resolveMatrixRoomId } from '@/main/userMessaging/matrix/matrixRooms';
import { useMatrixSyncState } from '@/main/userMessaging/matrix/useMatrixSyncState';
import { isCallsConfigured } from './callConfig';

type CallableConversation = {
  /** The Alkemio room id of the conversation; the Matrix room is resolved from it. */
  readonly roomId: string;
  readonly isGroup: boolean;
  readonly isGuidance: boolean;
  readonly members: readonly { readonly type?: ActorType }[];
};

type CallEligibility = {
  readonly eligible: boolean;
  /** The resolved Matrix room, only while eligible. */
  readonly matrixRoomId: string | null;
};

const SYNCED_STATES = new Set(['PREPARED', 'SYNCING']);

const useIsSynced = (client: MatrixClient | null): boolean => SYNCED_STATES.has(useMatrixSyncState(client) ?? '');

const isBetaTester = (platformRoles: readonly RoleName[] | undefined): boolean =>
  (platformRoles ?? []).includes(RoleName.FeatureBetaTester);

/** Whether this user sees calls at all: the call controls, and the calls in the chat timeline. */
const useCallsShown = (): boolean => {
  const { platformRoles } = useCurrentUserContext();
  return isBetaTester(platformRoles) && isCallsConfigured();
};

/**
 * A call is between people: any group conversation, or a direct conversation
 * between two users. A direct conversation with a virtual contributor or any
 * other non-user actor is a chat with software, not someone to call. The
 * guidance conversation is never callable.
 */
const isCallableConversation = (conversation: CallableConversation): boolean => {
  if (conversation.isGuidance) {
    return false;
  }
  if (conversation.isGroup) {
    return true;
  }
  return conversation.members.length === 2 && conversation.members.every(member => member.type === ActorType.User);
};

/**
 * Whether call controls may show for a conversation. The Feature Beta Tester
 * role only decides what this client renders — it is not access control: any
 * room member can still start or join a call from another Matrix client.
 *
 * Nothing shows until the chat session is synced and the conversation's
 * Matrix room is resolved; a callable conversation (a group, or a direct
 * conversation with another user), a configured environment and the role are
 * required as well.
 */
const useCallEligibility = (conversation: CallableConversation | null): CallEligibility => {
  const { platformRoles } = useCurrentUserContext();
  const client = useMatrixClient();
  const isSynced = useIsSynced(client);
  const candidateRoomId =
    conversation && isCallableConversation(conversation) && isBetaTester(platformRoles) && isCallsConfigured()
      ? conversation.roomId
      : null;

  const [resolved, setResolved] = useState<{
    client: MatrixClient;
    alkemioRoomId: string;
    matrixRoomId: string | null;
  } | null>(null);

  // Looked up once the session is synced, and again each time it syncs anew: a lookup that
  // failed while the chat server was unreachable is not remembered and would otherwise never retry.
  useEffect(() => {
    if (!client || !candidateRoomId || !isSynced) {
      return;
    }
    let cancelled = false;
    void resolveMatrixRoomId(client, candidateRoomId).then(matrixRoomId => {
      if (!cancelled) {
        setResolved({ client, alkemioRoomId: candidateRoomId, matrixRoomId });
      }
    });
    return () => {
      cancelled = true;
    };
  }, [client, candidateRoomId, isSynced]);

  const matrixRoomId =
    resolved && resolved.client === client && resolved.alkemioRoomId === candidateRoomId ? resolved.matrixRoomId : null;
  const eligible = Boolean(candidateRoomId && client && isSynced && matrixRoomId);
  return { eligible, matrixRoomId: eligible ? matrixRoomId : null };
};

type KindedConversation = {
  readonly isGroup: boolean;
  readonly isGuidance: boolean;
  readonly members: readonly { readonly id: string; readonly type?: ActorType }[];
};

/**
 * A native chat member carries no actor kind; a direct conversation is callable only with another user, so the
 * members of direct conversations whose kind is unknown are looked up in the actor directory.
 */
const membersWithoutKind = (conversations: readonly KindedConversation[]): string[] =>
  conversations.flatMap(conversation =>
    conversation.isGroup || conversation.isGuidance
      ? []
      : conversation.members.flatMap(member => (member.type ? [] : [member.id]))
  );

/** The conversation with each member's kind filled from the actor directory, where the session gave none. */
const withMemberKinds = <T extends KindedConversation>(
  conversation: T,
  profiles: ReadonlyMap<string, { readonly kind?: ActorType }>
): T => ({
  ...conversation,
  members: conversation.members.map(member => {
    const kind = member.type ? undefined : profiles.get(member.id)?.kind;
    return kind ? { ...member, type: kind } : member;
  }),
});

export type { CallableConversation, CallEligibility };
export {
  isBetaTester,
  isCallableConversation,
  membersWithoutKind,
  useCallEligibility,
  useCallsShown,
  useIsSynced,
  withMemberKinds,
};
