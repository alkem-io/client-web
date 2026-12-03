import { act, renderHook } from '@testing-library/react';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { LOGOUT_SIGN_IN_AGAIN_KEY } from '@/core/auth/authentication/constants/authentication.constants';
import { useLogoutUrl } from './useLogoutUrl';

const { getFlow, endKratosSsoSession, fetchIdTokenHint } = vi.hoisted(() => ({
  getFlow: vi.fn(),
  endKratosSsoSession: vi.fn(),
  fetchIdTokenHint: vi.fn(),
}));
vi.mock('./useKratosLogout', () => ({
  useKratosLogout: () => ({ getKratosLogoutUrl: getFlow, endKratosSsoSession }),
}));
vi.mock('./useIdTokenHint', () => ({ useIdTokenHint: () => ({ fetchIdTokenHint }) }));
const fetchLogout = vi.fn<typeof fetch>();
const logoutPath = `/api/auth/oidc/logout?${new URLSearchParams({ post_logout_redirect_uri: `${window.location.origin}/logout` })}`;
const hintedLogoutPath = `/api/auth/oidc/logout?${new URLSearchParams({ id_token_hint: 'id-token', post_logout_redirect_uri: `${window.location.origin}/logout` })}`;
const KRATOS_LOGOUT_URL = 'https://identity.test/self-service/logout?token=1';

beforeEach(() => {
  sessionStorage.clear();
  fetchLogout.mockReset();
  getFlow.mockReset().mockResolvedValue({ kind: 'no-session' });
  endKratosSsoSession.mockReset().mockResolvedValue('ended');
  fetchIdTokenHint.mockReset().mockResolvedValue('id-token');
  vi.stubGlobal('fetch', fetchLogout);
});
afterEach(() => vi.unstubAllGlobals());

