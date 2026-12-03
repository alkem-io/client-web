import {
  useNativeLicensingPointerQuery,
  useNativeLicensingPrivilegesQuery,
} from '@/core/apollo/generated-v2/apollo-hooks';
import { OWN_ERROR_HANDLING } from '@/core/apollo/graphqlLinks/ownErrorHandling';

export const useLicensePlanAuthority = () => {
  const config = useNativeLicensingPointerQuery({ context: OWN_ERROR_HANDLING, fetchPolicy: 'cache-first' });
  const id = config.data?.config.pointers.licensing;
  const verdict = useNativeLicensingPrivilegesQuery({
    variables: { id: id ?? '' },
    skip: !id,
    context: OWN_ERROR_HANDLING,
    fetchPolicy: 'cache-first',
  });
  const node = verdict.data?.node;
  const unavailable = Boolean(config.error || verdict.error) || (!config.loading && !verdict.loading && !node);
  return {
    allowed: !unavailable && node?.__typename === 'GenericNode' && node.privileges.includes('GRANT'),
    unavailable,
  };
};

const useCanManageLicensePlans = (): boolean => useLicensePlanAuthority().allowed;

export default useCanManageLicensePlans;
