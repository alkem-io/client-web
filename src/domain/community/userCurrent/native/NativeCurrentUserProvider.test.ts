import { ApolloError } from '@apollo/client';
import { renderHook } from '@testing-library/react';
import { createElement, type PropsWithChildren } from 'react';
import { describe, expect, it, vi } from 'vitest';
import type { V2FoundationQuery } from '@/core/apollo/generated-v2/graphql-schema';
import { memberFoundationTestData } from '@/core/foundation/foundationTestData';
import { NativeFoundationContext } from '@/core/foundation/NativeFoundationProvider';
import { useCurrentUserContext } from '../useCurrentUserContext';
import { NativeCurrentUserProvider, toCurrentUserModel } from './NativeCurrentUserProvider';

type Viewer = V2FoundationQuery['viewer'];
const viewerWith = (entitlements: NonNullable<Viewer['account']>['entitlements']): Viewer => {
  const viewer = memberFoundationTestData().viewer;
  return { ...viewer, account: viewer.account ? { ...viewer.account, entitlements } : viewer.account };
};

describe('toCurrentUserModel — account entitlements', () => {
  it('lists the entitlements with remaining capacity', () => {
    const model = toCurrentUserModel(
      viewerWith([
        { __typename: 'Entitlement', name: 'account-space-free', limit: 1, usage: 0 },
        { __typename: 'Entitlement', name: 'account-space-plus', limit: 1, usage: 1 },
        { __typename: 'Entitlement', name: 'account-virtual-contributor', limit: null, usage: 3 },
      ]),
      false
    );
    expect(model.accountEntitlements).toEqual(['account-space-free', 'account-virtual-contributor']);
  });

  it('treats hidden entitlements (null without READ_LICENSE) as none, without failing the boot', () => {
    const model = toCurrentUserModel(viewerWith(null), false);
    expect(model.accountEntitlements).toEqual([]);
    expect(model.accountId).toBe('00000000-0000-0000-0000-000000000053');
  });
});

describe('toCurrentUserModel — language offer answer', () => {
  const viewerWithSettings = (settings: Record<string, unknown>): Viewer => {
    const viewer = memberFoundationTestData().viewer;
    return { ...viewer, actor: viewer.actor ? { ...viewer.actor, settings } : viewer.actor };
  };

  it('reads an absent answer as unanswered, so a loaded user is offered (undefined would mean still loading)', () => {
    const model = toCurrentUserModel(viewerWithSettings({ dashboard: { activity_view: true } }), false);
    expect(model.userModel?.settings?.languageOfferAnswered).toBe(false);
    expect(model.userModel?.settings?.language).toBeUndefined();
  });

  it('reads the stored answer and language', () => {
    const model = toCurrentUserModel(viewerWithSettings({ language: 'nl', language_offer_answered: true }), false);
    expect(model.userModel?.settings?.languageOfferAnswered).toBe(true);
    expect(model.userModel?.settings?.language).toBe('nl');
  });

  it('has no user, so no answer, while the viewer is not loaded', () => {
    expect(toCurrentUserModel(undefined, true).userModel).toBeUndefined();
  });
});

describe('NativeCurrentUserProvider admission', () => {
  it.each([
    [503, 'SESSION_STORE_UNAVAILABLE', true],
    [503, 'UNAVAILABLE', false],
    [401, 'UNAUTHENTICATED', false],
  ])('HTTP %i / %s sets pending=%s', (statusCode, code, pending) => {
    const error = new ApolloError({
      networkError: Object.assign(new Error('network response'), {
        statusCode,
        result: { errors: [{ extensions: { code } }] },
      }),
    });
    const wrapper = ({ children }: PropsWithChildren) =>
      createElement(
        NativeFoundationContext.Provider,
        { value: { data: undefined, loading: false, error, refetch: vi.fn() } },
        createElement(NativeCurrentUserProvider, null, children)
      );
    const { result } = renderHook(useCurrentUserContext, { wrapper });
    expect(result.current.loading).toBe(pending);
    expect(result.current.isAuthenticated).toBe(false);
  });
});
