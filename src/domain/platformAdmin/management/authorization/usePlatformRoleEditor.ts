import { useEffect, useRef, useState } from 'react';
import { AuthorizationPrivilege, type RoleName } from '@/core/apollo/generated/graphql-schema';
import {
  useNativeConfigurationQuery,
  usePlatformRoleCandidatesQuery,
  usePlatformRoleRosterQuery,
  useSetPlatformRolesMutation,
} from '@/core/apollo/generated-v2/apollo-hooks';
import type { PlatformRoleActorFragment } from '@/core/apollo/generated-v2/graphql-schema';
import { AVAILABLE_USERS_PAGE_SIZE } from '@/domain/access/AvailableContributors/common';
import { withRole } from '@/domain/spaceAdmin/SpaceAdminCommunity/native/spaceCommunityNative';

// The canonical role values correspond to the legacy UI labels in rules-vocab/correspondence.tsv.
const nativeRole = (role: RoleName) =>
  role
    .replace(/^PLATFORM_/, '')
    .toLowerCase()
    .replaceAll('_', '-');

function toRoleMember(actor: PlatformRoleActorFragment) {
  return {
    id: actor.id,
    displayName: actor.about?.displayName ?? '',
    email: 'email' in actor ? (actor.email ?? undefined) : undefined,
  };
}

export function usePlatformRoleEditor(role: RoleName | undefined, privileges: readonly AuthorizationPrivilege[]) {
  const { data: configuration } = useNativeConfigurationQuery();
  const platform = configuration?.config.platformId;
  const roster = usePlatformRoleRosterQuery({
    variables: { platform: platform ?? '' },
    skip: !platform || !role,
    fetchPolicy: 'network-only',
    notifyOnNetworkStatusChange: true,
  });
  const [write, { loading: writing }] = useSetPlatformRolesMutation();
  const [continuationError, setContinuationError] = useState<unknown>();
  const page = roster.data?.members;
  const endCursor = page?.pageInfo.hasNextPage ? (page.pageInfo.endCursor ?? undefined) : undefined;
  const cursorAttempt = useRef<string | undefined>(undefined);

  useEffect(() => {
    if (!endCursor || cursorAttempt.current === endCursor) return;
    cursorAttempt.current = endCursor;
    let active = true;
    void roster
      .fetchMore({ variables: { after: endCursor } })
      .then(({ data }) => {
        const next = data.members.pageInfo;
        if (active && next.hasNextPage && (!next.endCursor || next.endCursor === endCursor)) {
          setContinuationError(new Error('Platform role roster continuation did not advance'));
        }
      })
      .catch((error: unknown) => {
        if (active) setContinuationError(error);
      });
    return () => {
      active = false;
    };
  }, [endCursor]);

  const unavailable = Boolean(roster.error || continuationError || (page?.pageInfo.hasNextPage && !endCursor));
  const complete = !!page && !page.pageInfo.hasNextPage && !unavailable;
  // Member.roles is masked by role family. A partial list cannot be used as the replacement's base.
  const canReplace =
    privileges.includes(AuthorizationPrivilege.PlatformRoleHoldersRead) &&
    privileges.includes(AuthorizationPrivilege.FeatureRoleHoldersRead);
  const selected = role && nativeRole(role);
  const rosterRows = page?.edges.map(edge => edge.node) ?? [];
  const holders = selected ? rosterRows.filter(row => row.roles.includes(selected)).map(row => row.actor) : [];

  const writable = Boolean(selected && complete && !roster.loading && canReplace);
  const edit = async (actor: string, held: boolean) => {
    if (!selected || !writable || writing) return;
    const roles = rosterRows.find(row => row.actor.id === actor)?.roles ?? [];
    await write({ variables: { actor, roles: withRole(roles, selected, held) } });
    // The receipt identifies the actor. Fetch the published role list after the change.
    cursorAttempt.current = undefined;
    await roster.refetch({ after: null });
  };

  return {
    users: holders.filter(actor => actor.actorType === 'user').map(toRoleMember),
    organizations: holders.filter(actor => actor.actorType === 'organization').map(toRoleMember),
    loading: roster.loading || Boolean(role && !complete && !unavailable),
    updating: writing,
    unavailable,
    writable,
    edit,
    refetchRoster: () => {
      cursorAttempt.current = undefined;
      return roster.refetch({ after: null });
    },
  };
}

export function usePlatformRoleCandidates(
  type: 'user' | 'organization',
  search: string,
  holders: readonly { id: string }[],
  skip: boolean
) {
  const query = usePlatformRoleCandidatesQuery({
    variables: { type, search, first: AVAILABLE_USERS_PAGE_SIZE },
    skip,
    notifyOnNetworkStatusChange: true,
  });
  const [failedCursor, setFailedCursor] = useState<string>();
  const page = query.data?.actors;
  const entries = page?.edges.map(edge => toRoleMember(edge.node)) ?? [];
  const cursor = page?.pageInfo.hasNextPage ? page.pageInfo.endCursor : undefined;
  return {
    available: entries.filter(actor => !holders.some(holder => holder.id === actor.id)),
    hasMore: Boolean(cursor),
    loading: query.loading,
    unavailable: Boolean(query.error || (cursor && cursor === failedCursor)),
    loadMore: () => {
      if (cursor && !query.loading) {
        setFailedCursor(undefined);
        void query.fetchMore({ variables: { after: cursor } }).catch(() => setFailedCursor(cursor));
      }
    },
  };
}
