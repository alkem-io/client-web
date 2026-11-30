import { useEffect, useState } from 'react';
import { useSelectionMembersQuery } from '@/core/apollo/generated-v2/apollo-hooks';
import type { ContributorSelectorInvitee } from '@/crd/forms/ContributorSelector';
import type { ContributorTypeId } from '@/crd/forms/callout/types';
import { aboutImage } from '@/domain/common/visual/v2/aboutImage';
import { MEMBERS_FIRST } from '@/domain/space/hooks/useSpacePage';
import { ACTOR_TYPE, SPACE_ROLE } from '@/domain/spaceAdmin/SpaceAdminCommunity/native/spaceCommunityNative';

/** A candidate entry in the picker. */
export type SelectionCandidate = {
  id: string;
  displayName: string;
  avatarUrl?: string;
  kind: 'user' | 'organization' | 'virtualContributor';
};

type UseSelectionCandidatesOptions = {
  spaceId: string | undefined;
  /**
   * Contributor types currently configured on the callout.
   * `candidates` = these types ∩ SELECTABLE_KINDS, so the picker can never
   * offer a kind the callout would not render (084 FR-002 / INV-OFFER).
   * The eligibility map used by `resolveChips` always covers all three types
   * (FR-011: type-membership is a read-time concern, not an eligibility gate).
   */
  contributorTypes: ContributorTypeId[];
  /** Skip all fetching (e.g. when the form is closed or the mode is 'auto'). */
  skip?: boolean;
};

type UseSelectionCandidatesResult = {
  candidates: SelectionCandidate[];
  loading: boolean;
  /**
   * An errored query must be distinguishable from a resolved empty one: a
   * consumer that destructures only `{ data, loading }` reads a failure as "this
   * space has no members", and a consumer that strips a stored selection against
   * `candidates` then deletes all of it. Mirrors `useAccountSpaceCandidates`,
   * which surfaces it for the same reason on the spaces side (088).
   */
  error: Error | undefined;
  /**
   * Given the currently-saved `selectedIds` array, return the chip entries
   * for the picker.  Ids still present in the all-types membership set are
   * returned as `eligible: true`; ids that can no longer be found (member
   * left, entity deleted) are returned as `eligible: false` so the UI can
   * show the "no longer available" chip state and omit them on submit.
   *
   * Note: eligibility is checked against the full all-types membership set,
   * not just the callout's configured contributor types (FR-011).
   */
  resolveChips: (selectedIds: string[]) => ContributorSelectorInvitee[];
  /**
   * Imperatively re-fetches the membership data.  Call this on save failure
   * (concurrent-churn recovery) so a departed member is removed from the
   * candidate set and the next eligibility strip in saveEdit can succeed.
   */
  refetch: () => void;
};

const COMMUNITY_ROLES: readonly string[] = [SPACE_ROLE.Admin, SPACE_ROLE.Lead, SPACE_ROLE.Member];
const ACTOR_KINDS = {
  [ACTOR_TYPE.User]: 'user',
  [ACTOR_TYPE.Organization]: 'organization',
  [ACTOR_TYPE.VirtualContributor]: 'virtualContributor',
} as const;

