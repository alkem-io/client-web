import type { TFunction } from 'i18next';
import type { V2PendingMembershipsQuery, V2UserMembershipsTabQuery } from '@/core/apollo/generated-v2/graphql-schema';
import type { MembershipLeadUserData } from '@/crd/components/contributor/settings/MembershipsSection.types';
import { pickColorFromId } from '@/crd/lib/pickColorFromId';
import { aboutImage } from '@/domain/common/visual/v2/aboutImage';

/** Translator scoped to the contributor-settings namespace. */
export type ContributorSettingsTranslator = TFunction<'crd-contributorSettings'>;

export type MembershipRow = {
  id: string;
  /** Id of the space or subspace whose role set the Leave flow acts on. */
  spaceId: string;
  displayName: string;
  /** Space avatar; the row falls back to an initials tile when absent. */
  avatarUrl?: string;
  /** Deterministic accent colour for the initials fallback. */
  color: string;
  type: 'Space' | 'Subspace';
  role: 'Admin' | 'Lead' | 'Member';
  heldRoles?: readonly string[];
  /** Public space URL — the row's name links to it. */
  spaceUrl: string;
  /** Users who lead this space's community — rendered as the row's "Led by:" avatars; empty when the space has none. */
  leadUsers: (MembershipLeadUserData & { profileUrl: string })[];
};

export type HomeSpaceOption = { value: string; label: string };

export type PendingApplicationRow = {
  id: string;
  displayName: string;
  spaceUrl: string;
};

export type UserMembershipMappedData = {
  homeSpace: {
    options: HomeSpaceOption[];
    selectedSpaceId: string | null;
    autoRedirect: boolean;
    canEnableAutoRedirect: boolean;
  };
  rows: MembershipRow[];
  pendingApplications: PendingApplicationRow[];
};

type NativeMembership = NonNullable<
  Extract<NonNullable<V2UserMembershipsTabQuery['node']>, { memberships: unknown }>['memberships']
>[number];

/** The top-level space a membership's space sits under (itself at depth 0); spaces nest at most two levels. */
const rootOf = (space: NativeMembership['space']): string =>
  space.depth === 0 ? space.id : (space.parent?.parent?.id ?? space.parent?.id ?? space.id);

/**
 * Pure mapper: the native memberships + home space + pending applications → view data. The page user's memberships
 * come as one flat list (User.memberships) with each space's card, ancestors and leads; each top-level space yields a
 * Space row followed by its subspaces' rows. Leave acts on each row's own space.
 *
 * Role resolution: pick the highest-precedence role from `roles[]`
 * (Admin > Lead > Member). Falls back to `'Member'` if none match.
 */
export const mapUserMembershipData = (
  memberships: ReadonlyArray<NativeMembership> | undefined,
  /** core/user_settings home_space; undefined while unread. */
  homeSpace: { id?: unknown; auto_redirect?: unknown } | undefined,
  pending: V2PendingMembershipsQuery | undefined
): UserMembershipMappedData => {
  const all = memberships ?? [];
  const roots = all.filter(membership => membership.space.depth === 0);

  const options: HomeSpaceOption[] = roots.map(({ space }) => ({
    value: space.id,
    label: space.about.displayName ?? '',
  }));

  const selectedSpaceId = typeof homeSpace?.id === 'string' ? homeSpace.id : null;
  const autoRedirect = homeSpace?.auto_redirect === true;

  const pendingApplications: PendingApplicationRow[] =
    pending?.viewer.pendingApplications.map(application => ({
      id: application.id,
      displayName: application.space?.about.displayName ?? '',
      spaceUrl: application.space?.url ?? '',
    })) ?? [];

  return {
    homeSpace: {
      options,
      selectedSpaceId,
      autoRedirect,
      canEnableAutoRedirect: Boolean(selectedSpaceId),
    },
    rows: mapNativeMembershipRows(all),
    pendingApplications,
  };
};

export function mapNativeMembershipRows(all: readonly NativeMembership[]): MembershipRow[] {
  const roots = all.filter(membership => membership.space.depth === 0);
  const rootOrder = new Map(roots.map(({ space }, index) => [space.id, index]));
  return [...all]
    .sort((a, b) => {
      const byRoot =
        (rootOrder.get(rootOf(a.space)) ?? roots.length) - (rootOrder.get(rootOf(b.space)) ?? roots.length);
      return byRoot || a.space.depth - b.space.depth;
    })
    .map(toRow);
}

const toRow = ({ space, roles }: NativeMembership): MembershipRow => ({
  id: space.id,
  spaceId: space.id,
  displayName: space.about.displayName ?? '',
  avatarUrl: aboutImage(space.about, 'avatar')?.uri,
  color: pickColorFromId(space.id),
  type: space.depth === 0 ? 'Space' : 'Subspace',
  role: resolveRole(roles),
  heldRoles: roles,
  spaceUrl: space.url ?? '',
  leadUsers: (space.leads ?? []).map(lead => ({
    id: lead.id,
    displayName: lead.about?.displayName ?? '',
    avatarUrl: aboutImage(lead.about, 'avatar')?.uri,
    profileUrl: lead.url ?? '',
  })),
});

export const resolveRole = (roles: ReadonlyArray<string>): MembershipRow['role'] => {
  const lower = roles.map(r => r.toLowerCase());
  if (lower.includes('admin')) return 'Admin';
  if (lower.includes('lead')) return 'Lead';
  return 'Member';
};

/**
 * Filter mapped rows. Pure — exposed separately so the hook can call it on
 * every render without re-mapping the GraphQL payload. The membership grid
 * shows ALL filtered rows (no pagination — matches the prototype's "Load
 * More" pattern, which we implement on top via `visibleCount` if needed).
 */
export const filterMemberships = (
  rows: MembershipRow[],
  search: string,
  filter: 'all' | 'spaces' | 'subspaces'
): MembershipRow[] => {
  const term = search.trim().toLowerCase();
  return rows.filter(row => {
    if (filter === 'spaces' && row.type !== 'Space') return false;
    if (filter === 'subspaces' && row.type !== 'Subspace') return false;
    if (term.length > 0 && !row.displayName.toLowerCase().includes(term)) return false;
    return true;
  });
};
