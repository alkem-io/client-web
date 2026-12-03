import { useState } from 'react';
import {
  useV2AssistantCapabilitiesQuery,
  useV2SetAssistantCapabilitiesMutation,
  useV2UserAssistantCapabilitiesQuery,
} from '@/core/apollo/generated-v2/apollo-hooks';
import type { AssistantCapabilityRowData } from '@/crd/components/user/settings/UserAssistantTabView';
import {
  buildAssistantUpdatePayload,
  mapAssistantCapabilities,
  type PlatformCapability,
} from './assistantCapabilitiesMapper';

export type UseUserAssistantTabDataParams = {
  userId: string | undefined;
  capabilities: ReadonlyArray<PlatformCapability>;
  /** The user's enabled capabilities; null while they cannot be read, and then nothing is written. */
  enabled: ReadonlyArray<string> | null;
};

export type UseUserAssistantTabDataResult = {
  /** Map<capabilityName, boolean> applied on top of stored values for instant feedback. */
  overrides: Map<string, boolean>;
  onToggle: (capabilityName: string, next: boolean) => Promise<void>;
};

/**
 * Per-tab data hook for the User → Settings → Assistant tab.
 *
 * Optimistic-overrides pattern (mirrors `useUserNotificationsTabData`):
 * 1. `onToggle` writes the override immediately → the UI flips.
 * 2. Replaces the user's selection over core.assistant_capabilities (setLabels) with the FULL grant: every
 *    enumerated capability resolved against the stored grant and every pending override.
 * 3. On success the override stays: it is what the server now stores.
 * 4. On failure → rollback the override (UI snaps back) and re-throw; the caller shows the server's reason.
 * Without a readable grant a write would replace the user's choices with invented ones, so it is never sent.
 */
export const useUserAssistantTabData = ({
  userId,
  capabilities,
  enabled,
}: UseUserAssistantTabDataParams): UseUserAssistantTabDataResult => {
  const [overrides, setOverrides] = useState<Map<string, boolean>>(() => new Map());
  const [setAssistantCapabilities] = useV2SetAssistantCapabilitiesMutation();

  const onToggle = async (capabilityName: string, next: boolean) => {
    if (!userId || enabled === null) return;
    // Snapshot the full, up-to-date override map so the payload reflects every pending toggle, not just this one.
    let mergedOverrides = new Map<string, boolean>();
    setOverrides(prev => {
      mergedOverrides = new Map(prev);
      mergedOverrides.set(capabilityName, next);
      return mergedOverrides;
    });
    try {
      const values = buildAssistantUpdatePayload(capabilities, enabled, mergedOverrides);
      await setAssistantCapabilities({ variables: { entity: userId, values } });
    } catch (err) {
      setOverrides(prev => {
        const rolledBack = new Map(prev);
        rolledBack.delete(capabilityName);
        return rolledBack;
      });
      throw err;
    }
  };

  return { overrides, onToggle };
};

/**
 * The grant the Assistant tab and the quick settings show: the platform's capabilities (Config.assistantCapabilities)
 * over the user's enabled set (User.assistantCapabilities). The set is null without READ_USER_SETTINGS on the user, and
 * `rows` is then null: the caller shows the grant unavailable, never the capabilities' defaults.
 */
export const useAssistantGrant = (userId: string | undefined, skip = false) => {
  const { data, loading, error } = useV2AssistantCapabilitiesQuery({ skip, fetchPolicy: 'cache-and-network' });
  const stored = useV2UserAssistantCapabilitiesQuery({
    variables: { id: userId ?? '' },
    skip: skip || !userId,
    fetchPolicy: 'cache-and-network',
  });
  const capabilities: PlatformCapability[] = (data?.config.assistantCapabilities ?? []).map(capability => ({
    ...capability,
    description: capability.description ?? '',
  }));
  const node = stored.data?.node;
  const granted = node?.__typename === 'User' ? node.assistantCapabilities : null;
  const enabled = granted && !stored.error ? granted : null;
  const { overrides, onToggle } = useUserAssistantTabData({ userId, capabilities, enabled });
  const rows: AssistantCapabilityRowData[] | null =
    enabled === null || error ? null : mapAssistantCapabilities(capabilities, enabled, overrides);
  return { loading: (loading && !data) || (stored.loading && !stored.data), rows, onToggle };
};

export default useUserAssistantTabData;
