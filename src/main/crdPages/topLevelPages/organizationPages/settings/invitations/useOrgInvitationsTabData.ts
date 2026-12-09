import { useState } from 'react';
import { useV2PendingMembershipsQuery } from '@/core/apollo/generated-v2/apollo-hooks';
import { useOrgInvitationResponse } from '../../publicProfile/useOrgInvitationResponse';
import { mapOrgInvitations } from './orgInvitationsMapper';

type PendingAction = {
  invitationId: string;
  spaceDisplayName: string;
};

export const useOrgInvitationsTabData = (organizationId: string | undefined) => {
  const { data, loading, error } = useV2PendingMembershipsQuery({ skip: !organizationId });
  const [pendingAccept, setPendingAccept] = useState<PendingAction | null>(null);
  const [pendingDecline, setPendingDecline] = useState<PendingAction | null>(null);
  const response = useOrgInvitationResponse(() => {
    setPendingAccept(null);
    setPendingDecline(null);
  });

  const rows = mapOrgInvitations(data, organizationId);

  const onRequestAccept = (invitationId: string) => {
    const row = rows.find(r => r.id === invitationId);
    if (!row?.canAccept) return;
    setPendingAccept({ invitationId, spaceDisplayName: row.spaceDisplayName });
  };

  const onCancelAccept = () => setPendingAccept(null);

  const onConfirmAccept = async () => {
    if (pendingAccept && rows.some(row => row.id === pendingAccept.invitationId && row.canAccept)) {
      await response.onAccept(pendingAccept.invitationId);
    }
    setPendingAccept(null);
  };

  const onRequestDecline = (invitationId: string) => {
    const row = rows.find(r => r.id === invitationId);
    if (!row?.canDecline) return;
    setPendingDecline({ invitationId, spaceDisplayName: row.spaceDisplayName });
  };

  const onCancelDecline = () => setPendingDecline(null);

  const onConfirmDecline = async () => {
    if (pendingDecline && rows.some(row => row.id === pendingDecline.invitationId && row.canDecline)) {
      await response.onDecline(pendingDecline.invitationId);
    }
    setPendingDecline(null);
  };

  return {
    loading,
    error,
    rows,
    onRequestAccept,
    onRequestDecline,
    accepting: response.accepting,
    rejecting: response.declining,
    acceptConfirm: {
      pendingId: pendingAccept?.invitationId ?? null,
      pendingSpaceName: pendingAccept?.spaceDisplayName ?? null,
      onConfirm: () => void onConfirmAccept(),
      onCancel: onCancelAccept,
    },
    declineConfirm: {
      pendingId: pendingDecline?.invitationId ?? null,
      pendingSpaceName: pendingDecline?.spaceDisplayName ?? null,
      onConfirm: () => void onConfirmDecline(),
      onCancel: onCancelDecline,
    },
  };
};

export default useOrgInvitationsTabData;
