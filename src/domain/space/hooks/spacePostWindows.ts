import type { ApolloClient } from '@apollo/client';

/** Re-read mounted windows and discard inactive windows whose ordered edges the write can change. */
export const refreshSpacePostWindows = (client: ApolloClient<object>, space: string, stages?: ReadonlySet<string>) =>
  client.refetchQueries({
    updateCache(cache) {
      cache.modify({
        id: 'ROOT_QUERY',
        fields: {
          spacePosts(existing, { storeFieldName, DELETE }) {
            if (!storeFieldName.startsWith('spacePosts:')) return existing;
            const args = JSON.parse(storeFieldName.slice('spacePosts:'.length));
            const affected = args.space === space && (!stages || args.stage == null || stages.has(args.stage));
            return affected ? DELETE : existing;
          },
          subtree(existing, { storeFieldName, DELETE }) {
            if (!storeFieldName.startsWith('subtree(')) return existing;
            const args = JSON.parse(storeFieldName.slice('subtree('.length, -1));
            return args.root === space && args.types?.includes('post') ? DELETE : existing;
          },
        },
      });
    },
    onQueryUpdated: query => query.options.fetchPolicy !== 'cache-only',
  });
