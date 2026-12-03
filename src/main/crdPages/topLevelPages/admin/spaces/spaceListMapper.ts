import { AuthorizationPrivilege } from '@/core/apollo/generated/graphql-schema';
import type { PlatformAdminSpacesListQuery } from '@/core/apollo/generated-v2/graphql-schema';
import { SpaceStatus } from '@/core/apollo/generated-v2/graphql-schema';
import type { AdminTableRow } from '@/crd/components/admin/AdminSearchableTable';
import { buildSettingsUrl } from '@/main/routing/urlBuilders';

export type AdminSpaceRow = AdminTableRow & {
  /** Actual visibility enum value — drives the column chip and the settings dialog. */
  visibility: SpaceStatus;
  /** The space alias (nameID), editable via the space-settings dialog. */
  nameId: string;
  accountOwner: string;
  promote?: boolean | null;
  /** May the viewer edit the alias/visibility settings? (AccountLicenseManage, client-8) */
  canEditPlatformSettings: boolean;
  /** May the viewer delete this space? (the server's delete verdict) */
  canDelete: boolean;
};

type SpaceListItem = PlatformAdminSpacesListQuery['spaces']['edges'][number]['node'];

/**
 * Maps a platform-admin space to the CRD table row. Non-active spaces get the
 * `[VISIBILITY]` suffix on the name, mirroring MUI's `SpaceList`. `privacyMode`
 * is intentionally not surfaced — the server does not yet expose it to admin
 * (MUI hardcodes it `undefined`; server#5565).
 *
 * Row actions are gated on the viewer's own privileges on this space
 * (client-8), not on admin-area access — the settings edit was previously
 * hardcoded available to everyone who could reach the list.
 */
export const mapSpaceToRow = (space: SpaceListItem): AdminSpaceRow => {
  const displayName = space.about.displayName ?? '';
  return {
    id: space.id,
    name: space.status === SpaceStatus.Active ? displayName : `${displayName} [${space.status}]`,
    url: buildSettingsUrl(space.url ?? ''),
    visibility: space.status,
    promote: space.promote,
    nameId: space.handle,
    accountOwner: space.host?.about?.displayName || 'N/A',
    canEditPlatformSettings: space.can.privileges.includes(AuthorizationPrivilege.AccountLicenseManage),
    canDelete: space.can.delete,
  };
};

/** The declared space lifecycle event (schema.sql lifecycle_transition kind 'space') from a status to another one. */
export const spaceStatusEvent = (from: SpaceStatus, to: SpaceStatus): string =>
  ({
    [SpaceStatus.Active]: from === SpaceStatus.Archived ? 'restore' : 'activate',
    [SpaceStatus.Archived]: 'archive',
    [SpaceStatus.Demo]: 'demo',
    [SpaceStatus.Inactive]: 'deactivate',
  })[to];
