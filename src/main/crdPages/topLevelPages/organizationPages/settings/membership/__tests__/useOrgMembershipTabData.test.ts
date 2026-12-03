import { act, renderHook } from '@testing-library/react';
import { beforeEach, describe, expect, it, vi } from 'vitest';

const mockLeave = vi.fn();

vi.mock('@/core/apollo/generated-v2/apollo-hooks', () => ({
  useV2LeaveMutation: () => [mockLeave],
}));

import useOrgMembershipTabData from '../useOrgMembershipTabData';

const SUBSPACE_LEAVE = { membershipId: 'sub-1', spaceId: 'sub-1', displayName: 'Garden Patch' };

beforeEach(() => {
  mockLeave.mockReset().mockResolvedValue({ data: {} });
});

describe('useOrgMembershipTabData — Leave', () => {
  it('sends the exact subspace and organization IDs', async () => {
    const refetch = vi.fn().mockResolvedValue(undefined);
    const { result } = renderHook(() => useOrgMembershipTabData('org-1', refetch));
    act(() => {
      result.current.onRequestLeave(SUBSPACE_LEAVE);
    });

    await act(async () => {
      await result.current.onConfirmLeave();
    });

    expect(mockLeave).toHaveBeenCalledWith({
      variables: { resource: 'sub-1', actor: 'org-1' },
    });
    expect(refetch).toHaveBeenCalledTimes(1);
    expect(result.current.pendingLeave).toBeNull();
  });

  it('rejects when the mutation fails, still clearing the dialog and refreshing the list', async () => {
    mockLeave.mockRejectedValue(new Error('Leave failed'));
    const refetch = vi.fn().mockResolvedValue(undefined);
    const { result } = renderHook(() => useOrgMembershipTabData('org-1', refetch));
    act(() => {
      result.current.onRequestLeave(SUBSPACE_LEAVE);
    });

    await act(async () => {
      await expect(result.current.onConfirmLeave()).rejects.toThrow('Leave failed');
    });

    expect(refetch).toHaveBeenCalledTimes(1);
    expect(result.current.pendingLeave).toBeNull();
  });

  it('resolves when the leave succeeded even though the refetch failed', async () => {
    const refetch = vi.fn().mockRejectedValue(new Error('Network blip'));
    const { result } = renderHook(() => useOrgMembershipTabData('org-1', refetch));
    act(() => {
      result.current.onRequestLeave(SUBSPACE_LEAVE);
    });

    await act(async () => {
      await expect(result.current.onConfirmLeave()).resolves.toBeUndefined();
    });

    expect(refetch).toHaveBeenCalledTimes(1);
    expect(result.current.pendingLeave).toBeNull();
    expect(result.current.isLeaving).toBe(false);
  });

  it('rejects with the leave error, not the refetch error, when both fail', async () => {
    mockLeave.mockRejectedValue(new Error('Leave failed'));
    const refetch = vi.fn().mockRejectedValue(new Error('Network blip'));
    const { result } = renderHook(() => useOrgMembershipTabData('org-1', refetch));
    act(() => {
      result.current.onRequestLeave(SUBSPACE_LEAVE);
    });

    await act(async () => {
      await expect(result.current.onConfirmLeave()).rejects.toThrow('Leave failed');
    });
  });

  it('reports isLeaving for the whole sequence, from leave until the list is refetched', async () => {
    let settleRefetch: (value: unknown) => void = () => {};
    const refetch = vi.fn().mockReturnValue(
      new Promise(resolve => {
        settleRefetch = resolve;
      })
    );
    const { result } = renderHook(() => useOrgMembershipTabData('org-1', refetch));
    act(() => {
      result.current.onRequestLeave(SUBSPACE_LEAVE);
    });
    expect(result.current.isLeaving).toBe(false);

    let confirming: Promise<void> = Promise.resolve();
    act(() => {
      confirming = result.current.onConfirmLeave();
    });
    expect(result.current.isLeaving).toBe(true);
    expect(result.current.pendingLeave).toEqual(SUBSPACE_LEAVE);

    await act(async () => {
      await Promise.resolve();
    });
    expect(mockLeave).toHaveBeenCalledTimes(1);
    expect(result.current.isLeaving).toBe(true);
    expect(result.current.pendingLeave).toEqual(SUBSPACE_LEAVE);

    await act(async () => {
      settleRefetch(undefined);
      await confirming;
    });
    expect(result.current.isLeaving).toBe(false);
    expect(result.current.pendingLeave).toBeNull();
  });

  it('never clears a leave requested for another card while an earlier one was settling', async () => {
    let settleRemoval: (value: unknown) => void = () => {};
    mockLeave.mockReturnValue(
      new Promise(resolve => {
        settleRemoval = resolve;
      })
    );
    const OTHER_LEAVE = { membershipId: 'space-1', spaceId: 'space-1', displayName: 'Garden Space' };
    const { result } = renderHook(() => useOrgMembershipTabData('org-1'));
    act(() => {
      result.current.onRequestLeave(SUBSPACE_LEAVE);
    });

    let confirming: Promise<void> = Promise.resolve();
    await act(async () => {
      confirming = result.current.onConfirmLeave();
    });
    act(() => {
      result.current.onRequestLeave(OTHER_LEAVE);
    });
    await act(async () => {
      settleRemoval({ data: {} });
      await confirming;
    });

    expect(result.current.pendingLeave).toEqual(OTHER_LEAVE);
    expect(result.current.isLeaving).toBe(false);
  });

  it('removes the organization the leave was requested for, even if the page has moved to another', async () => {
    const { result, rerender } = renderHook(({ orgId }) => useOrgMembershipTabData(orgId), {
      initialProps: { orgId: 'org-1' },
    });
    act(() => {
      result.current.onRequestLeave(SUBSPACE_LEAVE);
    });
    rerender({ orgId: 'org-2' });

    await act(async () => {
      await result.current.onConfirmLeave();
    });

    expect(mockLeave).toHaveBeenCalledWith({
      variables: { resource: 'sub-1', actor: 'org-1' },
    });
  });

  it('rejects rather than resolving when nothing is pending', async () => {
    const { result } = renderHook(() => useOrgMembershipTabData('org-1'));
    await act(async () => {
      await expect(result.current.onConfirmLeave()).rejects.toThrow();
    });
    expect(mockLeave).not.toHaveBeenCalled();
  });

  it('cancel clears the pending leave without any request', () => {
    const refetch = vi.fn();
    const { result } = renderHook(() => useOrgMembershipTabData('org-1', refetch));
    act(() => {
      result.current.onRequestLeave(SUBSPACE_LEAVE);
    });
    expect(result.current.pendingLeave).toEqual(SUBSPACE_LEAVE);

    act(() => {
      result.current.onCancelLeave();
    });

    expect(result.current.pendingLeave).toBeNull();
    expect(mockLeave).not.toHaveBeenCalled();
    expect(refetch).not.toHaveBeenCalled();
  });
});

describe('useOrgMembershipTabData — search / filter', () => {
  it('updates search and filter independently and clears both', () => {
    const { result } = renderHook(() => useOrgMembershipTabData('org-1'));
    act(() => {
      result.current.onSearchChange('garden');
      result.current.onFilterChange('subspaces');
    });
    expect(result.current.search).toBe('garden');
    expect(result.current.filter).toBe('subspaces');

    act(() => {
      result.current.onClearFilters();
    });
    expect(result.current.search).toBe('');
    expect(result.current.filter).toBe('all');
  });
});
