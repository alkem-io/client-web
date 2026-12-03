import type { ApolloError } from '@apollo/client';
import { useNativeHubByIdQuery } from '@/core/apollo/generated-v2/apollo-hooks';

export type HubAccessGuardResult =
  | { state: 'loading' }
  | { state: 'refused'; error: ApolloError }
  | { state: 'allowed' }
  | { state: 'denied'; redirectTo: string };

export const useHubAccessGuard = (innovationHubId: string | undefined): HubAccessGuardResult => {
  const { data, loading, error } = useNativeHubByIdQuery({
    variables: { id: innovationHubId ?? '' },
    skip: !innovationHubId,
  });
  if (loading || !innovationHubId) return { state: 'loading' };
  const hub = data?.node?.__typename === 'InnovationHub' ? data.node : undefined;
  if (!hub && error) return { state: 'refused', error };
  return hub?.can.update ? { state: 'allowed' } : { state: 'denied', redirectTo: hub?.url ?? '/' };
};
