import { act, renderHook, waitFor } from '@testing-library/react';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { runMatrixLogoutCleanup } from '@/core/matrix/logoutCleanup';
import { useIdTokenHint } from './useIdTokenHint';
import { useOidcSessionStatus } from './useOidcSessionStatus';

vi.mock('@/core/matrix/logoutCleanup', () => ({ runMatrixLogoutCleanup: vi.fn() }));
vi.mock('@/domain/platform/config/useConfig', () => ({
  useConfig: () => ({ authentication: { issuer: 'https://identity.example.test/' } }),
}));

const probeAnswers = (respond: () => Promise<Response>) => vi.spyOn(globalThis, 'fetch').mockImplementation(respond);

const respond = (status: number, body?: unknown) =>
  vi.stubGlobal(
    'fetch',
    vi.fn().mockResolvedValue({ ok: status >= 200 && status < 300, status, json: () => Promise.resolve(body) })
  );

describe('useOidcSessionStatus', () => {
  beforeEach(() => {
    vi.mocked(runMatrixLogoutCleanup).mockReset().mockResolvedValue(undefined);
  });

  afterEach(() => {
    vi.restoreAllMocks();
    vi.unstubAllGlobals();
  });

  it('runs the Matrix sign-out cleanup when the Alkemio session is gone', async () => {
    probeAnswers(() => Promise.resolve(new Response(null, { status: 401 })));

    const { result } = renderHook(() => useOidcSessionStatus());

    await waitFor(() => expect(result.current.loading).toBe(false));
    expect(result.current.active).toBe(false);
    expect(runMatrixLogoutCleanup).toHaveBeenCalledTimes(1);
  });

  it('finishes the Matrix cleanup before reporting the session gone', async () => {
    const probe = probeAnswers(() => Promise.resolve(new Response(null, { status: 401 })));
    let finishCleanup: () => void = () => {};
    vi.mocked(runMatrixLogoutCleanup).mockImplementation(
      () =>
        new Promise<void>(resolve => {
          finishCleanup = resolve;
        })
    );

    const { result } = renderHook(() => useOidcSessionStatus());

    await waitFor(() => expect(runMatrixLogoutCleanup).toHaveBeenCalledTimes(1));
    expect(probe).toHaveBeenCalledTimes(1);
    expect(result.current.loading).toBe(true);

    finishCleanup();

    await waitFor(() => expect(result.current.loading).toBe(false));
    expect(result.current.active).toBe(false);
  });

  it.each([
    ['the probe request fails', () => Promise.reject(new TypeError('Failed to fetch')), false],
    ['the probe answers 500', () => Promise.resolve(new Response(null, { status: 500 })), false],
    ['the probe answers 200', () => Promise.resolve(new Response(null, { status: 200 })), true],
  ])('leaves the Matrix session alone when the probe fails for another reason (%s)', async (_case, respond, active) => {
    probeAnswers(respond);

    const { result } = renderHook(() => useOidcSessionStatus());

    await waitFor(() => expect(result.current.loading).toBe(false));
    expect(result.current.active).toBe(active);
    expect(result.current.unavailable).toBe(!active);
    expect(runMatrixLogoutCleanup).not.toHaveBeenCalled();
  });

  it('retries an unavailable probe without logging out the Matrix session', async () => {
    const fetch = probeAnswers(() => Promise.resolve(new Response(null, { status: 503 })));
    const { result } = renderHook(() => useOidcSessionStatus());
    await waitFor(() => expect(result.current.unavailable).toBe(true));
    fetch.mockResolvedValue(new Response('{}', { status: 200 }));
    act(() => result.current.retry());
    await waitFor(() => expect(result.current).toMatchObject({ active: true, loading: false, unavailable: false }));
    expect(fetch).toHaveBeenCalledTimes(2);
    expect(runMatrixLogoutCleanup).not.toHaveBeenCalled();
  });

  it('reads second_factor_required from the id-token-hint answer', async () => {
    respond(200, { id_token: 'jwt', second_factor_required: true });

    const { result } = renderHook(() => useOidcSessionStatus());

    await waitFor(() => expect(result.current.loading).toBe(false));
    expect(fetch).toHaveBeenCalledExactlyOnceWith('/api/auth/oidc/id-token-hint', {
      credentials: 'include',
      cache: 'no-store',
      headers: { Accept: 'application/json' },
    });
    expect(result.current).toMatchObject({
      active: true,
      loading: false,
      secondFactorRequired: true,
      unavailable: false,
    });
  });

  it('fetches the logout token from the platform BFF with a separate issuer', async () => {
    respond(200, { id_token: 'jwt' });
    const { result } = renderHook(useIdTokenHint);

    await act(async () => {
      expect(await result.current.fetchIdTokenHint()).toBe('jwt');
    });
    expect(fetch).toHaveBeenCalledExactlyOnceWith('/api/auth/oidc/id-token-hint', {
      credentials: 'include',
      cache: 'no-store',
      headers: { Accept: 'application/json' },
    });
  });

  it('is not refused when the flag is false or absent', async () => {
    respond(200, { id_token: 'jwt' });

    const { result } = renderHook(() => useOidcSessionStatus());

    await waitFor(() => expect(result.current.loading).toBe(false));
    expect(result.current.secondFactorRequired).toBe(false);
  });

  it('is neither active nor refused without a session', async () => {
    respond(401);

    const { result } = renderHook(() => useOidcSessionStatus());

    await waitFor(() => expect(result.current.loading).toBe(false));
    expect(result.current).toMatchObject({
      active: false,
      loading: false,
      secondFactorRequired: false,
      unavailable: false,
    });
  });
});
