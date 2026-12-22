import { afterEach, describe, expect, it, vi } from 'vitest';
import { routeToSignInAgain } from './routeToSignInAgain';

const navigate = (pathname: string, search = '', hash = '') => {
  const replace = vi.fn();
  vi.stubGlobal('location', { ...window.location, replace });
  routeToSignInAgain({ pathname, search, hash });
  return replace;
};

describe('routeToSignInAgain', () => {
  afterEach(() => vi.unstubAllGlobals());

  it('goes through the sign-out to the sign-in and comes back to the page it left', () => {
    expect(navigate('/spaces', '?filter=mine', '#details')).toHaveBeenCalledWith(
      '/logout?signInAgain=true&returnUrl=%2Fspaces%3Ffilter%3Dmine%23details'
    );
  });

  it('does not come back to an identity screen', () => {
    expect(navigate('/login', '?returnUrl=%2Fspaces')).toHaveBeenCalledWith('/logout?signInAgain=true');
  });
});
