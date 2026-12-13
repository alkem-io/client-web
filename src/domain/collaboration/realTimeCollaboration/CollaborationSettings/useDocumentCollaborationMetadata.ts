import { useDocumentCollaborationMetadataQuery } from '@/core/apollo/generated-v2/apollo-hooks';

export const useDocumentCollaborationMetadata = (id: string | undefined, withWhiteboardSettings = false) => {
  const { data } = useDocumentCollaborationMetadataQuery({
    variables: { id: id ?? '', withWhiteboardSettings },
    skip: !id,
    fetchPolicy: withWhiteboardSettings ? 'network-only' : 'cache-first',
  });
  const node = data?.node;
  return node && node.id === id && 'updatePolicy' in node ? node : undefined;
};
