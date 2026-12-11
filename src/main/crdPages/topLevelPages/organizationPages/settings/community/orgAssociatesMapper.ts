import { ApolloError } from '@apollo/client';
import type { RoleName } from '@/core/apollo/generated/graphql-schema';
import { pickColorFromId } from '@/crd/lib/pickColorFromId';
import { AlkemioGraphqlErrorCode } from '@/main/constants/errors';

export type OrgAssociateRow = {
  id: string;
  displayName: string;
  avatarUrl?: string;
  subtitle?: string;
  color: string;
  isAssociate: boolean;
  isAdmin: boolean;
  isOwner: boolean;
};

/** Subset of `usersInRoles` we read in the mapper — one entry per role, users repeated across roles. */
export type UsersInRoleLike = {
  role: RoleName;
  users: {
    id: string;
    email?: string;
    firstName?: string;
    lastName?: string;
    profile?: {
      displayName: string;
      avatar?: { uri: string } | undefined;
      location?: { city?: string; country?: string } | undefined;
    };
  }[];
};

const buildSubtitle = (associate: UsersInRoleLike['users'][number]): string | undefined => {
  const city = associate.profile?.location?.city;
  const country = associate.profile?.location?.country;
  const location = [city, country].filter(Boolean).join(', ');
  if (location) return location;
  return associate.email || undefined;
};

/**
 * Flattens `usersInRoles([ASSOCIATE, ADMIN, OWNER])` into one row per distinct user, with a
 * badge flag per role held. This is deliberately the UNION, not the associate-only list: an
 * admin or owner who does not hold the entry role exists (`requiresEntryRole` is unenforced
 * at assignment) and must stay visible and demotable (F7, D14).
 */
export const mapUsersInRolesToAssociateRows = (
  usersInRoles: UsersInRoleLike[],
  associateRole: RoleName,
  adminRole: RoleName,
  ownerRole: RoleName
): OrgAssociateRow[] => {
  const rowsById = new Map<string, OrgAssociateRow>();

  for (const { role, users } of usersInRoles) {
    for (const user of users) {
      let row = rowsById.get(user.id);
      if (!row) {
        row = {
          id: user.id,
          displayName: user.profile?.displayName ?? user.email ?? user.id,
          avatarUrl: user.profile?.avatar?.uri,
          subtitle: buildSubtitle(user),
          color: pickColorFromId(user.id),
          isAssociate: false,
          isAdmin: false,
          isOwner: false,
        };
        rowsById.set(user.id, row);
      }
      if (role === associateRole) row.isAssociate = true;
      if (role === adminRole) row.isAdmin = true;
      if (role === ownerRole) row.isOwner = true;
    }
  }

  return [...rowsById.values()].sort((a, b) => a.displayName.localeCompare(b.displayName));
};

export type RoleLimitErrorKind = 'limitAdmin' | 'limitOwner' | 'minOwner';

const ROLE_LIMIT_KIND_BY_CODE: Record<string, RoleLimitErrorKind> = {
  [AlkemioGraphqlErrorCode.ORGANIZATION_ADMIN_LIMIT_REACHED]: 'limitAdmin',
  [AlkemioGraphqlErrorCode.ORGANIZATION_OWNER_LIMIT_REACHED]: 'limitOwner',
  [AlkemioGraphqlErrorCode.ORGANIZATION_OWNER_REQUIRED]: 'minOwner',
};

/**
 * Maps a refused role change to the readable copy key naming the limit it hit. The server names
 * each limit with its own `extensions.code`; the message text is never read, so the server can
 * reword it freely. Any other refusal (a plain conflict, a validation failure) is not a role limit.
 */
export const mapRoleLimitError = (error: unknown): RoleLimitErrorKind | undefined => {
  if (!(error instanceof ApolloError)) return undefined;
  for (const { extensions } of error.graphQLErrors) {
    const code = extensions?.code;
    if (typeof code === 'string' && Object.hasOwn(ROLE_LIMIT_KIND_BY_CODE, code)) return ROLE_LIMIT_KIND_BY_CODE[code];
  }
  return undefined;
};
