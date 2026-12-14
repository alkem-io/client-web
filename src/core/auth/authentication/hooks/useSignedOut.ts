import { useAuthenticationContext } from './useAuthenticationContext';

// True only when the session check has answered that there is no session. While the check is
// still pending, or could not be reached, the answer is unknown: `isAuthenticated` reads false
// then too, so it cannot tell a signed-in user on a slow network from a visitor.
export const useSignedOut = (): boolean => {
  const { isAuthenticated, loading, sessionProbe } = useAuthenticationContext();
  return !isAuthenticated && !loading && !sessionProbe?.unavailable;
};
