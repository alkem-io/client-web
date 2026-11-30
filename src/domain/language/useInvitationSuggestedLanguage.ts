/**
 * T012 — Reads the suggested language from the user's pending invitations
 * (DL-1 — tier #2 of the offer ladder).
 *
 * Only meaningful for never-chose authenticated users (account.language == null,
 * languageOfferAnswered == false). Returns null when any condition fails, when
 * no invitation carries a suggestion, or when the query is still loading.
 *
 * This value is fed into resolveOfferLanguage() where it outranks browser
 * detection (tier #4). The caller gates the offer on full eligibility checking
 * inside resolveOfferLanguage (suggestion not in eligible → ignored per FR-018).
 *
 * Native read: Viewer.pendingInvitations[].language (V2InvitationSuggestedLanguage); upstream read
 * me.communityInvitations through UserPendingMemberships, which the native server does not serve. The server seeds the
 * invitation's language into the account itself only when the invitation is accepted (SeedInvitationLanguage), so
 * the offer is what suggests it before then.
 */

import { useV2InvitationSuggestedLanguageQuery } from '@/core/apollo/generated-v2/apollo-hooks';
import { useCurrentUserContext } from '@/domain/community/userCurrent/useCurrentUserContext';

export function useInvitationSuggestedLanguage(): string | null {
  const { isAuthenticated, userModel } = useCurrentUserContext();

  // Only relevant for never-chose authenticated users.
  const skip =
    !isAuthenticated || userModel?.settings?.language != null || userModel?.settings?.languageOfferAnswered === true;

  const { data } = useV2InvitationSuggestedLanguageQuery({
    skip,
    fetchPolicy: 'cache-first',
  });

  if (skip) return null;

  const invitations = data?.viewer.pendingInvitations;
  if (!invitations || invitations.length === 0) return null;

  // DL-7 / R-6: return the suggested language of the LATEST-CREATED invitation that carries one,
  // so the result is deterministic regardless of the server-returned array order.
  const sorted = invitations
    .filter(invitation => invitation.language)
    .slice()
    .sort((a, b) => new Date(b.createdAt).getTime() - new Date(a.createdAt).getTime()); // descending: latest first

  return sorted[0]?.language ?? null;
}
