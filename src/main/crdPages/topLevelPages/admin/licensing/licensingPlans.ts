import type { NativeAdminPlansQuery } from '@/core/apollo/generated-v2/graphql-schema';

export type LicensingPlan = NativeAdminPlansQuery['plans'][number];
export type ActivePlan = { id: string; name: string; isFeatureFlag: boolean };

export const resolveActivePlans = (plans: readonly LicensingPlan[], activeIds: readonly string[]): ActivePlan[] => {
  const held = new Set(activeIds);
  return plans
    .filter(plan => held.has(plan.id))
    .sort((a, b) => a.sortOrder - b.sortOrder)
    .map(plan => ({ id: plan.id, name: plan.name, isFeatureFlag: plan.tier === 'feature' }));
};

export const accountPlanOptions = (plans: readonly LicensingPlan[]) =>
  plans
    .filter(plan => plan.scope === 'ACCOUNT')
    .sort((a, b) => a.sortOrder - b.sortOrder)
    .map(({ id, name }) => ({ id, name }));
