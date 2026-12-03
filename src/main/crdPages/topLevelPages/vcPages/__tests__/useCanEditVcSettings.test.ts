import { renderHook } from '@testing-library/react';
import { describe, expect, it, vi } from 'vitest';
import { useV2VcIdentityQuery } from '@/core/apollo/generated-v2/apollo-hooks';
import useCanEditVcSettings from '../useCanEditVcSettings';

vi.mock('@/core/apollo/generated-v2/apollo-hooks', () => ({
  useV2VcIdentityQuery: vi.fn(),
}));

const mocked = vi.mocked(useV2VcIdentityQuery);

const buildResult = (update: boolean | undefined, loading = false) =>
  ({
    loading,
    data:
      update === undefined
        ? undefined
        : {
            node: {
              id: 'vc-1',
              entityType: 'virtual_contributor',
              can: { privileges: update ? ['UPDATE'] : ['READ'] },
            },
          },
  }) as unknown as ReturnType<typeof useV2VcIdentityQuery>;

describe('useCanEditVcSettings', () => {
  it('returns true when the viewer holds the Update privilege', () => {
    mocked.mockReturnValue(buildResult(true));

    const { result } = renderHook(() => useCanEditVcSettings('vc-1'));
    expect(result.current.canEditSettings).toBe(true);
    expect(result.current.hasUpdatePrivilege).toBe(true);
  });

  it('returns false when the viewer lacks the Update privilege', () => {
    mocked.mockReturnValue(buildResult(false));

    const { result } = renderHook(() => useCanEditVcSettings('vc-1'));
    expect(result.current.canEditSettings).toBe(false);
    expect(result.current.hasUpdatePrivilege).toBe(false);
  });

  it('returns false for an anonymous viewer (no privileges)', () => {
    mocked.mockReturnValue(buildResult(undefined));

    const { result } = renderHook(() => useCanEditVcSettings('vc-1'));
    expect(result.current.canEditSettings).toBe(false);
    expect(result.current.hasUpdatePrivilege).toBe(false);
  });

  it('propagates the loading state from the underlying query', () => {
    mocked.mockReturnValue(buildResult(undefined, true));

    const { result } = renderHook(() => useCanEditVcSettings('vc-1'));
    expect(result.current.loading).toBe(true);
    expect(result.current.canEditSettings).toBe(false);
  });

  it('skips the query and returns false when vcId is undefined', () => {
    mocked.mockReturnValue(buildResult(undefined, false));

    const { result } = renderHook(() => useCanEditVcSettings(undefined));
    expect(result.current.canEditSettings).toBe(false);
    expect(result.current.hasUpdatePrivilege).toBe(false);
    // The hook still called useV2VcIdentityQuery, but with skip: true.
    expect(mocked).toHaveBeenCalled();
    const lastCallArgs = mocked.mock.calls[mocked.mock.calls.length - 1]?.[0];
    expect(lastCallArgs?.skip).toBe(true);
  });
});
