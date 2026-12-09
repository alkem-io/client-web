import type { V2UserOrganizationsTabQuery } from '@/core/apollo/generated-v2/graphql-schema';
import { pickColorFromId } from '@/crd/lib/pickColorFromId';
import { aboutImage } from '@/domain/common/visual/v2/aboutImage';

type NativeOrganizationMembership = NonNullable<
  Extract<NonNullable<V2UserOrganizationsTabQuery['node']>, { organizations: unknown }>['organizations']
>[number];

export type OrgRowRole = 'Admin' | 'Associate';

export type OrgRow = {
  id: string;
  displayName: string;
  /** Org logo URL. Falls back to a deterministic accent color initials tile when absent. */
  avatarUrl?: string;
  /** Concatenated "City, Country" when present. */
  location?: string;
  /** Deterministic accent colour — the avatar fallback background. */
  color: string;
  role: OrgRowRole;
  heldRoles: readonly string[];
  canDisassociate: boolean;
  verified: boolean;
  /** Public organization profile URL. */
  profileUrl: string;
  /** Associates (members) count; `undefined` when not readable. */
  associatesCount?: number;
};

const locationOf = (location: unknown): string | undefined => {
  const { city, country } = (location ?? {}) as { city?: unknown; country?: unknown };
  return [city, country].filter(part => typeof part === 'string' && part).join(', ') || undefined;
};

/** Map the page user's native organization memberships (User.organizations) to view rows. */
export const mapUserOrganizations = (memberships: ReadonlyArray<NativeOrganizationMembership> | undefined): OrgRow[] =>
  (memberships ?? []).map(({ organization, roles }) => ({
    id: organization.id,
    displayName: organization.about.displayName ?? '',
    avatarUrl: aboutImage(organization.about, 'avatar')?.uri,
    location: locationOf(organization.about.location),
    color: pickColorFromId(organization.id),
    role: roles.some(role => ['admin', 'owner'].includes(role.toLowerCase())) ? 'Admin' : 'Associate',
    heldRoles: roles,
    canDisassociate: roles.some(role => role.toLowerCase() === 'associate'),
    verified: organization.verification === 'VERIFIED',
    profileUrl: organization.url ?? '',
    associatesCount: organization.associateCount ?? undefined,
  }));

/** Filter rows by case-insensitive substring on displayName + location. */
export const filterOrganizations = (rows: OrgRow[], search: string): OrgRow[] => {
  const term = search.trim().toLowerCase();
  if (!term) return rows;
  return rows.filter(row => {
    if (row.displayName.toLowerCase().includes(term)) return true;
    if (row.location?.toLowerCase().includes(term)) return true;
    return false;
  });
};
