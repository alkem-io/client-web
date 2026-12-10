import { Settings2, SlidersHorizontal, Trash2 } from 'lucide-react';
import { useEffect, useState } from 'react';
import { useTranslation } from 'react-i18next';
import {
  refetchPlatformAdminSpacesListQuery,
  useNativeAdminUpdateSpaceHandleMutation,
  usePlatformAdminSpacesListQuery,
  useV2SetSpaceStatusMutation,
} from '@/core/apollo/generated-v2/apollo-hooks';
import { SpaceStatus } from '@/core/apollo/generated-v2/graphql-schema';
import { useNotification } from '@/core/ui/notifications/useNotification';
import { AdminSearchableTable, type AdminTableColumn } from '@/crd/components/admin/AdminSearchableTable';
import { AccountOwnerCell } from '@/crd/components/admin/columns/AccountOwnerCell';
import { PromoteCheckboxCell } from '@/crd/components/admin/columns/PromoteCheckboxCell';
import { VisibilityChipCell, type VisibilityChipTone } from '@/crd/components/admin/columns/VisibilityChipCell';
import { SpaceSettingsDialog } from '@/crd/components/admin/spaces/SpaceSettingsDialog';
import { Button } from '@/crd/primitives/button';
import useCanManageLicensePlans from '@/domain/platformAdmin/domain/licensing/useCanManageLicensePlans';
import { SpaceDeleteConfirmation } from '@/main/crdPages/topLevelPages/spaceSettings/SpaceDeleteConfirmation';
import { usePendingRows } from '../_shared/usePendingRows';
import { usePromotion } from '../_shared/usePromotion';
import { useAdminListSearch } from '../useAdminListSearch';
import { SpaceLicensePlansDialog } from './SpaceLicensePlansDialog';
import { type AdminSpaceRow, mapSpaceToRow, spaceStatusEvent } from './spaceListMapper';

const VISIBILITY_VALUES = [SpaceStatus.Active, SpaceStatus.Archived, SpaceStatus.Demo, SpaceStatus.Inactive] as const;

