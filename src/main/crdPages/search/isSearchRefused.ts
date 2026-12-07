import type { ApolloError } from '@apollo/client';
import type { GraphQLFormattedError } from 'graphql';
import { NativeErrorCode, NOT_AVAILABLE_YET_KEY, nativeErrorKey } from '@/core/apollo/hooks/nativeErrorWording';

/**
 * Separate search refusals from other failures, including errors in an HTTP GraphQL response.
 * The root returns UNAVAILABLE while search is off or its index cannot be reached.
 */
export function classifySearchErrors(error: ApolloError | undefined) {
  const network = error?.networkError;
  const payload = network && 'result' in network ? network.result : undefined;
  const served = typeof payload === 'object' && payload !== null && 'errors' in payload ? payload.errors : undefined;
  const errors: GraphQLFormattedError[] = [...(error?.graphQLErrors ?? []), ...(Array.isArray(served) ? served : [])];
  const unexpected = errors.filter(
    issue =>
      nativeErrorKey(issue) !== NOT_AVAILABLE_YET_KEY &&
      !(
        issue.extensions?.code === NativeErrorCode.UNAVAILABLE &&
        issue.path?.length === 1 &&
        issue.path[0] === 'search'
      )
  );
  return { refused: errors.length > 0 && unexpected.length === 0, unexpected };
}

export const isSearchRefused = (error: ApolloError | undefined): boolean => classifySearchErrors(error).refused;
