import { beforeEach, describe, expect, it, vi } from 'vitest';

const pointer = vi.fn();
const verdict = vi.fn();
vi.mock('@/core/apollo/generated-v2/apollo-hooks', () => ({
  useNativeLicensingPointerQuery: (...args: unknown[]) => pointer(...args),
  useNativeLicensingPrivilegesQuery: (...args: unknown[]) => verdict(...args),
}));

import useCanManageLicensePlans, { useLicensePlanAuthority } from './useCanManageLicensePlans';

beforeEach(() => {
  pointer.mockReturnValue({ data: { config: { pointers: { licensing: 'licensing-node' } } } });
  verdict.mockReturnValue({ data: { node: { __typename: 'GenericNode', privileges: ['READ', 'GRANT'] } } });
});

describe('useCanManageLicensePlans', () => {
  it('uses the served licensing node and its GRANT verdict', () => {
    expect(useCanManageLicensePlans()).toBe(true);
    expect(verdict).toHaveBeenLastCalledWith(
      expect.objectContaining({ variables: { id: 'licensing-node' }, fetchPolicy: 'cache-first' })
    );
  });

  it('does not enable the action for a read-only verdict', () => {
    verdict.mockReturnValue({ data: { node: { __typename: 'GenericNode', privileges: ['READ'] } } });
    expect(useLicensePlanAuthority()).toEqual({ allowed: false, unavailable: false });
  });

  it('skips the verdict while the configuration pointer is loading', () => {
    pointer.mockReturnValue({ loading: true });
    verdict.mockReturnValue({});
    expect(useLicensePlanAuthority()).toEqual({ allowed: false, unavailable: false });
    expect(verdict).toHaveBeenLastCalledWith(expect.objectContaining({ skip: true }));
  });

  it('reports an unavailable verdict even if a cached permission remains', () => {
    verdict.mockReturnValue({
      data: { node: { __typename: 'GenericNode', privileges: ['GRANT'] } },
      error: new Error('unavailable'),
    });
    expect(useLicensePlanAuthority()).toEqual({ allowed: false, unavailable: true });
  });
});
