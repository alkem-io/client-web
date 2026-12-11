import type { ApolloClient } from '@apollo/client';
import { WhiteboardDraftDocumentDocument } from '@/core/apollo/generated-v2/apollo-hooks';
import type { WhiteboardDraftDocumentQuery } from '@/core/apollo/generated-v2/graphql-schema';
import { markFileReplaced } from '@/core/apollo/v2/fileVersions';

/** How often, and for how long, a document's preview is re-read after its editor closes. */
export const PREVIEW_POLL_MS = 1000;
export const PREVIEW_POLL_ATTEMPTS = 10;
const NO_PICTURE = 'none';

const wait = (ms: number) => new Promise(resolve => setTimeout(resolve, ms));

/**
 * The collaboration service renders a whiteboard's preview a few seconds after its editor closes, and replaces it at
 * the same address on later edits. This re-reads the document until the picture's content changes (its ETag), then
 * marks the file as replaced so every place showing it loads it again. The read itself gives a first preview to the
 * cache. Without a change in time the file is marked anyway: the render may have finished before the first read.
 */
export const watchDocumentPreview = async (client: ApolloClient<object>, documentID: string) => {
  let known: string | undefined;
  let address: string | undefined;
  for (let attempt = 0; attempt <= PREVIEW_POLL_ATTEMPTS; attempt++) {
    if (attempt) await wait(PREVIEW_POLL_MS);
    try {
      const { data } = await client.query<WhiteboardDraftDocumentQuery>({
        query: WhiteboardDraftDocumentDocument,
        variables: { id: documentID },
        fetchPolicy: 'network-only',
      });
      const preview = data.node && 'preview' in data.node ? data.node.preview?.url : undefined;
      address = preview?.split('?')[0];
      const response = address ? await fetch(address, { cache: 'no-cache', credentials: 'include' }) : undefined;
      void response?.body?.cancel();
      if (address && !response?.ok) continue;
      const version = response?.headers.get('etag') ?? NO_PICTURE;
      if (known !== undefined && version !== known) break;
      known = version;
    } catch {
      // A failed read is tried again.
    }
  }
  if (address) markFileReplaced(address);
};
