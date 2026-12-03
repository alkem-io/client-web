import { render } from '@testing-library/react';
import { beforeEach, describe, expect, test, vi } from 'vitest';
import { SpaceLicensePlansDialog } from '../SpaceLicensePlansDialog';

const assignPlan = vi.fn();
const revokePlan = vi.fn();
const usePlans = vi.fn();
const useAssignments = vi.fn();
vi.mock('@/core/apollo/generated-v2/apollo-hooks', () => ({
  useNativeAdminSpacePlansQuery: (options: unknown) => usePlans(options),
  useNativeAdminSpacePlanAssignmentsQuery: (options: unknown) => useAssignments(options),
  useNativeAdminAssignAccountPlanMutation: () => [assignPlan],
  useNativeAdminRevokeAccountPlanMutation: () => [revokePlan],
}));
type DialogProps = {
  available: { id: string; name: string }[];
  activePlanIds: string[];
  onAssign: (planId: string) => void;
  onRevoke: (planId: string) => void;
};
let dialog: DialogProps | undefined;
vi.mock('@/crd/components/admin/licensePlans/AccountLicensePlansDialog', () => ({
  AccountLicensePlansDialog: (props: DialogProps) => {
    dialog = props;
    return null;
  },
}));

beforeEach(() => {
  vi.clearAllMocks();
  dialog = undefined;
  usePlans.mockReturnValue({
    data: {
      plans: [
        { __typename: 'Plan', id: 'plan-free', name: 'Free', sortOrder: 0 },
        { __typename: 'Plan', id: 'plan-plus', name: 'Plus', sortOrder: 1 },
      ],
    },
  });
  useAssignments.mockReturnValue({
    loading: false,
    data: {
      node: {
        __typename: 'Space',
        id: 'space-1',
        planAssignments: [
          { __typename: 'PlanAssignment', id: 'assignment-1', plan: { __typename: 'Plan', id: 'plan-free' } },
        ],
      },
    },
  });
});

describe('SpaceLicensePlansDialog on server-go', () => {
  test('offers the space-scope plans and marks the space’s assigned plans active', () => {
    render(<SpaceLicensePlansDialog open={true} onOpenChange={vi.fn()} spaceId="space-1" title="Alpha" />);
    expect(useAssignments).toHaveBeenCalledWith(expect.objectContaining({ variables: { id: 'space-1' }, skip: false }));
    expect(dialog?.available).toEqual([
      { id: 'plan-free', name: 'Free' },
      { id: 'plan-plus', name: 'Plus' },
    ]);
    expect(dialog?.activePlanIds).toEqual(['plan-free']);
  });

  test('assigns a plan to the space and revokes it by its assignment', () => {
    render(<SpaceLicensePlansDialog open={true} onOpenChange={vi.fn()} spaceId="space-1" title="Alpha" />);
    dialog?.onAssign('plan-plus');
    expect(assignPlan).toHaveBeenCalledWith({ variables: { target: 'space-1', plan: 'plan-plus' } });
    dialog?.onRevoke('plan-free');
    expect(revokePlan).toHaveBeenCalledWith({ variables: { id: 'assignment-1' } });
  });

  test('reads nothing while closed', () => {
    render(<SpaceLicensePlansDialog open={false} onOpenChange={vi.fn()} spaceId="space-1" title="Alpha" />);
    expect(useAssignments).toHaveBeenCalledWith(expect.objectContaining({ skip: true }));
    expect(usePlans).toHaveBeenCalledWith(expect.objectContaining({ skip: true }));
  });
});
