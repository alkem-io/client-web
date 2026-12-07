import { act, renderHook } from '@testing-library/react';
import { describe, expect, test, vi } from 'vitest';
import useTransferSpace from './useTransferSpace';

const { transfer, reset } = vi.hoisted(() => ({ transfer: vi.fn(), reset: vi.fn() }));
let accountOwner: { name: string; accountId: string } | undefined;

vi.mock('../shared/useTransferResource', () => ({
  useTransferResource: () => ({ resource: { id: 'space-1' }, handleTransfer: transfer }),
}));
vi.mock('../shared/useAccountOwnerByUrl', () => ({
  default: () => ({ accountOwner, reset }),
}));

describe('useTransferSpace', () => {
  test('does not send a transfer without an eligible target', async () => {
    accountOwner = undefined;
    const { result } = renderHook(useTransferSpace);
    await act(result.current.handleTransfer);
    expect(transfer).not.toHaveBeenCalled();
  });

  test('clears the target after a successful transfer', async () => {
    accountOwner = { name: 'Alice', accountId: 'account-1' };
    transfer.mockResolvedValueOnce(true);
    const { result } = renderHook(useTransferSpace);
    await act(result.current.handleTransfer);
    expect(transfer).toHaveBeenCalledWith('account-1');
    expect(reset).toHaveBeenCalledTimes(1);
  });

  test('keeps the target after a refused transfer', async () => {
    accountOwner = { name: 'Alice', accountId: 'account-1' };
    transfer.mockResolvedValueOnce(undefined);
    reset.mockClear();
    const { result } = renderHook(useTransferSpace);
    await act(result.current.handleTransfer);
    expect(reset).not.toHaveBeenCalled();
  });
});
