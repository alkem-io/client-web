import type { ApolloError } from '@apollo/client';
import { useState } from 'react';
import {
  trackGuestAccessToggleAttempt,
  trackGuestAccessToggleFailure,
  trackGuestAccessToggleSuccess,
} from '@/core/analytics/events/collaborationGuestAccess';
import { AuthorizationPrivilege } from '@/core/apollo/generated/graphql-schema';
import {
  useCreateWhiteboardGuestOfferMutation,
  useRevokeWhiteboardGuestOfferMutation,
  useWhiteboardGuestOffersQuery,
} from '@/core/apollo/generated-v2/apollo-hooks';
import { useApolloErrorHandler } from '@/core/apollo/hooks/useApolloErrorHandler';
import buildGuestShareUrl from '../utils/buildGuestShareUrl';

export interface UseWhiteboardGuestAccessOptions {
  whiteboard?: {
    id?: string;
    nameID?: string;
    authorization?: {
      id?: string;
      myPrivileges?: AuthorizationPrivilege[] | null;
    } | null;
  } | null;
  guestShareUrl?: string;
}

export interface UseWhiteboardGuestAccessResult {
  enabled: boolean;
  canToggle: boolean;
  isUpdating: boolean;
  guestLink?: string;
  hasError: boolean;
  onToggle: (nextState: boolean) => Promise<void>;
  resetError: () => void;
}

const PUBLIC_SHARE_PRIVILEGE =
  (AuthorizationPrivilege as Record<string, AuthorizationPrivilege | undefined>).PublicShare ??
  ('PUBLIC_SHARE' as AuthorizationPrivilege);

/**
 * The legacy guest-contributions switch over WP-OFF1 offers (FC-OFFER-LINKS, L081): on while the whiteboard has a live
 * offer; switching on issues one, switching off revokes them all. The server returns an offer's token only when it
 * issues it, so the guest link, `<guest share URL>#offer=<token>`, is known right after issuing.
 */
const useWhiteboardGuestAccess = ({ whiteboard, guestShareUrl }: UseWhiteboardGuestAccessOptions) => {
  const [hasError, setHasError] = useState(false);
  const [offerToken, setOfferToken] = useState<string>();
  const handleApolloError = useApolloErrorHandler();
  const whiteboardId = whiteboard?.id;
  const canToggle = Boolean(whiteboard?.authorization?.myPrivileges?.includes(PUBLIC_SHARE_PRIVILEGE) ?? false);

  const { data, refetch } = useWhiteboardGuestOffersQuery({
    variables: { id: whiteboardId ?? '' },
    skip: !whiteboardId || !canToggle,
  });
  const offers = data?.node && 'offers' in data.node ? data.node.offers : [];
  const [createOffer, { loading: creating }] = useCreateWhiteboardGuestOfferMutation();
  const [revokeOffer, { loading: revoking }] = useRevokeWhiteboardGuestOfferMutation();

  const shareUrl = guestShareUrl ?? buildGuestShareUrl(whiteboardId ?? whiteboard?.nameID ?? undefined);
  const guestLink = offerToken && shareUrl ? `${shareUrl}#offer=${offerToken}` : undefined;

  const onToggle = async (nextState: boolean) => {
    if (!whiteboardId || !canToggle) {
      return;
    }

    setHasError(false);
    trackGuestAccessToggleAttempt({ whiteboardId, nextState });

    try {
      if (nextState) {
        const { data: created } = await createOffer({ variables: { target: whiteboardId } });
        setOfferToken(created?.createOffer.offerToken ?? undefined);
      } else {
        for (const offer of offers) await revokeOffer({ variables: { id: offer.id } });
        setOfferToken(undefined);
      }
      await refetch();
      trackGuestAccessToggleSuccess({ whiteboardId, nextState });
    } catch (error) {
      // A failed request is reported once, with the server's reason (#10654), by the error handler (the native client
      // has no global error link); the inline error is for an answer that reports no success.
      handleApolloError(error as ApolloError);
      trackGuestAccessToggleFailure({
        whiteboardId,
        nextState,
        reason: error instanceof Error ? error.message : undefined,
      });
      throw error;
    }
  };

  const resetError = () => setHasError(false);

  return {
    enabled: offers.length > 0,
    canToggle,
    isUpdating: creating || revoking,
    guestLink,
    hasError,
    onToggle,
    resetError,
  } satisfies UseWhiteboardGuestAccessResult;
};

export default useWhiteboardGuestAccess;
