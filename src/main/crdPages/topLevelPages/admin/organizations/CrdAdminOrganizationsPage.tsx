import { BadgeCheck, Pencil, Plus, SlidersHorizontal } from 'lucide-react';
import { useState } from 'react';
import { useTranslation } from 'react-i18next';
import { ParkMode } from '@/core/apollo/generated-v2/graphql-schema';
import useNavigate from '@/core/routing/useNavigate';
import { AdminSearchableTable, type AdminTableColumn } from '@/crd/components/admin/AdminSearchableTable';
import { VisibilityChipCell } from '@/crd/components/admin/columns/VisibilityChipCell';
import { AccountLicensePlansDialog } from '@/crd/components/admin/licensePlans/AccountLicensePlansDialog';
import { Button } from '@/crd/primitives/button';
import { useLicensePlanAuthority } from '@/domain/platformAdmin/domain/licensing/useCanManageLicensePlans';
import usePlatformAdminOrganizationsList from '@/domain/platformAdmin/domain/organizations/usePlatformAdminOrganizationsList';
import { useAdminAccessGuard } from '../useAdminAccessGuard';
import { type AdminOrganizationRow, mapOrganizationToRow } from './orgListMapper';

const CrdAdminOrganizationsPage = () => {
  const { t } = useTranslation('crd-admin');
  const { t: translate } = useTranslation();
  const navigate = useNavigate();
  const { canCreateOrganization, canParkKeepingData } = useAdminAccessGuard();
  const { allowed: canManageLicensePlans, unavailable: plansUnavailable } = useLicensePlanAuthority();
  const {
    organizations,
    loading,
    error,
    onDelete,
    handleVerification,
    searchTerm,
    onSearchTermChange,
    fetchMore,
    hasMore,
    total,
    pageSize,
    firstPageSize,
    licensePlans,
    assignLicensePlan,
    revokeLicensePlan,
  } = usePlatformAdminOrganizationsList();

  const rows = organizations.map(mapOrganizationToRow);
  const unavailable = translate('apollo.errors.userMessages.operations.notAvailableYet');
  const availablePlans = licensePlans.map(plan => ({ id: plan.id, name: plan.name }));

  const [licenseRowId, setLicenseRowId] = useState<string | null>(null);
  const licenseRow = licenseRowId ? (rows.find(row => row.id === licenseRowId) ?? null) : null;

  const columns: AdminTableColumn<AdminOrganizationRow>[] = [
    {
      header: t('organizations.verifiedHeader'),
      render: row => (
        <VisibilityChipCell
          label={
            row.verified == null
              ? unavailable
              : t(row.verified ? 'organizations.verified' : 'organizations.notVerified')
          }
          tone={row.verified ? 'secondary' : 'outline'}
        />
      ),
    },
  ];

  return (
    <>
      {error && <p role="alert">{unavailable}</p>}
      {canCreateOrganization && (
        <div className="mb-4 flex justify-end">
          <Button type="button" onClick={() => navigate('/admin/organizations/new')}>
            <Plus aria-hidden="true" className="size-4" />
            {t('organizations.new')}
          </Button>
        </div>
      )}

      <AdminSearchableTable<AdminOrganizationRow>
        rows={rows}
        columns={columns}
        loading={loading}
        searchTerm={searchTerm}
        onSearchTermChange={onSearchTermChange}
        paginationMode="server"
        pageSize={pageSize}
        firstPageSize={firstPageSize}
        totalCount={total}
        hasMore={hasMore}
        fetchMore={() => {
          void fetchMore();
        }}
        rowActions={row => (
          <>
            {row.canEdit && (
              <Button
                type="button"
                variant="ghost"
                size="icon"
                aria-label={t('organizations.edit')}
                onClick={() => navigate(`/admin/organizations/${row.id}/edit`)}
              >
                <Pencil aria-hidden="true" className="size-4" />
              </Button>
            )}
            {row.canVerify && (
              <Button
                type="button"
                variant="ghost"
                size="icon"
                aria-label={t('organizations.toggleVerification')}
                onClick={() => {
                  void handleVerification({ id: row.id, value: row.name, url: row.url });
                }}
              >
                <BadgeCheck
                  aria-hidden="true"
                  className={row.verified ? 'size-4 text-primary' : 'size-4 text-muted-foreground'}
                />
              </Button>
            )}
            {(canManageLicensePlans || plansUnavailable) && (
              <>
                <Button
                  type="button"
                  variant="ghost"
                  size="icon"
                  aria-label={t('licensePlans.manage')}
                  disabled={!canManageLicensePlans || !row.accountId}
                  onClick={() => setLicenseRowId(row.id)}
                >
                  <SlidersHorizontal aria-hidden="true" className="size-4" />
                </Button>
                {(plansUnavailable || !row.accountId) && <span>{unavailable}</span>}
              </>
            )}
          </>
        )}
        actorParking={canParkKeepingData ? 'admin' : 'owner'}
        onDelete={(row, removeActorData) =>
          onDelete(
            { id: row.id, value: row.name, url: row.url },
            canParkKeepingData && !removeActorData ? ParkMode.Kept : ParkMode.Scrub
          )
        }
        canDelete={row => canParkKeepingData || row.canDelete}
      />

      <AccountLicensePlansDialog
        open={Boolean(licenseRow)}
        onOpenChange={open => {
          if (!open) setLicenseRowId(null);
        }}
        title={licenseRow?.name ?? ''}
        available={availablePlans}
        activePlanIds={licenseRow?.activeLicensePlanIds ?? []}
        onAssign={planId => {
          if (licenseRow?.accountId) void assignLicensePlan(licenseRow.accountId, planId);
        }}
        onRevoke={planId => {
          if (licenseRow?.accountId) void revokeLicensePlan(licenseRow.accountId, planId);
        }}
      />
    </>
  );
};

export default CrdAdminOrganizationsPage;
