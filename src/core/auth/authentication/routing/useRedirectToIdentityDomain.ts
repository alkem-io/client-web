import { useLayoutEffect } from 'react';
import useIdentityOrigin from '@/domain/platform/routes/useIdentityOrigin';

// `/login` and `/logout` removed: with the OIDC BFF on the apex
// (`/api/auth/oidc/*` routes to alkemio-server only on `sandbox-alkem.io`),
// the login/logout UI must stay on the apex. Bouncing to the identity
// subdomain caused LoginPage's relative `window.location.replace`
// (`/api/auth/oidc/login`) to 404 there.
const IdentityLocations = [
  '/sign_up',
  '/registration',
  '/verify',
  '/recovery',
  '/required',
  '/settings',
  '/error',
  '/ory',
];

const useRedirectToIdentityDomain = () => {
  const issuerOrigin = useIdentityOrigin();
  const identityOrigin = import.meta.env.MODE === 'development' ? undefined : issuerOrigin;

  const isOnIdentityOrigin = window.location.origin === identityOrigin;

  useLayoutEffect(() => {
    if (identityOrigin && !isOnIdentityOrigin) {
      const { pathname, search } = window.location;
      if (IdentityLocations.some(location => pathname === location || pathname.startsWith(`${location}/`))) {
        window.location.replace(`${identityOrigin}${pathname}${search}`);
      }
    }
  }, [identityOrigin, isOnIdentityOrigin]);
};

export default useRedirectToIdentityDomain;
