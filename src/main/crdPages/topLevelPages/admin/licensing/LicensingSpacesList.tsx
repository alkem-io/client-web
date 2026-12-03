import { SlidersHorizontal } from 'lucide-react';
import { useEffect, useState } from 'react';
import { useTranslation } from 'react-i18next';
import {
  refetchLicensingAdminSpacesQuery,
  useLicensingAdminSpacesQuery,
  useV2SetSpaceStatusMutation,
} from '@/core/apollo/generated-v2/apollo-hooks';
import { SpaceStatus } from '@/core/apollo/generated-v2/graphql-schema';
import { useNotification } from '@/core/ui/notifications/useNotification';
import {
  AdminSearchableTable,
  type AdminTableColumn,
  type AdminTableRow,
} from '@/crd/components/admin/AdminSearchableTable';
import { PromoteCheckboxCell } from '@/crd/components/admin/columns/PromoteCheckboxCell';
import { Button } from '@/crd/primitives/button';
import { usePendingRows } from '../_shared/usePendingRows';
import { usePromotion } from '../_shared/usePromotion';
import { SpaceLicensePlansDialog } from '../spaces/SpaceLicensePlansDialog';
import { spaceStatusEvent } from '../spaces/spaceListMapper';
import { useAdminListSearch } from '../useAdminListSearch';
import { ActivePlansCell } from './ActivePlansCell';
import { LicensingVisibilitySelect } from './LicensingVisibilitySelect';
import { type ActivePlan, type LicensingPlan, resolveActivePlans } from './licensingPlans';

const VISIBILITY_VALUES = [SpaceStatus.Active, SpaceStatus.Archived, SpaceStatus.Demo, SpaceStatus.Inactive] as const;

type LicensingSpaceRow = AdminTableRow & {
  visibility: SpaceStatus;
  owner: string;
  plans: ActivePlan[];
  promote?: boolean | null;
};

/**
 * Licensing → Spaces. Read-only rows apart from the two controls the License
 * Manager owns: inline visibility (A14 — `setSpaceStatus`, the
 * same operation the Spaces section sends) and the plan dialog (A12). No
 * delete, no settings, no admin links.
 */
export function LicensingSpacesList({ plans }: { plans: LicensingPlan[] }) {
  const { t } = useTranslation('crd-admin');
  const { t: tCommon } = useTranslation('crd-common');
  const notify = useNotification();
  const promoteRows = usePendingRows();
  // `errorPolicy: 'all'`, as the Spaces section: one space with a corrupt
  // nested policy must not blank the whole list.
  const { data, loading, fetchMore } = useLicensingAdminSpacesQuery({ errorPolicy: 'all' });
  const after = data?.spaces.pageInfo.hasNextPage ? data.spaces.pageInfo.endCursor : undefined;
  useEffect(() => {
    if (after) fetchMore({ variables: { after } }).catch(() => {});
  }, [after, fetchMore]);

  const [updateVisibility, { loading: saving }] = useV2SetSpaceStatusMutation({
    refetchQueries: [refetchLicensingAdminSpacesQuery()],
    awaitRefetchQueries: true,
    onCompleted: () => notify(t('licensing.visibilityUpdated'), 'success'),
  });
  // A refusal is reported by the global error link, as for the visibility change.
  const [updatePromote] = usePromotion('Space');

  const rows: LicensingSpaceRow[] = (data?.spaces.edges ?? []).map(({ node: space }) => {
    return {
      id: space.id,
      name: space.about.displayName ?? '',
      url: space.url ?? '',
      visibility: space.status,
      promote: space.promote,
      owner: space.host?.about?.displayName || 'N/A',
      plans: resolveActivePlans(plans, space.planAssignments?.map(({ plan }) => plan.id) ?? []),
    };
  });
  const { searchTerm, onSearchTermChange, filteredRows } = useAdminListSearch(rows);

  const [licenseSpaceId, setLicenseSpaceId] = useState<string | null>(null);
  const licenseSpace = licenseSpaceId ? (rows.find(row => row.id === licenseSpaceId) ?? null) : null;

  const visibilityLabels: Record<SpaceStatus, string> = {
    [SpaceStatus.Active]: t('spaces.visibilityActive'),
    [SpaceStatus.Archived]: t('spaces.visibilityArchived'),
    [SpaceStatus.Demo]: t('spaces.visibilityDemo'),
    [SpaceStatus.Inactive]: t('spaces.visibilityInactive'),
  };
  const visibilityOptions = VISIBILITY_VALUES.map(value => ({ value, label: visibilityLabels[value] }));

  const columns: AdminTableColumn<LicensingSpaceRow>[] = [
    { header: t('columns.ownerHeader'), render: row => row.owner },
    {
      header: t('columns.spaceVisibility'),
      render: row => (
        <LicensingVisibilitySelect
          value={row.visibility}
          options={visibilityOptions}
          ariaLabel={t('licensing.visibilityOf', { name: row.name })}
          disabled={saving}
          onValueChange={next => {
            if (next === row.visibility) return;
            // Visibility only: renaming is a separate mutation this role does
            // not reach (A17).
            void updateVisibility({
              variables: { id: row.id, event: spaceStatusEvent(row.visibility, next as SpaceStatus) },
            });
          }}
        />
      ),
    },
    { header: t('licensing.columns.plans'), render: row => <ActivePlansCell plans={row.plans} /> },
    {
      header: t('columns.promoteHeader'),
      render: row =>
        row.promote == null ? (
          tCommon('apollo.errors.userMessages.operations.notAvailableYet')
        ) : (
          <PromoteCheckboxCell
            checked={row.promote}
            name={row.name}
            saving={promoteRows.isPending(row.id)}
            onCheckedChange={next => {
              void promoteRows
                .run(row.id, () => updatePromote({ variables: { id: row.id, promote: next } }))
                .catch(() => {});
            }}
          />
        ),
    },
  ];

  return (
    <>
      <AdminSearchableTable<LicensingSpaceRow>
        rows={filteredRows}
        columns={columns}
        loading={loading}
        searchTerm={searchTerm}
        onSearchTermChange={onSearchTermChange}
        paginationMode="client"
        pageSize={10}
        rowActions={row => (
          <Button
            type="button"
            variant="ghost"
            size="icon"
            aria-label={t('licensePlans.manage')}
            onClick={() => setLicenseSpaceId(row.id)}
          >
            <SlidersHorizontal aria-hidden="true" className="size-4" />
          </Button>
        )}
      />

      <SpaceLicensePlansDialog
        open={Boolean(licenseSpace)}
        onOpenChange={open => {
          if (!open) setLicenseSpaceId(null);
        }}
        spaceId={licenseSpace?.id ?? ''}
        title={licenseSpace?.name ?? ''}
      />
    </>
  );
}
