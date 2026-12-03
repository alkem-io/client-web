import { CapabilityKind } from '@/core/apollo/generated-v2/graphql-schema';
import type { AssistantCapabilityRowData } from '@/crd/components/user/settings/UserAssistantTabView';

/**
 * Pure mapping for the User → Settings → Assistant tab.
 *
 * The toggle list is **enumerated dynamically** from the platform's capabilities (Config.assistantCapabilities,
 * FR-006 / FR-018) — never a hardcoded enum. A brand-new server tool therefore appears automatically. The user's
 * grant is the set of enabled capability names (the selection over core.assistant_capabilities); a capability is
 * enabled exactly when it is in that set. Local optimistic overrides win over the stored grant so the UI flips
 * before the write resolves.
 */

export type PlatformCapability = {
  name: string;
  displayName: string;
  description: string;
  kind: CapabilityKind;
};

/** Whether a capability changes content (so a confirmation gate applies, US2). */
export const isWriteKind = (kind: CapabilityKind): boolean =>
  kind === CapabilityKind.WriteAdditive || kind === CapabilityKind.WriteDestructive;

/**
 * Whether a capability is relevant to whiteboards — used to contextualize the
 * quick settings opened from the in-whiteboard assistant rail to just the
 * capabilities that affect whiteboards (the user still manages the full grant in
 * Settings → Assistant). Matched on the MCP tool name so new whiteboard/template
 * tools are included automatically (e.g. `analyze_whiteboard`, `create_whiteboard`,
 * `list_whiteboards`, `update_whiteboard_content`, `navigate_templates`).
 */
export const isWhiteboardCapability = (name: string): boolean => /whiteboard|template/i.test(name);

/** The effective enabled state: the optimistic override, else membership in the stored grant. */
const resolveCapabilityEnabled = (
  capability: PlatformCapability,
  enabled: ReadonlySet<string>,
  overrides: Map<string, boolean>
): boolean => overrides.get(capability.name) ?? enabled.has(capability.name);

/**
 * Build the full row list for the view from the dynamic capability surface and the user's current grant. Rows
 * preserve the order of the platform's capabilities.
 */
export const mapAssistantCapabilities = (
  capabilities: ReadonlyArray<PlatformCapability>,
  enabled: ReadonlyArray<string>,
  overrides: Map<string, boolean>
): AssistantCapabilityRowData[] => {
  const grant = new Set(enabled);
  return capabilities.map(capability => ({
    name: capability.name,
    displayName: capability.displayName,
    description: capability.description,
    kind: capability.kind,
    isWrite: isWriteKind(capability.kind),
    enabled: resolveCapabilityEnabled(capability, grant, overrides),
  }));
};

/**
 * The whole grant to write: every enumerated capability that is enabled once ALL current optimistic overrides are
 * applied, in platform order (setLabels replaces the selection). Passing the full `overrides` map (not just the
 * single toggle) keeps rapid successive toggles from clobbering each other before the write settles.
 */
export const buildAssistantUpdatePayload = (
  capabilities: ReadonlyArray<PlatformCapability>,
  enabled: ReadonlyArray<string>,
  overrides: Map<string, boolean>
): string[] => {
  const grant = new Set(enabled);
  return capabilities
    .filter(capability => resolveCapabilityEnabled(capability, grant, overrides))
    .map(capability => capability.name);
};
