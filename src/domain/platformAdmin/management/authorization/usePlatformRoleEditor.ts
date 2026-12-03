import { useEffect, useRef, useState } from 'react';
import type { RoleName } from '@/core/apollo/generated/graphql-schema';
import {
  useNativeConfigurationQuery,
  usePlatformRoleCandidatesQuery,
  usePlatformRoleRosterQuery,
  useSetPlatformRoleMutation,
} from '@/core/apollo/generated-v2/apollo-hooks';
import type { PlatformRoleActorFragment } from '@/core/apollo/generated-v2/graphql-schema';
import { OWN_ERROR_HANDLING } from '@/core/apollo/graphqlLinks/ownErrorHandling';
import { AVAILABLE_USERS_PAGE_SIZE } from '@/domain/access/AvailableContributors/common';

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

export function usePlatformRoleEditor(role: RoleName | undefined) {
  const { data: configuration } = useNativeConfigurationQuery();
  const platform = configuration?.config.platformId;
  const selected = role && nativeRole(role);
  const roster = usePlatformRoleRosterQuery({
    variables: { platform: platform ?? '', role: selected ?? '' },
    skip: !platform || !selected,
    fetchPolicy: 'network-only',
    notifyOnNetworkStatusChange: true,
  });
  const [write, { loading: writing }] = useSetPlatformRoleMutation({ context: OWN_ERROR_HANDLING });
  const [failedRole, setFailedRole] = useState<string>();
  const page = roster.data?.members;
  const endCursor = page?.pageInfo.hasNextPage ? (page.pageInfo.endCursor ?? undefined) : undefined;
  const cursorAttempt = useRef<string | undefined>(undefined);

  useEffect(() => {
    if (!selected || !endCursor) return;
    const attempt = `${selected}:${endCursor}`;
    if (cursorAttempt.current === attempt) return;
    cursorAttempt.current = attempt;
    let active = true;
    void roster
      .fetchMore({ variables: { after: endCursor } })
      .then(({ data }) => {
        const next = data.members.pageInfo;
        if (active && next.hasNextPage && (!next.endCursor || next.endCursor === endCursor)) {
          setFailedRole(selected);
        }
      })
      .catch(() => {
        if (active) setFailedRole(selected);
      });
    return () => {
      active = false;
    };
  }, [selected, endCursor]);

  const unavailable = Boolean(
    roster.error || (failedRole && failedRole === selected) || (page?.pageInfo.hasNextPage && !endCursor)
  );
  const complete = !!page && !page.pageInfo.hasNextPage && !unavailable;
  const holders = page?.edges.map(edge => edge.node.actor) ?? [];
  const edit = async (actor: string, held: boolean) => {
    if (!selected || !complete || roster.loading || writing) return;
    await write({ variables: { actor, role: selected, held } });
    cursorAttempt.current = undefined;
    setFailedRole(undefined);
    await roster.refetch({ after: null });
  };

  return {
    users: holders.filter(actor => actor.actorType === 'user').map(toRoleMember),
    organizations: holders.filter(actor => actor.actorType === 'organization').map(toRoleMember),
    loading: roster.loading || Boolean(role && !complete && !unavailable),
    updating: writing,
    unavailable,
    edit,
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
