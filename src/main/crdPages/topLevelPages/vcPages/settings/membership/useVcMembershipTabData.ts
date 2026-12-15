import type { ApolloError } from '@apollo/client';
import { useState } from 'react';
import { useTranslation } from 'react-i18next';
import {
  useRemoveVcCommunityMembershipMutation,
  useV2RespondToRequestMutation,
  useV2VcMembershipsQuery,
} from '@/core/apollo/generated-v2/apollo-hooks';
import { useApolloErrorHandler } from '@/core/apollo/hooks/useApolloErrorHandler';
import { useNotification } from '@/core/ui/notifications/useNotification';
import { mapVcMembershipsToRows, mapVcPendingInvitationsToRows } from './vcMembershipMapper';

type PendingLeave = {
  membershipId: string;
  spaceId: string;
  displayName: string;
  type: 'space' | 'subspace';
};

type PendingAccept = {
  invitationId: string;
  spaceDisplayName: string;
  welcomeMessage: string | null;
};

export const useVcMembershipTabData = (vcId: string | undefined) => {
  const { data, error, loading, refetch } = useV2VcMembershipsQuery({ variables: { id: vcId ?? '' }, skip: !vcId });
  const handleError = useApolloErrorHandler();
  const { t } = useTranslation('crd-contributorSettings');
  const notify = useNotification();
  const [leave] = useRemoveVcCommunityMembershipMutation();
  const [respondToRequest] = useV2RespondToRequestMutation();
  const memberships = mapVcMembershipsToRows(data);
  const pendingInvitations = mapVcPendingInvitationsToRows(data, vcId);

  const [pendingLeave, setPendingLeave] = useState<PendingLeave | null>(null);
  const [pendingAccept, setPendingAccept] = useState<PendingAccept | null>(null);

  const onRequestLeave = (membershipId: string) => {
    const row = memberships.find(r => r.id === membershipId);
    if (!row) return;
    setPendingLeave({
      membershipId,
      spaceId: row.spaceId,
      displayName: row.displayName || row.spaceId,
      type: row.type,
    });
  };

  const onCancelLeave = () => setPendingLeave(null);

  const onConfirmLeave = async () => {
    const pending = pendingLeave;
    if (!pending || !vcId) return;
    try {
      await leave({ variables: { space: pending.spaceId, actor: vcId } });
      setPendingLeave(null);
      await refetch();
    } catch (error) {
      handleError(error as ApolloError);
    }
  };

  const onRequestAccept = (invitationId: string) => {
    const row = pendingInvitations.find(r => r.id === invitationId);
    if (!row?.canAccept) return;
    setPendingAccept({
      invitationId,
      spaceDisplayName: row.spaceDisplayName,
      welcomeMessage: row.welcomeMessage ?? null,
    });
  };

  const onCancelAccept = () => setPendingAccept(null);

  const onConfirmAccept = async () => {
    const pending = pendingAccept;
    if (!pending) return;
    if (!pendingInvitations.some(row => row.id === pending.invitationId && row.canAccept)) {
      setPendingAccept(null);
      notify(t('vc.membership.invitationNoLongerAvailable'), 'warning');
      return;
    }
    try {
      await respondToRequest({ variables: { event: 'ACCEPT', id: pending.invitationId } });
      notify(t('vc.membership.accepted'), 'success');
      setPendingAccept(null);
      await refetch();
    } catch (error) {
      handleError(error as ApolloError);
    }
  };

  const onRequestDecline = async (invitationId: string) => {
    if (!pendingInvitations.some(row => row.id === invitationId && row.canDecline)) return;
    try {
      await respondToRequest({ variables: { event: 'REJECT', id: invitationId } });
      await refetch();
    } catch (error) {
      handleError(error as ApolloError);
    }
  };

  return {
    error,
    loading,
    memberships,
    pendingInvitations,
    onRequestLeave,
    onRequestAccept,
    onRequestDecline,
    leaveConfirm: {
      pendingId: pendingLeave?.membershipId ?? null,
      pendingDisplayName: pendingLeave?.displayName ?? null,
      pendingType: pendingLeave?.type ?? null,
      onConfirm: onConfirmLeave,
      onCancel: onCancelLeave,
    },
    acceptConfirm: {
      pendingId: pendingAccept?.invitationId ?? null,
      pendingSpaceName: pendingAccept?.spaceDisplayName ?? null,
      pendingWelcomeMessage: pendingAccept?.welcomeMessage ?? null,
      onConfirm: onConfirmAccept,
      onCancel: onCancelAccept,
    },
  };
};

export default useVcMembershipTabData;
