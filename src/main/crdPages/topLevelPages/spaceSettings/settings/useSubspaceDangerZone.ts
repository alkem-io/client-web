import { useState } from 'react';
import { useSpaceSettingsDeleteGateQuery } from '@/core/apollo/generated-v2/apollo-hooks';
import type { SpaceSettingsDeleteGateQuery } from '@/core/apollo/generated-v2/graphql-schema';
import { ROUTE_HOME } from '@/domain/platform/routes/constants';

type DeleteGateSpace = Extract<NonNullable<SpaceSettingsDeleteGateQuery['node']>, { __typename?: 'Space' }>;

export type UseSubspaceDangerZoneResult = {
  canDelete: boolean;
  pendingDelete: boolean;
  onDelete: () => void;
  onDeleted: () => void;
  cancelDelete: () => void;
};

/**
 * Delete-subspace danger zone for the Settings tab (L1/L2 only).
 *
 * Mirrors the legacy MUI `SpaceAdminSettingsPage` delete block: gated on the
 * space DELETE verdict (`SpaceCan.delete`), confirms before firing, runs `deleteSpace`, and on success replaces the
 * location with the parent space — the just-deleted subspace's page no longer
 * exists, and a hard navigation clears the now-stale space/subspace contexts and
 * Apollo cache (matching the MUI behaviour).
 */
export function useSubspaceDangerZone(args: {
  spaceId: string;
  parentUrl: string;
  enabled: boolean;
}): UseSubspaceDangerZoneResult {
  const { spaceId, parentUrl, enabled } = args;
  const [pendingDeleteId, setPendingDeleteId] = useState<string>();

  const { data, error } = useSpaceSettingsDeleteGateQuery({
    variables: { id: spaceId },
    skip: !enabled || !spaceId,
  });
  if (enabled && spaceId && error) throw error;
  const space =
    data?.node?.id === spaceId && data.node.entityType === 'space' ? (data.node as DeleteGateSpace) : undefined;
  const canDelete = space?.can.delete ?? false;

  return {
    canDelete,
    pendingDelete: pendingDeleteId === spaceId,
    onDelete: () => setPendingDeleteId(spaceId),
    onDeleted: () => window.location.replace(parentUrl || ROUTE_HOME),
    cancelDelete: () => setPendingDeleteId(undefined),
  };
}
