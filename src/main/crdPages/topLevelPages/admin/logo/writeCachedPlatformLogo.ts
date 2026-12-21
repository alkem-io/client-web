import type { ApolloCache } from '@apollo/client';
import { NativeConfigurationDocument } from '@/core/apollo/generated-v2/apollo-hooks';

/**
 * Writes a saved logo into the cached configuration, which the foundation observation shares (`Config` is merged on
 * `ROOT_QUERY.config`), so the saver's own top bar changes. Not a refetch: each core rereads the settings
 * asynchronously after the save, so an immediate refetch can still return the old value.
 */
export const writeCachedPlatformLogo = (cache: ApolloCache<unknown>, logo: string) => {
  cache.updateQuery({ query: NativeConfigurationDocument }, data => data && { config: { ...data.config, logo } });
};
