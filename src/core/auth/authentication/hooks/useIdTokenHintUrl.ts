import { OIDC_ID_TOKEN_HINT_PATH } from '@/core/auth/authentication/constants/authentication.constants';
import useIdentityOrigin from '@/domain/platform/routes/useIdentityOrigin';

// The identity service serves the hint endpoint. Local development uses the same-origin proxy.
export const useIdTokenHintUrl = (): string => {
  const issuerOrigin = useIdentityOrigin();
  const identityOrigin = import.meta.env.MODE === 'development' ? undefined : issuerOrigin;
  return identityOrigin ? `${identityOrigin}${OIDC_ID_TOKEN_HINT_PATH}` : OIDC_ID_TOKEN_HINT_PATH;
};
