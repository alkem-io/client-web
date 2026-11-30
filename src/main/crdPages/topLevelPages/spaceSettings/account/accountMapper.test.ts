import { describe, expect, it } from 'vitest';
import { PlanScope, SpaceStatus } from '@/core/apollo/generated-v2/graphql-schema';
import { type AccountSpace, mapAccountHost, mapAccountPlan, mapAccountVisibility } from './accountMapper';

// Upstream's #10187 mapper cases on the native Space: status, host (actorType + About) and plan assignments.
const space = (overrides: Record<string, unknown> = {}) =>
  ({ id: 's1', planAssignments: [], host: null, ...overrides }) as unknown as AccountSpace;

const DAY = 86_400_000;
const now = Date.UTC(2026, 10, 30);
const assignment = (name: string, scope: PlanScope, sortOrder: number, expiresAt: string | null = null) => ({
  plan: { name, scope, sortOrder },
  expiresAt,
});

describe('mapAccountVisibility (spec 045 FR-024b)', () => {
  it.each([
    [SpaceStatus.Active, 'active'],
    [SpaceStatus.Archived, 'archived'],
    [SpaceStatus.Demo, 'demo'],
    [SpaceStatus.Inactive, 'inactive'],
  ])('maps %s to %s', (input, expected) => {
    expect(mapAccountVisibility(input)).toBe(expected);
  });

  it('returns null before the space has loaded', () => {
    expect(mapAccountVisibility(undefined)).toBeNull();
  });
});

describe('mapAccountHost (spec 045 FR-024b)', () => {
  const withHost = (actorType: string) =>
    space({
      host: {
        actorType,
        about: {
          displayName: 'Acme',
          avatar: [{ namespace: 'profile', name: 'avatar', value: { file_id: 'f1' } }],
        },
      },
    });

  it.each([
    ['organization', 'organization'],
    ['user', 'user'],
    ['virtual_contributor', 'virtualContributor'],
  ])('maps a %s host to the %s type', (actorType, expected) => {
    expect(mapAccountHost(withHost(actorType))).toEqual({
      displayName: 'Acme',
      avatarUrl: '/api/files/f1',
      type: expected,
    });
  });

  it('leaves the type out for any other actor', () => {
    expect(mapAccountHost(withHost('account'))?.type).toBeNull();
  });

  it('returns null without a host profile', () => {
    expect(mapAccountHost(space())).toBeNull();
  });
});

describe('mapAccountPlan', () => {
  it('returns null with no active space plan', () => {
    expect(mapAccountPlan(space(), now)).toBeNull();
  });

  it('ignores a plan that is not a space plan', () => {
    expect(mapAccountPlan(space({ planAssignments: [assignment('Account', PlanScope.Account, 9)] }), now)).toBeNull();
  });

  it('names the highest space plan, without days left when it never expires', () => {
    const planAssignments = [assignment('Free', PlanScope.Space, 1), assignment('Plus', PlanScope.Space, 2)];
    expect(mapAccountPlan(space({ planAssignments }), now)).toEqual({ name: 'Plus', features: [], daysLeft: null });
  });

  it('counts the days left, and drops a plan that has expired', () => {
    const soon = new Date(now + 2.5 * DAY).toISOString();
    const past = new Date(now - DAY).toISOString();
    expect(
      mapAccountPlan(space({ planAssignments: [assignment('Plus', PlanScope.Space, 2, soon)] }), now)?.daysLeft
    ).toBe(3);
    expect(mapAccountPlan(space({ planAssignments: [assignment('Plus', PlanScope.Space, 2, past)] }), now)).toBeNull();
  });
});
