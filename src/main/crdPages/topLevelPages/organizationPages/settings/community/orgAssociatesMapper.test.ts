import { ApolloError } from '@apollo/client';
import { GraphQLError } from 'graphql';
import { describe, expect, it } from 'vitest';
import { RoleName } from '@/core/apollo/generated/graphql-schema';
import { mapRoleLimitError, mapUsersInRolesToAssociateRows, type UsersInRoleLike } from './orgAssociatesMapper';

const user = (id: string, displayName: string) => ({ id, profile: { displayName } });

describe('mapUsersInRolesToAssociateRows (062, T005)', () => {
  it('unions associates, admins and owners into one row per user with a badge flag each', () => {
    const usersInRoles: UsersInRoleLike[] = [
      { role: RoleName.Associate, users: [user('u1', 'Ada'), user('u2', 'Bob')] },
      { role: RoleName.Admin, users: [user('u2', 'Bob')] },
      { role: RoleName.Owner, users: [user('u3', 'Cleo')] },
    ];
    const rows = mapUsersInRolesToAssociateRows(usersInRoles, RoleName.Associate, RoleName.Admin, RoleName.Owner);

    expect(rows).toHaveLength(3);
    const bob = rows.find(r => r.id === 'u2');
    expect(bob).toMatchObject({ isAssociate: true, isAdmin: true, isOwner: false });

    // An admin who does not hold the entry role (F7) is still visible — not just an
    // associates-only list, which would make them invisible and un-demotable.
    const cleo = rows.find(r => r.id === 'u3');
    expect(cleo).toMatchObject({ isAssociate: false, isAdmin: false, isOwner: true });
  });

  it('sorts rows by display name', () => {
    const usersInRoles: UsersInRoleLike[] = [
      { role: RoleName.Associate, users: [user('u1', 'Zeta'), user('u2', 'Alpha')] },
    ];
    const rows = mapUsersInRolesToAssociateRows(usersInRoles, RoleName.Associate, RoleName.Admin, RoleName.Owner);
    expect(rows.map(r => r.displayName)).toEqual(['Alpha', 'Zeta']);
  });
});

describe('mapRoleLimitError', () => {
  // The refusals as the server sends them: a dedicated code per limit, beside the role and the limit.
  const refusal = (message: string, extensions: Record<string, unknown>) =>
    new ApolloError({ graphQLErrors: [new GraphQLError(message, { extensions })] });

  it('maps the seventh Admin refusal by its code', () => {
    const error = refusal('the maximum for organization role "admin" is 6', {
      code: 'ORGANIZATION_ADMIN_LIMIT_REACHED',
      role: 'admin',
      limit: 6,
    });
    expect(mapRoleLimitError(error)).toBe('limitAdmin');
  });

  it('maps the fourth Owner refusal by its code', () => {
    const error = refusal('the maximum for organization role "owner" is 3', {
      code: 'ORGANIZATION_OWNER_LIMIT_REACHED',
      role: 'owner',
      limit: 3,
    });
    expect(mapRoleLimitError(error)).toBe('limitOwner');
  });

  it('maps the last Owner refusal by its code', () => {
    const error = refusal('the minimum for organization role "owner" is 1', {
      code: 'ORGANIZATION_OWNER_REQUIRED',
      role: 'owner',
      limit: 1,
    });
    expect(mapRoleLimitError(error)).toBe('minOwner');
  });

  it('reads the code, never the message', () => {
    expect(mapRoleLimitError(refusal('reworded entirely', { code: 'ORGANIZATION_ADMIN_LIMIT_REACHED' }))).toBe(
      'limitAdmin'
    );
    expect(
      mapRoleLimitError(refusal('the maximum for organization role "admin" is 6', { code: 'CONFLICT' }))
    ).toBeUndefined();
    expect(
      mapRoleLimitError(refusal("Max limit of users reached for role 'admin': 6, cannot assign new user.", {}))
    ).toBeUndefined();
  });

  it('finds the code on any error of the response', () => {
    const error = new ApolloError({
      graphQLErrors: [
        new GraphQLError('forbidden', { extensions: { code: 'FORBIDDEN' } }),
        new GraphQLError('refused', { extensions: { code: 'ORGANIZATION_OWNER_REQUIRED' } }),
      ],
    });
    expect(mapRoleLimitError(error)).toBe('minOwner');
  });

  it('returns undefined for a generic refusal, an inherited property name and a non-Apollo error', () => {
    expect(mapRoleLimitError(refusal('conflict', { code: 'CONFLICT' }))).toBeUndefined();
    expect(mapRoleLimitError(refusal('invalid', { code: 'VALIDATION' }))).toBeUndefined();
    expect(mapRoleLimitError(refusal('odd', { code: 'toString' }))).toBeUndefined();
    expect(mapRoleLimitError(new Error('boom'))).toBeUndefined();
    expect(mapRoleLimitError(undefined)).toBeUndefined();
  });
});