describe('the retained RP/Hydra then Kratos logout flow', () => {
  it('starts the normal RP leg from the admitted requester session with its id_token_hint', async () => {
    const { result } = renderHook(useLogoutUrl);
    await act(() => result.current.getLogoutUrl(true));
    expect(result.current.outcome).toEqual({ kind: 'redirect', url: hintedLogoutPath });
    expect(fetchIdTokenHint).toHaveBeenCalledTimes(1);
    expect(fetchLogout).not.toHaveBeenCalled();
    expect(getFlow).not.toHaveBeenCalled();
  });

  it('still takes the RP leg without the hint when the id_token_hint read fails, as upstream logs out anyway', async () => {
    fetchIdTokenHint.mockRejectedValue(new Error('id-token-hint request failed with status 503'));
    const { result } = renderHook(useLogoutUrl);
    await act(() => result.current.getLogoutUrl(true));
    expect(result.current.outcome).toEqual({ kind: 'redirect', url: logoutPath });
    expect(result.current.error).toBeUndefined();
    expect(fetchLogout).not.toHaveBeenCalled();
  });

  it('on a Hydra return or already-ended BFF, completes only after an actual Kratos no-session outcome', async () => {
    fetchLogout.mockResolvedValueOnce(new Response(null, { status: 204 }));
    const { result } = renderHook(useLogoutUrl);
    await act(() => result.current.getLogoutUrl(false));
    expect(fetchLogout).toHaveBeenCalledExactlyOnceWith(logoutPath, { credentials: 'include', redirect: 'manual' });
    expect(getFlow).toHaveBeenCalledTimes(1);
    expect(result.current.outcome).toEqual({ kind: 'cleared' });
    expect(result.current.error).toBeUndefined();
  });

  it('uses the provider-issued URL for a live Kratos session without claiming it has completed', async () => {
    fetchLogout.mockResolvedValueOnce(new Response(null, { status: 204 }));
    getFlow.mockResolvedValue({ kind: 'redirect', url: 'https://identity.test/provider-issued-logout' });
    const { result } = renderHook(useLogoutUrl);
    await act(() => result.current.getLogoutUrl(false));
    expect(result.current.outcome).toEqual({ kind: 'redirect', url: 'https://identity.test/provider-issued-logout' });
    expect(result.current.error).toBeUndefined();
  });

  it('does not turn an unavailable BFF action into a completed logout', async () => {
    fetchLogout.mockResolvedValue(new Response(null, { status: 503 }));
    const { result } = renderHook(useLogoutUrl);
    await act(() => result.current.getLogoutUrl(false));
    expect(result.current.error).toBeInstanceOf(Error);
    expect(result.current.outcome).toBeUndefined();
    expect(fetchLogout).toHaveBeenCalledTimes(1);
    expect(getFlow).not.toHaveBeenCalled();
  });

  it('does not turn a transport failure into no session', async () => {
    fetchLogout.mockRejectedValue(new TypeError('Network unavailable'));
    const { result } = renderHook(useLogoutUrl);
    await act(() => result.current.getLogoutUrl(false));
    expect(result.current.error).toBeInstanceOf(Error);
    expect(result.current.outcome).toBeUndefined();
    expect(getFlow).not.toHaveBeenCalled();
  });

  it.each([401, 500])('does not interpret an unexpected BFF cleanup status %i as no session', async status => {
    fetchLogout.mockResolvedValueOnce(new Response(null, { status }));
    const { result } = renderHook(useLogoutUrl);
    await act(() => result.current.getLogoutUrl(false));
    expect(result.current.error).toBeInstanceOf(Error);
    expect(result.current.outcome).toBeUndefined();
    expect(getFlow).not.toHaveBeenCalled();
  });

  it('uses the existing logout route for one fresh observation after invalid-session management confirms 204', async () => {
    fetchLogout.mockResolvedValueOnce(new Response(null, { status: 204 }));
    const { result } = renderHook(useLogoutUrl);
    await act(() => result.current.getLogoutUrl('invalid-session'));
    expect(fetchLogout).toHaveBeenCalledExactlyOnceWith(logoutPath, { credentials: 'include', redirect: 'manual' });
    expect(result.current.outcome).toEqual({ kind: 'redirect', url: '/logout' });
    expect(getFlow).not.toHaveBeenCalled();
  });

  it.each(['opaqueredirect', 'basic'])(
    'keeps a consumed %s management redirect unknown and never replays it',
    async type => {
      const response = new Response(null, { status: 302 });
      Object.defineProperty(response, 'type', { value: type });
      if (type === 'opaqueredirect') Object.defineProperty(response, 'status', { value: 0 });
      fetchLogout.mockResolvedValueOnce(response).mockResolvedValue(new Response(null, { status: 204 }));
      const { result } = renderHook(useLogoutUrl);
      await act(() => result.current.getLogoutUrl('invalid-session'));
      expect(result.current.outcome).toEqual({ kind: 'unknown' });
      expect(result.current.error).toBeUndefined();
      await act(() => result.current.getLogoutUrl(false));
      expect(fetchLogout).toHaveBeenCalledTimes(1);
      expect(getFlow).not.toHaveBeenCalled();
      expect(result.current.outcome).toEqual({ kind: 'unknown' });
    }
  );

  it('also preserves an unexpected consumed redirect on the admitted return pass as unknown', async () => {
    const response = new Response(null, { status: 302 });
    Object.defineProperty(response, 'type', { value: 'opaqueredirect' });
    Object.defineProperty(response, 'status', { value: 0 });
    fetchLogout.mockResolvedValueOnce(response);
    const { result } = renderHook(useLogoutUrl);
    await act(() => result.current.getLogoutUrl(false));
    expect(result.current.outcome).toEqual({ kind: 'unknown' });
    expect(getFlow).not.toHaveBeenCalled();
  });

  it('does not report completion when the provider outcome is unknown', async () => {
    fetchLogout.mockResolvedValueOnce(new Response(null, { status: 204 }));
    getFlow.mockResolvedValue({ kind: 'failed' });
    const { result } = renderHook(useLogoutUrl);
    await act(() => result.current.getLogoutUrl(false));
    expect(result.current.error).toBeInstanceOf(Error);
    expect(result.current.outcome).toBeUndefined();
  });

  it('retries an unavailable outcome only on an explicit new invocation', async () => {
    fetchLogout.mockResolvedValueOnce(new Response(null, { status: 503 }));
    const { result } = renderHook(useLogoutUrl);
    await act(() => result.current.getLogoutUrl(false));
    expect(fetchLogout).toHaveBeenCalledTimes(1);
    fetchLogout.mockResolvedValueOnce(new Response(null, { status: 204 }));
    await act(() => result.current.getLogoutUrl(false));
    expect(result.current.error).toBeUndefined();
    expect(result.current.outcome).toEqual({ kind: 'cleared' });
  });
});

