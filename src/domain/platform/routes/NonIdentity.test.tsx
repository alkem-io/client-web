import { render, screen } from '@testing-library/react';
import { afterEach, describe, expect, it, vi } from 'vitest';
import NonIdentity from './NonIdentity';

const config = vi.hoisted(() => ({ issuer: undefined as string | undefined }));
vi.mock('../config/useConfig', () => ({
  useConfig: () => ({ loading: false, authentication: { issuer: config.issuer, providers: [] } }),
}));
vi.mock('./usePlatformOrigin', () => ({ default: () => 'https://platform.example.test' }));
vi.mock('@/core/auth/authentication/hooks/useAuthenticationContext', () => ({
  useAuthenticationContext: () => ({ isAuthenticated: true, loading: false }),
}));
vi.mock('@/core/ui/loading/Loading', () => ({ default: () => <p>Loading</p> }));
vi.mock('@/main/crdPages/error/CrdNotFoundView', () => ({ CrdNotFoundView: () => <p>Not found</p> }));

afterEach(() => vi.unstubAllGlobals());

describe('platform routes', () => {
  it('continues from the identity host to the platform with the original path and query', () => {
    config.issuer = 'https://identity.example.test/hydra/';
    const replace = vi.fn();
    vi.stubGlobal('location', {
      origin: 'https://identity.example.test',
      pathname: '/docs/topic',
      search: '?tab=1',
      replace,
    });
    render(<NonIdentity>Platform page</NonIdentity>);
    expect(replace).toHaveBeenCalledExactlyOnceWith('https://platform.example.test/docs/topic?tab=1');
  });

  it.each([undefined, 'https://platform.example.test/hydra/'])('renders on the platform with issuer %s', issuer => {
    config.issuer = issuer;
    const replace = vi.fn();
    vi.stubGlobal('location', { origin: 'https://platform.example.test', replace });
    render(<NonIdentity>Platform page</NonIdentity>);
    expect(screen.getByText('Platform page')).toBeVisible();
    expect(replace).not.toHaveBeenCalled();
  });
});
