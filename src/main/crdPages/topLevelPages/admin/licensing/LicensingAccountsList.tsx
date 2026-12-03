import { SlidersHorizontal } from 'lucide-react';
import { useState } from 'react';
import { useTranslation } from 'react-i18next';
import {
  useNativeAdminAssignAccountPlanMutation,
  useNativeAdminRevokeAccountPlanMutation,
  useNativeLicensingAccountsQuery,
} from '@/core/apollo/generated-v2/apollo-hooks';
import { OWN_ERROR_HANDLING } from '@/core/apollo/graphqlLinks/ownErrorHandling';
import { useServerErrorMessage } from '@/core/apollo/hooks/useApolloErrorHandler';
import { useNotification } from '@/core/ui/notifications/useNotification';
import {
  AdminSearchableTable,
  type AdminTableColumn,
  type AdminTableRow,
} from '@/crd/components/admin/AdminSearchableTable';
import { AccountLicensePlansDialog } from '@/crd/components/admin/licensePlans/AccountLicensePlansDialog';
import { Button } from '@/crd/primitives/button';
import { useLicensePlanAuthority } from '@/domain/platformAdmin/domain/licensing/useCanManageLicensePlans';
import { ActivePlansCell } from './ActivePlansCell';
import { type ActivePlan, accountPlanOptions, type LicensingPlan, resolveActivePlans } from './licensingPlans';

const PAGE_SIZE = 10;

type AccountRow = AdminTableRow & {
  accountId?: string;
  plans: ActivePlan[];
  assignments: readonly { id: string; plan: { id: string } }[];
};

export function LicensingAccountsList({ type, plans }: { type: 'organization' | 'user'; plans: LicensingPlan[] }) {
  const { t } = useTranslation('crd-admin');
  const { t: tApp } = useTranslation();
  const notify = useNotification();
  const errorMessage = useServerErrorMessage();
  const unavailable = tApp('apollo.errors.userMessages.operations.notAvailableYet');
  const authority = useLicensePlanAuthority();
  const [search, setSearch] = useState('');
  const [dialogRowId, setDialogRowId] = useState<string | null>(null);

  const { data, loading, error, fetchMore } = useNativeLicensingAccountsQuery({
    variables: { type, first: PAGE_SIZE, search: search || undefined },
    notifyOnNetworkStatusChange: true,
    context: OWN_ERROR_HANDLING,
  });
  const page = data?.actors;
  const rows = (page?.edges ?? []).map<AccountRow>(({ node }) => {
    const account = node.__typename === 'User' || node.__typename === 'Organization' ? node.account : undefined;
    const assignments = account?.planAssignments ?? [];
    return {
      id: node.id,
      name: node.about?.displayName ?? '',
      url: node.url ?? '',
      accountId: account?.id,
      assignments,
      plans: resolveActivePlans(
        plans,
        assignments.map(({ plan }) => plan.id)
      ),
    };
  });

  const mutationOptions = {
    refetchQueries: ['NativeLicensingAccounts'],
    awaitRefetchQueries: true,
    onCompleted: () => notify(tApp('pages.admin.generic.sections.account.licenseUpdated'), 'success'),
  };
  const [assignPlan, { loading: assigning }] = useNativeAdminAssignAccountPlanMutation(mutationOptions);
  const [revokePlan, { loading: revoking }] = useNativeAdminRevokeAccountPlanMutation(mutationOptions);

  const dialogRow = rows.find(row => row.id === dialogRowId);
  const columns: AdminTableColumn<AccountRow>[] = [
    {
      header: t('licensing.columns.plans'),
      render: row => (row.accountId ? <ActivePlansCell plans={row.plans} /> : <span>{unavailable}</span>),
    },
  ];

  return (
    <>
      {(error || authority.unavailable) && (
        <p role="alert" className="text-body text-destructive">
          {error ? errorMessage(error, unavailable) : unavailable}
        </p>
      )}
      <AdminSearchableTable<AccountRow>
        rows={rows}
        columns={columns}
        loading={loading}
        searchTerm={search}
        onSearchTermChange={setSearch}
        paginationMode="server"
        pageSize={PAGE_SIZE}
        totalCount={page?.totalCount ?? undefined}
        hasMore={page?.pageInfo.hasNextPage ?? false}
        fetchMore={() => {
          const after = page?.pageInfo.endCursor;
          if (!after || !page?.pageInfo.hasNextPage || loading) return;
          void fetchMore({ variables: { after } }).catch(() => notify(unavailable, 'error'));
        }}
        rowActions={row => (
          <Button
            type="button"
            variant="ghost"
            size="icon"
            aria-label={t('licensePlans.manage')}
            disabled={!row.accountId || !authority.allowed}
            onClick={() => setDialogRowId(row.id)}
          >
            <SlidersHorizontal aria-hidden="true" className="size-4" />
          </Button>
        )}
      />

      <AccountLicensePlansDialog
        open={Boolean(dialogRow)}
        onOpenChange={open => {
          if (!open) setDialogRowId(null);
        }}
        title={dialogRow?.name ?? ''}
        available={accountPlanOptions(plans)}
        activePlanIds={dialogRow?.plans.map(plan => plan.id) ?? []}
        loading={assigning || revoking}
        onAssign={plan => {
          if (dialogRow?.accountId) void assignPlan({ variables: { target: dialogRow.accountId, plan } });
        }}
        onRevoke={plan => {
          const id = dialogRow?.assignments.find(assignment => assignment.plan.id === plan)?.id;
          if (id) void revokePlan({ variables: { id } });
        }}
      />
    </>
  );
}
