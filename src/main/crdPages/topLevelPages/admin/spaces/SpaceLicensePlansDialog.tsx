import {
  useNativeAdminAssignAccountPlanMutation,
  useNativeAdminRevokeAccountPlanMutation,
  useNativeAdminSpacePlanAssignmentsQuery,
  useNativeAdminSpacePlansQuery,
} from '@/core/apollo/generated-v2/apollo-hooks';
import { AccountLicensePlansDialog } from '@/crd/components/admin/licensePlans/AccountLicensePlansDialog';

type SpaceLicensePlansDialogProps = {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  spaceId: string;
  title: string;
};

/**
 * Space-scoped license-plan manager on server-go. The available plans are the platform's space-scope plans and the
 * active ones the space's own plan assignments; assigning and revoking use the generic assignPlan/revokePlan writes
 * (revoke by the assignment's id). Mirrors MUI's `ManageLicensePlansDialog`.
 */
export function SpaceLicensePlansDialog({ open, onOpenChange, spaceId, title }: SpaceLicensePlansDialogProps) {
  const skip = !open || !spaceId;
  const { data: plansData } = useNativeAdminSpacePlansQuery({ skip: !open, fetchPolicy: 'cache-first' });
  const { data: assignmentsData, loading } = useNativeAdminSpacePlanAssignmentsQuery({
    variables: { id: spaceId },
    skip,
    fetchPolicy: 'cache-and-network',
  });

  const mutationOptions = { refetchQueries: ['NativeAdminSpacePlanAssignments'], awaitRefetchQueries: true };
  const [assignPlan] = useNativeAdminAssignAccountPlanMutation(mutationOptions);
  const [revokePlan] = useNativeAdminRevokeAccountPlanMutation(mutationOptions);

  const available = (plansData?.plans ?? []).map(plan => ({ id: plan.id, name: plan.name }));
  const space = assignmentsData?.node?.__typename === 'Space' ? assignmentsData.node : undefined;
  const assignments = space?.planAssignments ?? [];
  const activePlanIds = assignments.map(({ plan }) => plan.id);

  return (
    <AccountLicensePlansDialog
      open={open}
      onOpenChange={onOpenChange}
      title={title}
      available={available}
      activePlanIds={activePlanIds}
      loading={loading}
      onAssign={licensePlanId => {
        void assignPlan({ variables: { target: spaceId, plan: licensePlanId } });
      }}
      onRevoke={licensePlanId => {
        const assignment = assignments.find(({ plan }) => plan.id === licensePlanId);
        if (assignment) void revokePlan({ variables: { id: assignment.id } });
      }}
    />
  );
}
