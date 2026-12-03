import type { PropsWithChildren } from 'react';
import { Navigate, useLocation } from 'react-router-dom';
import { isSessionStoreUnavailable } from '@/core/apollo/v2/isSessionStoreUnavailable';
import { useAuthenticationContext } from '@/core/auth/authentication/hooks/useAuthenticationContext';
import { useNativeFoundation } from '@/core/foundation/NativeFoundationProvider';
import { SessionStoreUnavailableNotice } from '@/crd/components/common/SessionStoreUnavailableNotice';
import { useCurrentUserContext } from '@/domain/community/userCurrent/useCurrentUserContext';
import { buildReturnUrlParam } from '@/main/routing/urlBuilders';
import { AUTH_REQUIRED_PATH } from '../auth/authentication/constants/authentication.constants';
import Loading from '../ui/loading/Loading';

function PendingIdentity() {
  const { sessionProbe } = useAuthenticationContext();
  const { error, refetch } = useNativeFoundation();
  if (sessionProbe?.unavailable || isSessionStoreUnavailable(error)) {
    return (
      <SessionStoreUnavailableNotice
        busy={sessionProbe?.loading === true}
        onRetry={() => {
          sessionProbe?.retry();
          void refetch().catch(() => undefined);
        }}
      />
    );
  }
  return <Loading text="Loading user configuration" />;
}

const NoIdentityRedirect = ({ children }: PropsWithChildren) => {
  const { pathname } = useLocation();
  const { isAuthenticated, loading: isLoadingAuthentication } = useCurrentUserContext();
  const { sessionProbe } = useAuthenticationContext();

  if (isLoadingAuthentication || (!isAuthenticated && (sessionProbe?.loading || sessionProbe?.unavailable))) {
    return <PendingIdentity />;
  }

  if (!isAuthenticated) {
    return <Navigate to={`${AUTH_REQUIRED_PATH}${buildReturnUrlParam(pathname)}`} />;
  }

  return <>{children}</>;
};

export default NoIdentityRedirect;