export function useSelectionCandidates({
  spaceId,
  contributorTypes,
  skip = false,
}: UseSelectionCandidatesOptions): UseSelectionCandidatesResult {
  const {
    data,
    loading,
    error: firstPageError,
    fetchMore,
    refetch: refetchMembers,
  } = useSelectionMembersQuery({
    variables: { space: spaceId ?? '', first: MEMBERS_FIRST },
    skip: skip || !spaceId,
    notifyOnNetworkStatusChange: true,
    refetchWritePolicy: 'overwrite',
  });
  const connection = skip ? undefined : data?.members;
  const nextCursor = connection?.pageInfo.hasNextPage ? (connection.pageInfo.endCursor ?? '') : undefined;
  const [failedPage, setFailedPage] = useState<{ space: string; error: Error }>();
  const error = firstPageError ?? (failedPage?.space === spaceId ? failedPage?.error : undefined);

  useEffect(() => {
    if (!spaceId || nextCursor === undefined || skip || error) return;
    let cancelled = false;
    const fail = (failure: Error) => {
      if (!cancelled) setFailedPage({ space: spaceId, error: failure });
    };
    if (!nextCursor) {
      fail(new Error('Members continuation is missing its cursor'));
      return;
    }
    void fetchMore({ variables: { after: nextCursor } })
      .then(({ data: page }) => {
        const { hasNextPage, endCursor } = page.members.pageInfo;
        if (hasNextPage && (!endCursor || endCursor === nextCursor)) {
          fail(new Error('Members continuation did not advance its cursor'));
        }
      })
      .catch(fail);
    return () => {
      cancelled = true;
    };
  }, [spaceId, nextCursor, skip, error, fetchMore]);

  const allMembersById = new Map<string, SelectionCandidate>();
  const users: SelectionCandidate[] = [];
  const organizations: SelectionCandidate[] = [];
  for (const {
    node: { roles, actor },
  } of connection?.edges ?? []) {
    const kind = ACTOR_KINDS[actor.actorType as keyof typeof ACTOR_KINDS];
    if (!kind || !roles.some(role => COMMUNITY_ROLES.includes(role)) || allMembersById.has(actor.id)) continue;
    const candidate = {
      id: actor.id,
      displayName: actor.about?.displayName ?? '',
      avatarUrl: aboutImage(actor.about, 'avatar')?.uri,
      kind,
    };
    allMembersById.set(actor.id, candidate);
    if (kind === 'user') users.push(candidate);
    if (kind === 'organization') organizations.push(candidate);
  }
  const candidates = [...users, ...organizations].filter(candidate => contributorTypes.includes(candidate.kind));

  // resolveChips uses the full all-types map so that an id belonging to a
  // still-valid community member is never marked ineligible just because its
  // contributor type is not currently included in the callout's type config.
  const resolveChips = (selectedIds: string[]): ContributorSelectorInvitee[] => {
    return selectedIds.map(id => {
      const found = allMembersById.get(id);
      if (found) {
        if (found.kind === 'user') {
          return {
            kind: 'user' as const,
            userId: found.id,
            displayName: found.displayName,
            avatarUrl: found.avatarUrl,
            eligible: true,
          };
        }
        if (found.kind === 'organization') {
          return {
            kind: 'organization' as const,
            id: found.id,
            displayName: found.displayName,
            avatarUrl: found.avatarUrl,
            eligible: true,
          };
        }
        // virtualContributor
        return {
          kind: 'virtualContributor' as const,
          id: found.id,
          displayName: found.displayName,
          avatarUrl: found.avatarUrl,
          eligible: true,
        };
      }
      // Stale entry — no longer in the authorized set.  Surface as ineligible
      // so the admin can remove it before saving (US1-AS6, stale-entry omission).
      // We don't know the kind of a stale id, so we surface it as a virtual-
      // contributor chip (it has no email field so it won't be added to the
      // email-invite path) — the display name is "…" and the ineligible indicator
      // is the only visible signal.
      return {
        kind: 'virtualContributor' as const,
        id,
        displayName: id,
        eligible: false,
      };
    });
  };

  const refetch = () => {
    void refetchMembers()
      .then(() => setFailedPage(undefined))
      .catch((failure: Error) => {
        if (spaceId) setFailedPage({ space: spaceId, error: failure });
      });
  };

  return { candidates, loading: loading || (nextCursor !== undefined && !error), error, resolveChips, refetch };
}

/**
 * Omit ineligible (stale) ids from a `selectedIds` list before submit.
 * A stale entry has `eligible === false`; it must not be sent to the server
 * because the server strictly rejects out-of-scope ids.
 */
export function omitIneligibleIds(selectedIds: string[], chips: ContributorSelectorInvitee[]): string[] {
  const ineligibleSet = new Set<string>();
  for (const c of chips) {
    if (c.kind === 'email') continue;
    if (c.eligible !== false) continue;
    if (c.kind === 'user') {
      ineligibleSet.add(c.userId);
    } else {
      ineligibleSet.add(c.id);
    }
  }
  return selectedIds.filter(id => !ineligibleSet.has(id));
}
