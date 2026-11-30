import { useDocumentCollaborationMetadataQuery } from '@/core/apollo/generated-v2/apollo-hooks';

export const useDocumentCollaborationMetadata = (id: string | undefined, withUpdatedAt = false) => {
  const { data } = useDocumentCollaborationMetadataQuery({
    variables: { id: id ?? '', withUpdatedAt },
    skip: !id,
    fetchPolicy: withUpdatedAt ? 'network-only' : 'cache-first',
  });
  const node = data?.node;
  return node && node.id === id && 'updatePolicy' in node ? node : undefined;
};
