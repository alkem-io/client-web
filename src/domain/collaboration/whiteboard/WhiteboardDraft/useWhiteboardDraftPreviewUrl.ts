import { useWhiteboardDraftDocumentQuery } from '@/core/apollo/generated-v2/apollo-hooks';

/** The draft's stored preview url (Document.preview), read with the editor's draft read. */
export const useWhiteboardDraftPreviewUrl = (whiteboardID: string): string | undefined => {
  const { data } = useWhiteboardDraftDocumentQuery({ variables: { id: whiteboardID } });
  return (data?.node && 'preview' in data.node && data.node.preview?.url) || undefined;
};
