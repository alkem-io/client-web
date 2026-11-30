import type { PropsWithChildren } from 'react';
import { Navigate, useLocation } from 'react-router-dom';
import { useCurrentUserContext } from '@/domain/community/userCurrent/useCurrentUserContext';
import { buildReturnUrlParam } from '@/main/routing/urlBuilders';
import { AUTH_REQUIRED_PATH } from '../auth/authentication/constants/authentication.constants';
import Loading from '../ui/loading/Loading';

const NoIdentityRedirect = ({ children }: PropsWithChildren) => {
  const { pathname } = useLocation();
  const { isAuthenticated, loading: isLoadingAuthentication } = useCurrentUserContext();

  if (isLoadingAuthentication) {
    return <Loading text="Loading user configuration" />;
  }

  if (!isAuthenticated) {
    return <Navigate to={`${AUTH_REQUIRED_PATH}${buildReturnUrlParam(pathname)}`} />;
  }

  return <>{children}</>;
};

export default NoIdentityRedirect;