const CrdAdminSpacesPage = () => {
  const { t } = useTranslation('crd-admin');
  const { t: tApp } = useTranslation();
  const { t: tCommon } = useTranslation('crd-common');
  const notify = useNotification();
  const promoteRows = usePendingRows();
  const canManageLicensePlans = useCanManageLicensePlans();
  // `errorPolicy: 'all'` so one space with a corrupt server-side authorization
  // policy on its nested host doesn't blank the whole list. GraphQL nulls just
  // that field and returns partial data; the mapper falls back to 'N/A' for a
  // missing host. With the default 'none' policy Apollo discards all data when
  // any field errors.
  const { data, loading, fetchMore } = usePlatformAdminSpacesListQuery({ errorPolicy: 'all' });
  const after = data?.spaces.pageInfo.hasNextPage ? data.spaces.pageInfo.endCursor : undefined;
  useEffect(() => {
    if (after) fetchMore({ variables: { after } }).catch(() => {});
  }, [after, fetchMore]);

  const [pendingDelete, setPendingDelete] = useState<AdminSpaceRow | null>(null);

  // 027-platform-role-redesign (T013, FR-020): the single
  // `updateSpacePlatformSettings` mutation is gone — visibility and alias are
  // owned by different roles, so they are two calls now. Visibility is Platform
  // License Manager's (spec row 8); the alias is a protected `nameID` update
  // requiring `UPDATE_NAMEID`, which no global platform role holds (A17).
  const [updateSpaceVisibility, { loading: savingVisibility }] = useV2SetSpaceStatusMutation({
    refetchQueries: [refetchPlatformAdminSpacesListQuery()],
    awaitRefetchQueries: true,
  });
  // The alias is the space's handle on server-go (updateSpace handle).
  const [updateSpaceNameId, { loading: savingNameId }] = useNativeAdminUpdateSpaceHandleMutation({
    refetchQueries: [refetchPlatformAdminSpacesListQuery()],
    awaitRefetchQueries: true,
  });
  const savingSettings = savingVisibility || savingNameId;
  // A refusal is reported by the global error link, as for the visibility and alias saves.
  const [updatePromote] = usePromotion('Space');

  const rows = (data?.spaces.edges ?? []).map(({ node }) => mapSpaceToRow(node));
  const { searchTerm, onSearchTermChange, filteredRows } = useAdminListSearch(rows);

  const [licenseSpaceId, setLicenseSpaceId] = useState<string | null>(null);
  const licenseSpace = licenseSpaceId ? (rows.find(row => row.id === licenseSpaceId) ?? null) : null;

  // Space-settings dialog (alias + visibility) state.
  const [settingsSpaceId, setSettingsSpaceId] = useState<string | null>(null);
  const settingsSpace = settingsSpaceId ? (rows.find(row => row.id === settingsSpaceId) ?? null) : null;
  const [draftNameId, setDraftNameId] = useState('');
  const [draftVisibility, setDraftVisibility] = useState<string>(SpaceStatus.Active);

  const openSettings = (row: AdminSpaceRow) => {
    setDraftNameId(row.nameId);
    setDraftVisibility(row.visibility);
    setSettingsSpaceId(row.id);
  };

  const saveSettings = () => {
    if (!settingsSpace) return;
    const nextNameId = draftNameId.trim();
    // Send the alias update ONLY when it actually changed. It requires a
    // privilege the visibility change does not (A17's `UPDATE_NAMEID`), so an
    // unconditional call would fail the whole save for a platform operator who
    // is not also an admin of this space — and renaming repoints every inbound
    // link, which is precisely why FR-020 made it a protected field.
    const nameIdChanged = nextNameId !== settingsSpace.nameId;
    const visibilityChanged = draftVisibility !== settingsSpace.visibility;

    // The dialog closes only when every sent mutation succeeded.
    void (async () => {
      if (visibilityChanged) {
        await updateSpaceVisibility({
          variables: {
            id: settingsSpace.id,
            event: spaceStatusEvent(settingsSpace.visibility, draftVisibility as SpaceStatus),
          },
        });
      }
      if (nameIdChanged) {
        await updateSpaceNameId({
          variables: { id: settingsSpace.id, handle: nextNameId },
        });
      }
      setSettingsSpaceId(null);
    })().catch(() => {});
  };

  const visibilityLabels: Record<SpaceStatus, string> = {
    [SpaceStatus.Active]: t('spaces.visibilityActive'),
    [SpaceStatus.Archived]: t('spaces.visibilityArchived'),
    [SpaceStatus.Demo]: t('spaces.visibilityDemo'),
    [SpaceStatus.Inactive]: t('spaces.visibilityInactive'),
  };
  const visibilityTones: Record<SpaceStatus, VisibilityChipTone> = {
    [SpaceStatus.Active]: 'secondary',
    [SpaceStatus.Archived]: 'destructive',
    [SpaceStatus.Demo]: 'outline',
    [SpaceStatus.Inactive]: 'outline',
  };
  const visibilityOptions = VISIBILITY_VALUES.map(value => ({ value, label: visibilityLabels[value] }));

  const columns: AdminTableColumn<AdminSpaceRow>[] = [
    {
      header: t('columns.spaceVisibility'),
      render: row => (
        <VisibilityChipCell label={visibilityLabels[row.visibility]} tone={visibilityTones[row.visibility]} />
      ),
    },
    { header: t('columns.ownerHeader'), render: row => <AccountOwnerCell owner={row.accountOwner} /> },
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
      <AdminSearchableTable<AdminSpaceRow>
        rows={filteredRows}
        columns={columns}
        loading={loading}
        searchTerm={searchTerm}
        onSearchTermChange={onSearchTermChange}
        paginationMode="client"
        pageSize={10}
        rowActions={row => (
          <>
            {row.canEditPlatformSettings && (
              <Button
                type="button"
                variant="ghost"
                size="icon"
                aria-label={t('spaces.editSettings')}
                onClick={() => openSettings(row)}
              >
                <Settings2 aria-hidden="true" className="size-4" />
              </Button>
            )}
            {canManageLicensePlans && (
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
            {row.canDelete && (
              <Button
                type="button"
                variant="ghost"
                size="icon"
                className="text-destructive hover:text-destructive"
                aria-label={t('table.delete')}
                onClick={() => setPendingDelete(row)}
              >
                <Trash2 aria-hidden="true" className="size-4" />
              </Button>
            )}
          </>
        )}
      />

      {pendingDelete && (
        <SpaceDeleteConfirmation
          spaceId={pendingDelete.id}
          title={t('table.deleteTitle', { name: pendingDelete.name })}
          description={t('table.deleteDescription')}
          confirmLabel={t('table.delete')}
          refetchQueries={[refetchPlatformAdminSpacesListQuery()]}
          onClose={() => setPendingDelete(null)}
          onDeleted={() => notify(tApp('pages.admin.space.notifications.space-removed'), 'success')}
        />
      )}

      <SpaceSettingsDialog
        open={Boolean(settingsSpace)}
        onOpenChange={open => {
          if (!open) setSettingsSpaceId(null);
        }}
        nameId={draftNameId}
        visibility={draftVisibility}
        visibilityOptions={visibilityOptions}
        onNameIdChange={setDraftNameId}
        onVisibilityChange={setDraftVisibility}
        onSave={saveSettings}
        saving={savingSettings}
        canUpdate={settingsSpace?.canEditPlatformSettings ?? false}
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
};

export default CrdAdminSpacesPage;
