import { type PropsWithChildren, useLayoutEffect } from 'react';
import { useAuthenticationContext } from '@/core/auth/authentication/hooks/useAuthenticationContext';
import Loading from '@/core/ui/loading/Loading';
import { CrdNotFoundView } from '@/main/crdPages/error/CrdNotFoundView';
import { useConfig } from '../config/useConfig';
import useIdentityOrigin from './useIdentityOrigin';
import usePlatformOrigin from './usePlatformOrigin';

const NonIdentity = ({ children }: PropsWithChildren) => {
  const config = useConfig();

  const platformOrigin = usePlatformOrigin();

  const { isAuthenticated, loading: loadingAuthentication } = useAuthenticationContext();

  const identityOrigin = useIdentityOrigin();

  const isIdentityOrigin = Boolean(
    platformOrigin && identityOrigin !== platformOrigin && window.location.origin === identityOrigin
  );

  const isLoading = config.loading || loadingAuthentication;

  const shouldRedirectToNonIdentity = !isLoading && isIdentityOrigin && isAuthenticated && !!platformOrigin;

  useLayoutEffect(() => {
    if (shouldRedirectToNonIdentity) {
      const { pathname, search } = window.location;
      window.location.replace(`${platformOrigin}${pathname}${search}`);
    }
  }, [platformOrigin, shouldRedirectToNonIdentity]);

  if (!isIdentityOrigin) return <>{children}</>;
  if (isLoading || shouldRedirectToNonIdentity) return <Loading />;
  return <CrdNotFoundView />;
};

export default NonIdentity;