describe('a logout asked to sign in again (signInAgain)', () => {
  it('carries the protected return route across the bare Hydra logout return', async () => {
    const returnTo = '/user/me/settings/security?probe=preserved#recovery-codes';
    const { result } = renderHook(useLogoutUrl);
    await act(() => result.current.getLogoutUrl(true, true, returnTo));
    expect(sessionStorage.getItem(LOGOUT_SIGN_IN_AGAIN_KEY)).toBe(returnTo);
    fetchLogout.mockResolvedValueOnce(new Response(null, { status: 204 }));
    const { result: returnPass } = renderHook(useLogoutUrl);
    await act(() => returnPass.current.getLogoutUrl(false));
    expect(returnPass.current.outcome).toEqual({ kind: 'cleared', signInAgain: true, returnTo });
    expect(sessionStorage.getItem(LOGOUT_SIGN_IN_AGAIN_KEY)).toBeNull();
  });

  it('keeps the request across the RP leg, which comes back to a bare /logout, then lands on the sign-in', async () => {
    const { result } = renderHook(useLogoutUrl);
    await act(() => result.current.getLogoutUrl(true, true));
    expect(result.current.outcome).toEqual({ kind: 'redirect', url: hintedLogoutPath });
    expect(sessionStorage.getItem(LOGOUT_SIGN_IN_AGAIN_KEY)).toBe('true');

    fetchLogout.mockResolvedValueOnce(new Response(null, { status: 204 }));
    const { result: returnPass } = renderHook(useLogoutUrl);
    await act(() => returnPass.current.getLogoutUrl(false));
    expect(returnPass.current.outcome).toEqual({ kind: 'cleared', signInAgain: true });
    expect(endKratosSsoSession).toHaveBeenCalledTimes(1);
    expect(getFlow).not.toHaveBeenCalled();
    expect(sessionStorage.getItem(LOGOUT_SIGN_IN_AGAIN_KEY)).toBeNull();
  });

  it('forgets the request of an abandoned logout when the next one starts without it', async () => {
    sessionStorage.setItem(LOGOUT_SIGN_IN_AGAIN_KEY, 'true');
    const { result } = renderHook(useLogoutUrl);
    await act(() => result.current.getLogoutUrl(true));
    expect(sessionStorage.getItem(LOGOUT_SIGN_IN_AGAIN_KEY)).toBeNull();
  });

  it('drops the request and uses the provider navigation when the Kratos session could not be confirmed ended', async () => {
    fetchLogout.mockResolvedValueOnce(new Response(null, { status: 204 }));
    endKratosSsoSession.mockResolvedValue('failed');
    getFlow.mockResolvedValue({ kind: 'redirect', url: 'https://identity.test/provider-issued-logout' });
    const { result } = renderHook(useLogoutUrl);
    await act(() => result.current.getLogoutUrl(false, true));
    expect(result.current.outcome).toEqual({ kind: 'redirect', url: 'https://identity.test/provider-issued-logout' });
    expect(sessionStorage.getItem(LOGOUT_SIGN_IN_AGAIN_KEY)).toBeNull();
  });

  it('without signing in again, leaves for the Kratos logout as before', async () => {
    fetchLogout.mockResolvedValueOnce(new Response(null, { status: 204 }));
    getFlow.mockResolvedValue({ kind: 'redirect', url: KRATOS_LOGOUT_URL });
    const { result } = renderHook(useLogoutUrl);
    await act(() => result.current.getLogoutUrl(false));
    expect(result.current.outcome).toEqual({ kind: 'redirect', url: KRATOS_LOGOUT_URL });
    expect(endKratosSsoSession).not.toHaveBeenCalled();
  });

  it('lands on the sign-in when there was no Kratos session to end', async () => {
    fetchLogout.mockResolvedValueOnce(new Response(null, { status: 204 }));
    endKratosSsoSession.mockResolvedValue('no-session');
    const { result } = renderHook(useLogoutUrl);
    await act(() => result.current.getLogoutUrl(false, true));
    expect(result.current.outcome).toEqual({ kind: 'cleared', signInAgain: true });
  });
});
