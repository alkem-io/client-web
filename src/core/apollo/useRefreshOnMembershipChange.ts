import { useApolloClient } from '@apollo/client';
import { useEffect } from 'react';
import { V2MembershipSnapshotDocument } from '@/core/apollo/generated-v2/apollo-hooks';
import type { V2MembershipSnapshotQuery } from '@/core/apollo/generated-v2/graphql-schema';
import { OWN_ERROR_HANDLING } from '@/core/apollo/graphqlLinks/ownErrorHandling';
import { dropCachedQueries } from '@/core/apollo/utils/dropCachedQueries';
import { useCurrentUserContext } from '@/domain/community/userCurrent/useCurrentUserContext';

const CHECK_THROTTLE_MS = 5_000;

const membershipState = ({ viewer }: V2MembershipSnapshotQuery): string => {
  const { actor, pendingInvitations } = viewer;
  const memberships = actor && 'memberships' in actor ? actor.memberships : [];
  return JSON.stringify([
    memberships.map(membership => `${membership.space.id}:${[...membership.roles].sort().join(',')}`).sort(),
    pendingInvitations.map(invitation => invitation.id).sort(),
  ]);
};

/** Bring active reads up to date if memberships or invitations changed while the page was in the background. */
export const useRefreshOnMembershipChange = (): void => {
  const client = useApolloClient();
  const { isAuthenticated } = useCurrentUserContext();

  useEffect(() => {
    if (!isAuthenticated) return;

    let known: string | undefined;
    let lastCheckAt = 0;
    const handleVisibilityChange = async () => {
      // Reuse a dashboard and badge snapshot if they have already populated the cache.
      if (known === undefined) {
        const cached = client.readQuery<V2MembershipSnapshotQuery>({ query: V2MembershipSnapshotDocument });
        if (cached) known = membershipState(cached);
      }
      if (document.visibilityState !== 'visible') return;
      const now = Date.now();
      if (now - lastCheckAt < CHECK_THROTTLE_MS) return;
      lastCheckAt = now;
      try {
        const { data } = await client.query<V2MembershipSnapshotQuery>({
          query: V2MembershipSnapshotDocument,
          // A roles-and-IDs snapshot must not overwrite dashboard cards in the live cache.
          fetchPolicy: 'no-cache',
          context: OWN_ERROR_HANDLING,
        });
        const current = membershipState(data);
        if (current !== known) {
          await client.refetchQueries({
            include: 'active',
            updateCache: dropCachedQueries,
            onQueryUpdated: query => query.options.fetchPolicy !== 'cache-only',
          });
        }
        // Keep the last successfully applied snapshot even when the refresh evicts Apollo data.
        known = current;
      } catch {
        // The next foreground retries a failed check or refresh.
      }
    };

    document.addEventListener('visibilitychange', handleVisibilityChange);
    return () => document.removeEventListener('visibilitychange', handleVisibilityChange);
  }, [client, isAuthenticated]);
};
