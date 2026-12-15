import { renderHook } from '@testing-library/react';
import type { PropsWithChildren } from 'react';
import { describe, expect, it } from 'vitest';
import { type AuthContext, AuthenticationContext } from '../context/AuthenticationProvider';
import { useSignedOut } from './useSignedOut';

const signedOut = (auth: { isAuthenticated: boolean; loading: boolean; unavailable: boolean }) => {
  const value: AuthContext = {
    isAuthenticated: auth.isAuthenticated,
    loading: auth.loading,
    verified: true,
    secondFactorRequired: false,
    sessionProbe: { loading: auth.loading, unavailable: auth.unavailable, retry: () => {} },
  };
  const wrapper = ({ children }: PropsWithChildren) => (
    <AuthenticationContext value={value}>{children}</AuthenticationContext>
  );
  return renderHook(() => useSignedOut(), { wrapper }).result.current;
};

describe('useSignedOut', () => {
  it('is false while the session check has not answered yet', () => {
    expect(signedOut({ isAuthenticated: false, loading: true, unavailable: false })).toBe(false);
  });

  it('is false when the session check could not be reached', () => {
    expect(signedOut({ isAuthenticated: false, loading: false, unavailable: true })).toBe(false);
  });

  it('is false for a signed-in user', () => {
    expect(signedOut({ isAuthenticated: true, loading: false, unavailable: false })).toBe(false);
  });

  it('is true once the session check answered that there is no session', () => {
    expect(signedOut({ isAuthenticated: false, loading: false, unavailable: false })).toBe(true);
  });
});
