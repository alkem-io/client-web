import { describe, expect, test } from 'vitest';
import { LicenseEntitlementType, RoleName } from '@/core/apollo/generated-v2/legacy-vocabulary';
import {
  hasVcCampaignRole,
  isVcCampaignTargeted,
  isVcCreationAvailable,
  VC_CAMPAIGN_PAUSED,
} from './isVcCampaignTargeted';

// The native targeting (9e9bee8c0), with upstream's #10398 pause lifted (paused = false).
describe('isVcCampaignTargeted (workspace#027 — native Viewer.platformRoles)', () => {
  test('the FEATURE_VC_CAMPAIGN successor (feature-vc-campaign) targets the campaign on its own', () => {
    expect(hasVcCampaignRole([RoleName.FeatureVcCampaign])).toBe(true);
    expect(isVcCampaignTargeted([RoleName.FeatureVcCampaign], false)).toBe(true);
  });

  test('any other role — including the other Feature roles and legacy spellings — does not', () => {
    expect(isVcCampaignTargeted([RoleName.FeatureBetaTester, RoleName.PlatformUsersAdmin], false)).toBe(false);
    expect(isVcCampaignTargeted(['FEATURE_VC_CAMPAIGN'], false)).toBe(false);
    expect(isVcCampaignTargeted([], false)).toBe(false);
  });

  test('an unloaded role list is simply "not targeted", never a throw', () => {
    expect(isVcCampaignTargeted(undefined, false)).toBe(false);
  });
});

describe("upstream's VC campaign pause (#10398)", () => {
  test('is on, and while it is nobody is targeted, the campaign role included', () => {
    expect(VC_CAMPAIGN_PAUSED).toBe(true);
    expect(isVcCampaignTargeted([RoleName.FeatureVcCampaign])).toBe(false);
  });
});

describe('isVcCreationAvailable (AccountSummary.canCreate byEntitlement, screens-dispositions.tsv:16196)', () => {
  const vc = (allowed: boolean, name: string = LicenseEntitlementType.AccountVirtualContributor) => [
    { kind: 'virtual_contributor', byEntitlement: [{ name, allowed }] },
  ];

  test('available only when account-virtual-contributor is allowed for the virtual_contributor kind', () => {
    expect(isVcCreationAvailable(vc(true))).toBe(true);
    expect(isVcCreationAvailable(vc(false))).toBe(false);
    expect(isVcCreationAvailable(vc(true, LicenseEntitlementType.AccountSpaceFree))).toBe(false);
    expect(
      isVcCreationAvailable([
        { kind: 'space', byEntitlement: [{ name: LicenseEntitlementType.AccountVirtualContributor, allowed: true }] },
      ])
    ).toBe(false);
    expect(isVcCreationAvailable(undefined)).toBe(false);
  });
});
