import { type ApolloError, type DefaultContext, useApolloClient } from '@apollo/client';
import {
  refetchV2DashboardFeedSpacesQuery,
  refetchV2DashboardMembershipProbeQuery,
  refetchV2PendingMembershipsQuery,
  useV2RespondToRequestMutation,
} from '@/core/apollo/generated-v2/apollo-hooks';
import type { V2RespondToRequestMutation } from '@/core/apollo/generated-v2/graphql-schema';
import { useApolloErrorHandler } from '@/core/apollo/hooks/useApolloErrorHandler';
import { dropCachedQueries } from '@/core/apollo/utils/dropCachedQueries';
import useLoadingState from '@/domain/shared/utils/useLoadingState';
import { InvitationEvent } from './InvitationApplicationConstants';

type RespondedRequest = V2RespondToRequestMutation['respondToRequest']['request'];

interface UseInvitationActionsParams {
  onUpdate?: () => void;
  onAccept?: (spaceUrl: string, request: RespondedRequest) => void;
  onReject?: () => void;
  /** The space whose page answers the invitation: its active reads are refetched after an accept (new verdicts). */
  spaceId?: string;
  /** Apollo link context for accept and reject, e.g. `OWN_ERROR_HANDLING` for a caller that shows its own failure. */
  mutationContext?: DefaultContext;
}

type UseInvitationActionsReturn = {
  updating: boolean;
  // Both return the underlying promise, which REJECTS when the mutation fails. The failure is shown here through
  // useApolloErrorHandler (the native client has no global error link) unless the caller passes
  // `mutationContext: OWN_ERROR_HANDLING` and surfaces it itself by awaiting and catching it.
  acceptInvitation: (invitationId: string, spaceUrl: string) => Promise<void>;
  accepting: boolean;
  rejectInvitation: (invitationId: string) => Promise<void>;
  rejecting: boolean;
};

/**
 * Accept / decline an invitation through Mutation.respondToRequest(id, event) (screens-dispositions.tsv:10977): the
 * events are the membership_request:invitation lifecycle rows ACCEPT and REJECT (H-community-roles-2, B2.6), the same
 * names as the legacy invitation events. Answering changes the viewer's pending requests and, on accept, their
 * memberships, so the native reads of both are refetched.
 */
const useInvitationActions = ({
  onUpdate,
  onAccept,
  onReject,
  spaceId,
  mutationContext,
}: UseInvitationActionsParams): UseInvitationActionsReturn => {
  const client = useApolloClient();
  const [respondToRequest] = useV2RespondToRequestMutation();
  const handleError = useApolloErrorHandler();
  const ownErrorHandling = mutationContext?.skipGlobalErrorHandler === true;

  const [respond, isResponding] = useLoadingState(async (id: string, event: InvitationEvent) => {
    try {
      const accepting = event === InvitationEvent.ACCEPT;
      const { data } = await respondToRequest({
        variables: { id, event },
        context: mutationContext,
        refetchQueries: [
          refetchV2PendingMembershipsQuery(),
          ...(accepting ? [refetchV2DashboardMembershipProbeQuery(), refetchV2DashboardFeedSpacesQuery()] : []),
        ],
      });
      // Membership changes verdicts across many reads (upstream #10611): every accept drops what is cached, so nothing
      // stale is served later, and refetches the reads on screen, which keep their data until their refetch lands.
      if (accepting) {
        // A failed refetch never turns the committed accept into an error; the answering space page still waits for
        // its new verdicts.
        const refetched = Promise.resolve(
          client.refetchQueries({ include: 'active', updateCache: dropCachedQueries })
        ).catch(() => undefined);
        if (spaceId) await refetched;
      }
      onUpdate?.();
      return data?.respondToRequest.request;
    } catch (error) {
      if (!ownErrorHandling) handleError(error as ApolloError);
      throw error;
    }
  });

  const [acceptInvitation, isAccepting] = useLoadingState(async (invitationId: string, spaceUrl: string) => {
    const request = await respond(invitationId, InvitationEvent.ACCEPT);
    onAccept?.(spaceUrl, request);
  });

  const [rejectInvitation, isRejecting] = useLoadingState(async (invitationId: string) => {
    await respond(invitationId, InvitationEvent.REJECT);
    onReject?.();
  });

  return {
    updating: isResponding,
    acceptInvitation,
    accepting: isAccepting,
    rejectInvitation,
    rejecting: isRejecting,
  };
};

export default useInvitationActions;
