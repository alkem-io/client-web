import { act, renderHook } from '@testing-library/react';
import { beforeEach, describe, expect, test, vi } from 'vitest';
import useAccountOwnerByUrl from './useAccountOwnerByUrl';

let data: { resolve: { state: string; remainder: string[]; node?: unknown } } | undefined;
vi.mock('@/core/apollo/generated-v2/apollo-hooks', () => ({
  useNativeTransferOwnerQuery: ({ skip }: { skip: boolean }) => ({ data: skip ? undefined : data, loading: false }),
}));

beforeEach(() => {
  data = undefined;
});

describe('useAccountOwnerByUrl', () => {
  test('returns neither owner nor error before a URL is submitted', () => {
    const { result } = renderHook(useAccountOwnerByUrl);
    expect(result.current.accountOwner).toBeUndefined();
    expect(result.current.ownerError).toBeUndefined();
    expect(result.current.ownerLoading).toBe(false);
  });

  test.each(['User', 'Organization'])('resolves an eligible %s owner', __typename => {
    data = {
      resolve: {
        state: 'OK',
        remainder: [],
        node: {
          __typename,
          about: { displayName: 'Host' },
          account: { id: 'account-1', canAcceptTransfer: true },
        },
      },
    };
    const { result } = renderHook(useAccountOwnerByUrl);
    act(() => result.current.submit('https://alkemio.test/host'));
    expect(result.current.accountOwner).toEqual({ name: 'Host', accountId: 'account-1' });
    expect(result.current.ownerError).toBeUndefined();
  });

  test.each([null, { id: 'account-1', canAcceptTransfer: false }])(
    'refuses an unavailable target account (%o)',
    account => {
      data = { resolve: { state: 'OK', remainder: [], node: { __typename: 'User', account } } };
      const { result } = renderHook(useAccountOwnerByUrl);
      act(() => result.current.submit('https://alkemio.test/user/alice'));
      expect(result.current.ownerError).toBe('pages.admin.transferSpace.accountNotAccessible');
      expect(result.current.accountOwner).toBeUndefined();
    }
  );

  test.each([
    [{ state: 'OK', remainder: [], node: { __typename: 'Space' } }, 'urlNotUserOrOrg'],
    [{ state: 'NOT_FOUND', remainder: [] }, 'urlNotFound'],
  ])('reports an invalid owner URL (%o)', (resolve, error) => {
    data = { resolve };
    const { result } = renderHook(useAccountOwnerByUrl);
    act(() => result.current.submit('https://alkemio.test/nope'));
    expect(result.current.ownerError).toBe(`pages.admin.transferSpace.${error}`);
  });
});
