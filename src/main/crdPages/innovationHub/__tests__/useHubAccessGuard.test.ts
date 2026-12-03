import { ApolloError } from '@apollo/client';
import { renderHook } from '@testing-library/react';
import { describe, expect, test, vi } from 'vitest';

const useNativeHubByIdQueryMock = vi.fn();
vi.mock('@/core/apollo/generated-v2/apollo-hooks', () => ({
  useNativeHubByIdQuery: (opts: unknown) => useNativeHubByIdQueryMock(opts),
}));

const { useHubAccessGuard } = await import('../hooks/useHubAccessGuard');

describe('useHubAccessGuard', () => {
  test('returns loading while the privilege query is in flight', () => {
    useNativeHubByIdQueryMock.mockReturnValue({ data: undefined, loading: true });
    const { result } = renderHook(() => useHubAccessGuard('hub-1'));
    expect(result.current).toEqual({ state: 'loading' });
  });

  test('returns loading when no hub id provided', () => {
    useNativeHubByIdQueryMock.mockReturnValue({ data: undefined, loading: false });
    const { result } = renderHook(() => useHubAccessGuard(undefined));
    expect(result.current).toEqual({ state: 'loading' });
  });

  test('returns allowed when the server admits update', () => {
    useNativeHubByIdQueryMock.mockReturnValue({
      data: { node: { __typename: 'InnovationHub', id: 'hub-1', can: { update: true } } },
      loading: false,
    });
    const { result } = renderHook(() => useHubAccessGuard('hub-1'));
    expect(result.current).toEqual({ state: 'allowed' });
  });

  test('returns denied with the canonical hub path when the server refuses update', () => {
    useNativeHubByIdQueryMock.mockReturnValue({
      data: {
        node: {
          __typename: 'InnovationHub',
          id: 'hub-1',
          url: '/hub/demo-name-id',
          subdomain: 'demo',
          can: { update: false },
        },
      },
      loading: false,
    });
    const { result } = renderHook(() => useHubAccessGuard('hub-1'));
    expect(result.current).toEqual({ state: 'denied', redirectTo: '/hub/demo-name-id' });
  });

  test('returns refused with the read error, never a redirect, when the privilege read is refused', () => {
    const refusal = new ApolloError({ graphQLErrors: [{ message: 'not served', extensions: { code: 'VALIDATION' } }] });
    useNativeHubByIdQueryMock.mockReturnValue({ data: undefined, loading: false, error: refusal });
    const { result } = renderHook(() => useHubAccessGuard('hub-1'));
    expect(result.current).toEqual({ state: 'refused', error: refusal });
  });

  test('returns denied with platform-home redirect when hub data is missing after loading', () => {
    // Query has finished (loading=false) but the hub came back undefined — the
    // hub is gone, the id is wrong, or the viewer can't see it exists. We have
    // no hub slug to redirect to, so the guard must terminate at `/` rather
    // than report `loading` forever.
    useNativeHubByIdQueryMock.mockReturnValue({
      data: { node: null },
      loading: false,
    });
    const { result } = renderHook(() => useHubAccessGuard('hub-1'));
    expect(result.current).toEqual({ state: 'denied', redirectTo: '/' });
  });
});
