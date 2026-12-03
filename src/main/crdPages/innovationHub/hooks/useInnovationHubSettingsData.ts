import { useNativeHubByIdQuery } from '@/core/apollo/generated-v2/apollo-hooks';
import useUrlResolver from '@/main/routing/urlResolver/useUrlResolver';

export const useInnovationHubSettingsData = () => {
  const { innovationHubId } = useUrlResolver();
  const { data, loading, error, refetch } = useNativeHubByIdQuery({
    variables: { id: innovationHubId ?? '' },
    skip: !innovationHubId,
  });
  return { hub: data?.node?.__typename === 'InnovationHub' ? data.node : undefined, loading, error, refetch };
};
