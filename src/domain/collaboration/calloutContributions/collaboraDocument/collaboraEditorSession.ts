import type { ApolloClient } from '@apollo/client';
import { OpenCollaboraDocumentDocument } from '@/core/apollo/generated-v2/apollo-hooks';
import type {
  OpenCollaboraDocumentMutation,
  OpenCollaboraDocumentMutationVariables,
} from '@/core/apollo/generated-v2/graphql-schema';

/**
 * Collabora reports request failures through the editor's own UI.
 */
export const SILENT_QUERY_CONTEXT = { skipGlobalErrorHandler: true } as const;

/** Extract the Alkemio error code (`extensions.code`) from an Apollo/GraphQL error, if present. */
export function graphQLErrorCode(error: unknown): string | undefined {
  const graphQLErrors = (error as { graphQLErrors?: Array<{ extensions?: { code?: string } }> } | undefined)
    ?.graphQLErrors;
  return graphQLErrors?.[0]?.extensions?.code;
}

/**
 * Open a fresh session for the initial editor mount or an in-place reconnect.
 * The connection timers use the token's absolute expiration in milliseconds.
 */
export async function fetchCollaboraEditorUrl(client: ApolloClient<object>, collaboraDocumentId: string) {
  const { data } = await client.mutate<OpenCollaboraDocumentMutation, OpenCollaboraDocumentMutationVariables>({
    mutation: OpenCollaboraDocumentDocument,
    variables: { id: collaboraDocumentId },
    fetchPolicy: 'no-cache',
    context: SILENT_QUERY_CONTEXT,
  });
  const session = data?.openDocument;
  if (!session) throw new Error('The document session was not returned');
  const accessTokenTTL = Date.parse(session.expiresAt);
  if (!Number.isFinite(accessTokenTTL)) throw new Error('The document session returned an invalid expiry');
  return { editorUrl: session.editorUrl, accessTokenTTL };
}
