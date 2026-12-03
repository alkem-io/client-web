import { useNativeHubResourceUrlLazyQuery } from '@/core/apollo/generated-v2/apollo-hooks';

export type HubResourceType = 'space' | 'pack' | 'virtualContributor';
export type ResolveHubResourceUrlResult = { kind: 'ok'; id: string } | { kind: 'invalid' };
export type UseResolveHubResourceUrl = {
  resolve: (url: string, resourceType: HubResourceType) => Promise<ResolveHubResourceUrlResult>;
};

const entityTypes = {
  space: 'space',
  pack: 'innovation_pack',
  virtualContributor: 'virtual_contributor',
};

const useResolveHubResourceUrl = (): UseResolveHubResourceUrl => {
  const [parseUrl] = useNativeHubResourceUrlLazyQuery();
  const resolve: UseResolveHubResourceUrl['resolve'] = async (url, resourceType) => {
    try {
      const { data, error } = await parseUrl({ variables: { url: url.trim() } });
      const result = data?.resolve;
      const node = result?.node;
      if (
        error ||
        !node?.id ||
        result?.state !== 'OK' ||
        result?.remainder.length ||
        node.entityType !== entityTypes[resourceType] ||
        (resourceType === 'space' && (!('depth' in node) || node.depth !== 0))
      ) {
        return { kind: 'invalid' };
      }
      return { kind: 'ok', id: node.id };
    } catch {
      return { kind: 'invalid' };
    }
  };
  return { resolve };
};

export default useResolveHubResourceUrl;
