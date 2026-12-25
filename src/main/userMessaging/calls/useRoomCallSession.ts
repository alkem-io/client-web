import { useEffect, useState } from 'react';
import { useMatrixClient } from '@/core/matrix/activeClient';
import { useCallOverlay } from './callOverlayStore';
import { isThisDevice, type MembershipLike, watchLiveMemberships } from './matrixRtc';

type RoomCallSession = {
  /** Distinct users with at least one unexpired membership — people, not devices. */
  readonly participants: string[];
  readonly participantCount: number;
  /** The earliest creation time among the live memberships, in ms (server clock); none while no call runs. */
  readonly startedTs?: number;
  /**
   * This browser's chat device is in the call. Every tab of a browser shares
   * that one device, so this holds in all of them, whichever tab joined.
   */
  readonly isJoinedOnThisDevice: boolean;
  /** This tab hosts the call of this room, and the device is in it. */
  readonly isJoinedHere: boolean;
};

type MembershipView = Omit<RoomCallSession, 'isJoinedHere'>;

const NO_CALL: MembershipView = { participants: [], participantCount: 0, isJoinedOnThisDevice: false };

const summarize = (live: MembershipLike[], userId: string | null, deviceId: string | null): MembershipView => {
  const participants = [...new Set(live.flatMap(membership => (membership.sender ? [membership.sender] : [])))];
  return {
    participants,
    participantCount: participants.length,
    startedTs: live.length > 0 ? Math.min(...live.map(membership => membership.createdTs())) : undefined,
    isJoinedOnThisDevice: live.some(membership => isThisDevice(membership, userId, deviceId)),
  };
};

const sameView = (a: MembershipView, b: MembershipView): boolean =>
  a.isJoinedOnThisDevice === b.isJoinedOnThisDevice &&
  a.startedTs === b.startedTs &&
  a.participants.join('\n') === b.participants.join('\n');

/**
 * The call running in one Matrix room, as the chat SDK tracks it. Expired
 * memberships (a participant whose device vanished without leaving) are never
 * counted, and the view re-evaluates when the nearest one expires, so a
 * crashed participant drops out without waiting for another sync.
 */
const useRoomCallSession = (matrixRoomId: string | null): RoomCallSession => {
  const client = useMatrixClient();
  const overlay = useCallOverlay();
  const [view, setView] = useState<MembershipView>(NO_CALL);

  useEffect(() => {
    if (!client || !matrixRoomId) {
      setView(NO_CALL);
      return;
    }
    return watchLiveMemberships(client, [matrixRoomId], live => {
      const summary = summarize(live.get(matrixRoomId) ?? [], client.getUserId(), client.getDeviceId());
      setView(previous => (sameView(previous, summary) ? previous : summary));
    });
  }, [client, matrixRoomId]);

  const hostedHere = matrixRoomId !== null && overlay?.matrixRoomId === matrixRoomId;
  return { ...view, isJoinedHere: hostedHere && view.isJoinedOnThisDevice };
};

export type { RoomCallSession };
export { useRoomCallSession };
