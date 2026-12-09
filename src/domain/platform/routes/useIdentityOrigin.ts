import { useConfig } from '../config/useConfig';

const useIdentityOrigin = () => {
  const { authentication } = useConfig();
  const issuer = authentication?.issuer ?? authentication?.providers[0]?.config.issuer;
  if (!issuer) return undefined;
  try {
    const url = new URL(issuer);
    return url.protocol === 'http:' || url.protocol === 'https:' ? url.origin : undefined;
  } catch {
    return undefined;
  }
};

export default useIdentityOrigin;
