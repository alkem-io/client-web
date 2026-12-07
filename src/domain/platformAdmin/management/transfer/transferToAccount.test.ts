import { ApolloError } from '@apollo/client';
import { act, renderHook } from '@testing-library/react';
import { beforeEach, describe, expect, it, vi } from 'vitest';
import { useTransferResource } from './shared/useTransferResource';

const { transfer, notify, handleError } = vi.hoisted(() => ({
  transfer: vi.fn(),
  notify: vi.fn(),
  handleError: vi.fn(),
}));
vi.mock('react-i18next', () => ({ useTranslation: () => ({ t: (key: string) => key }) }));
vi.mock('@/core/ui/notifications/useNotification', () => ({ useNotification: () => notify }));
vi.mock('@/core/apollo/hooks/useApolloErrorHandler', () => ({ useApolloErrorHandler: () => handleError }));

let node: { __typename: string; id: string; depth?: number };
vi.mock('@/core/apollo/generated-v2/apollo-hooks', () => ({
  useNativeTransferSourceQuery: ({ skip }: { skip: boolean }) => ({
    data: skip ? undefined : { resolve: { state: 'OK', remainder: [], node } },
    loading: false,
  }),
  useNativeTransferResourceMutation: () => [transfer, { loading: false }],
}));

beforeEach(() => {
  vi.clearAllMocks();
});

describe('transfer to account', () => {
  it.each([
    ['Space', 'transferSpace'],
    ['InnovationPack', 'transferPack'],
    ['InnovationHub', 'transferHub'],
    ['Agent', 'transferVc'],
  ] as const)('uses the same mutation and keeps the %s ID', async (type, key) => {
    node = { __typename: type, id: 'resource-1', depth: 0 };
    const { result } = renderHook(() => useTransferResource(type));
    act(() => result.current.handleResolve('https://alkemio.test/resource'));
    expect(result.current.resource?.id).toBe('resource-1');

    await act(async () => {
      await result.current.handleTransfer('account-2');
    });

    expect(transfer).toHaveBeenCalledExactlyOnceWith({ variables: { id: 'resource-1', account: 'account-2' } });
    expect(notify).toHaveBeenCalledExactlyOnceWith(`pages.admin.${key}.successMessage`, 'success');
    expect(result.current.resource).toBeUndefined();
  });

  it('keeps the source selected and reports a refusal once', async () => {
    node = { __typename: 'InnovationHub', id: 'hub-1' };
    const failure = new ApolloError({ graphQLErrors: [{ message: 'Target cannot accept', extensions: {} }] });
    transfer.mockRejectedValueOnce(failure);
    const { result } = renderHook(() => useTransferResource('InnovationHub'));
    act(() => result.current.handleResolve('https://alkemio.test/hub'));

    await act(async () => {
      await result.current.handleTransfer('account-2');
    });

    expect(handleError).toHaveBeenCalledExactlyOnceWith(failure);
    expect(notify).not.toHaveBeenCalled();
    expect(result.current.resource?.id).toBe('hub-1');
  });

  it('disallows a subspace', async () => {
    node = { __typename: 'Space', id: 'subspace-1', depth: 1 };
    const { result } = renderHook(() => useTransferResource('Space'));
    act(() => result.current.handleResolve('https://alkemio.test/space/subspace'));
    expect(result.current.error).toBe('pages.admin.transferSpace.notL0Space');

    await act(async () => {
      await result.current.handleTransfer('account-2');
    });
    expect(transfer).not.toHaveBeenCalled();
  });
});
