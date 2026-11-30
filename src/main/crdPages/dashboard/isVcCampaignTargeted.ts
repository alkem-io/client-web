import { LicenseEntitlementType, RoleName } from '@/core/apollo/generated-v2/legacy-vocabulary';

/**
 * Whether the viewer is targeted by the Virtual Contributor campaign (the
 * dashboard offer to create a VC).
 *
 * workspace#027: `FEATURE_VC_CAMPAIGN` is the successor of the legacy
 * `PLATFORM_VC_CAMPAIGN`, retired at Slice B (T013/T077). The VC entitlement is
 * a separate condition the callers still AND with this.
 */
// TEMP: VCs disabled (#10398) — restore: set VC_CAMPAIGN_PAUSED to false (16f797efe isVcCampaignTargeted.ts:11 pauses
// the campaign by answering false). The native targeting stays below, so lifting the pause needs no other change.
export const VC_CAMPAIGN_PAUSED = true;

/** The native targeting (9e9bee8c0): the viewer holds the FEATURE_VC_CAMPAIGN successor role. */
export const hasVcCampaignRole = (platformRoles: readonly string[] | undefined): boolean =>
  platformRoles?.some(role => role === RoleName.FeatureVcCampaign) ?? false;

export const isVcCampaignTargeted = (
  platformRoles: readonly string[] | undefined,
  paused: boolean = VC_CAMPAIGN_PAUSED
): boolean => !paused && hasVcCampaignRole(platformRoles);

type CanCreate = { kind: string; byEntitlement: ReadonlyArray<{ name: string; allowed: boolean }> };

/**
 * The campaign's entitlement condition (screens-dispositions.tsv:16196): the viewer's own account has
 * account-virtual-contributor available, read as AccountSummary.canCreate[virtual_contributor].byEntitlement
 * (client-repoint.md Licensing: legacy availableEntitlements meant remaining capacity).
 */
export const isVcCreationAvailable = (canCreate: readonly CanCreate[] | undefined): boolean =>
  canCreate?.some(
    verdict =>
      verdict.kind === 'virtual_contributor' &&
      verdict.byEntitlement.some(
        entitlement => entitlement.name === LicenseEntitlementType.AccountVirtualContributor && entitlement.allowed
      )
  ) ?? false;
