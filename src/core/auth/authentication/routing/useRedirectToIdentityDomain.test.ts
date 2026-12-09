import { renderHook } from '@testing-library/react';
import { afterEach, describe, expect, it, vi } from 'vitest';
import { useIdTokenHintUrl } from '../hooks/useIdTokenHintUrl';
import useRedirectToIdentityDomain from './useRedirectToIdentityDomain';

vi.mock('@/domain/platform/config/useConfig', () => ({
  useConfig: () => ({ authentication: { issuer: 'https://identity.example.test/hydra/', providers: [] } }),
}));

afterEach(() => {
  vi.unstubAllGlobals();
  vi.unstubAllEnvs();
});

describe('identity origin', () => {
  it.each(['/login', '/logout', '/some-space/settings'])('keeps %s on the platform', pathname => {
    const replace = vi.fn();
    vi.stubGlobal('location', { origin: 'https://platform.example.test', pathname, search: '', replace });
    renderHook(useRedirectToIdentityDomain);
    expect(replace).not.toHaveBeenCalled();
  });

  it('routes identity management and the token hint to the issuer origin', () => {
    const replace = vi.fn();
    vi.stubGlobal('location', {
      origin: 'https://platform.example.test',
      pathname: '/recovery',
      search: '?flow=fixture',
      replace,
    });
    const { result } = renderHook(() => {
      useRedirectToIdentityDomain();
      return useIdTokenHintUrl();
    });
    expect(replace).toHaveBeenCalledExactlyOnceWith('https://identity.example.test/recovery?flow=fixture');
    expect(result.current).toBe('https://identity.example.test/api/auth/oidc/id-token-hint');
  });

  it('uses the same-origin proxy in local development', () => {
    vi.stubEnv('MODE', 'development');
    const replace = vi.fn();
    vi.stubGlobal('location', { origin: 'http://localhost:3000', pathname: '/recovery', search: '', replace });
    const { result } = renderHook(() => {
      useRedirectToIdentityDomain();
      return useIdTokenHintUrl();
    });
    expect(replace).not.toHaveBeenCalled();
    expect(result.current).toBe('/api/auth/oidc/id-token-hint');
  });
});
