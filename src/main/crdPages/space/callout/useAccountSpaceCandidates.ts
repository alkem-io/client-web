import { useEffect, useState } from 'react';
import type { SpaceLevel } from '@/core/apollo/generated/graphql-schema';
import { useNativeAccountSpaceCandidatesQuery } from '@/core/apollo/generated-v2/apollo-hooks';
import { shellSpaceLevel } from '@/domain/space/context/spacePageShellMapper';

/**
 * Joins a path into the sort key. A unit separator cannot occur in a display
 * name, so "Alpha" sorts immediately before "Alpha › Beta" and a branch stays
 * together.
 */
const PATH_SEPARATOR = '\u001f';

/** A readable ancestor of a candidate, as the path sub-line renders it. */
/** L0 -> L1 -> L2: a Space has at most two ancestors. */
const MAX_SPACE_ANCESTORS = 2;

type AccountSpaceAncestor = {
  id: string;
  displayName: string;
};

type AccountSpaceCandidate = {
  id: string;
  displayName: string;
  /** L0 / L1 / L2 — the picker maps it to a label; this hook has no translator. */
  level: SpaceLevel;
  /**
   * The chain of READABLE ancestors, outermost first. Truncated to the readable
   * prefix when an ancestor is absent from the response: a hidden ancestor is
   * never replaced by a placeholder, because the placeholder would itself
   * disclose that it exists (contract S3).
   */
  ancestorPath: AccountSpaceAncestor[];
  /** The space the callout is hosted on — present, labelled, and selectable. */
  isHost: boolean;
  /** A descendant of the host space. False for the host's own row (spec FR-012b). */
  inHostTree: boolean;
  /** Another candidate carries the same display name (drives the chip context, FR-022). */
  hasNameClash: boolean;
};

type UseAccountSpaceCandidatesOptions = {
  hostSpaceId: string | undefined;
  /** Skip the fetch entirely (dialog closed, another framing chip, non-admin editor). */
  skip?: boolean;
};

export type UseAccountSpaceCandidatesResult = {
  /**
   * The candidate set, already ordered by ancestor path then display name
   * (FR-024): the picker renders an empty query as this whole list, in this
   * order, and must not re-sort it.
   */
  candidates: AccountSpaceCandidate[];
  loading: boolean;
  /**
   * An errored query must be distinguishable from a resolved empty one: a
   * consumer that destructures only `{ data, loading }` reads a failure as "this
   * account has no spaces" (FR-015/FR-026).
   */
  error: Error | undefined;
  /**
   * Re-run the query. The save-failure path calls it so a rejected id loses its
   * candidate entry and renders as the unnamed "no longer available" chip, which
   * the admin removes with one explicit act before re-saving. It is NOT automatic
   * recovery: 025's client-side strip is deleted (FR-014, residual R-I).
   */
  refetch: () => void;
};

const sortKey = (candidate: AccountSpaceCandidate): string =>
  [...candidate.ancestorPath.map(ancestor => ancestor.displayName), candidate.displayName].join(PATH_SEPARATOR);

/** The host space identifies both the server-authorized account scope and the picker row (L172). */
export function useAccountSpaceCandidates({
  hostSpaceId,
  skip = false,
}: UseAccountSpaceCandidatesOptions): UseAccountSpaceCandidatesResult {
  const enabled = !skip && !!hostSpaceId;
  const {
    data,
    loading,
    error: firstPageError,
    fetchMore,
    refetch,
  } = useNativeAccountSpaceCandidatesQuery({
    variables: { hostSpaceId: hostSpaceId ?? '' },
    skip: !enabled,
    notifyOnNetworkStatusChange: true,
    refetchWritePolicy: 'overwrite',
  });
  const connection = enabled ? data?.spaces : undefined;
  const after = connection?.pageInfo.hasNextPage ? (connection.pageInfo.endCursor ?? '') : undefined;
  const [failedPage, setFailedPage] = useState<{ host: string; error: Error }>();
  const error = enabled
    ? (firstPageError ?? (failedPage?.host === hostSpaceId ? failedPage?.error : undefined))
    : undefined;

  useEffect(() => {
    if (!enabled || !hostSpaceId) {
      setFailedPage(undefined);
      return;
    }
    if (after === undefined || error) return;
    let cancelled = false;
    const fail = (failure: Error) => {
      if (!cancelled) setFailedPage({ host: hostSpaceId, error: failure });
    };
    if (!after) {
      fail(new Error('Space candidates continuation is missing its cursor'));
      return;
    }
    void fetchMore({ variables: { after } })
      .then(({ data: page }) => {
        const { hasNextPage, endCursor } = page.spaces.pageInfo;
        if (hasNextPage && (!endCursor || endCursor === after)) {
          fail(new Error('Space candidates continuation did not advance its cursor'));
        }
      })
      .catch(fail);
    return () => {
      cancelled = true;
    };
  }, [enabled, hostSpaceId, after, error, fetchMore]);

  const fetched = (after === undefined ? (connection?.edges ?? []) : []).map(({ node }) => ({
    id: node.id,
    displayName: node.about.displayName ?? '',
    level: shellSpaceLevel(node.depth),
    parentSpaceID: node.parent?.id,
  }));
  const fetchedById = new Map(fetched.map(space => [space.id, space]));

  const nameCounts = new Map<string, number>();
  for (const space of fetched) {
    nameCounts.set(space.displayName, (nameCounts.get(space.displayName) ?? 0) + 1);
  }

  const candidates = fetched
    .map(space => {
      // Walk up from this candidate, outermost ancestor first. Every descendant
      // of the host is in the response — space UPDATE grants READ with
      // `cascade: true` and cascading rules are copied into every child policy —
      // so the only gap the walk can hit is an ancestor outside the host's tree.
      // Bounded by the platform's own shape, not by a visited set: a Space tree
      // is L0/L1/L2, so a candidate has AT MOST two ancestors and a correct
      // walk never takes a third step. Writing that invariant into the loop is
      // the more faithful expression of the domain, and termination follows from
      // it — an unbounded `while (parentId)` over a self-referencing or cyclic
      // `parentSpaceID` would spin forever and freeze the render thread. Note
      // this is a limit, not a guard against an unproven producer: no cycle is
      // reachable through the supported topology, and nothing here pretends one
      // is (workspace CLAUDE.md, hardening gate).
      const ancestorPath: AccountSpaceAncestor[] = [];
      let parentId = space.parentSpaceID;
      for (let step = 0; step < MAX_SPACE_ANCESTORS && parentId; step++) {
        const parent = fetchedById.get(parentId);
        if (!parent) break;
        ancestorPath.unshift({ id: parent.id, displayName: parent.displayName });
        parentId = parent.parentSpaceID;
      }

      return {
        id: space.id,
        displayName: space.displayName,
        level: space.level,
        ancestorPath,
        isHost: space.id === hostSpaceId,
        inHostTree: ancestorPath.some(ancestor => ancestor.id === hostSpaceId),
        hasNameClash: (nameCounts.get(space.displayName) ?? 0) > 1,
      };
    })
    .sort((a, b) => sortKey(a).localeCompare(sortKey(b)));

  return {
    candidates,
    loading: loading || (after !== undefined && !error),
    error,
    refetch: () => {
      if (!enabled || !hostSpaceId) return;
      void refetch()
        .then(() => setFailedPage(undefined))
        .catch((failure: Error) => {
          setFailedPage({ host: hostSpaceId, error: failure });
        });
    },
  };
}
