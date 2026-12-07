import type { ApolloError } from '@apollo/client';
import type { GraphQLFormattedError } from 'graphql';
import { NativeErrorCode, nativeErrorKey, NOT_AVAILABLE_YET_KEY } from '@/core/apollo/hooks/nativeErrorWording';

/**
 * Whether the server refused a `search` request as not served: its not-served refusal, or UNAVAILABLE on the root
 * field itself, which is how the root answers while search is off or its index cannot be reached.
 */
export const isSearchRefused = (error: ApolloError | undefined): boolean => {
  if (!error) return false;
  const payload = error.networkError && 'result' in error.networkError ? error.networkError.result : undefined;
  const served = typeof payload === 'object' && payload !== null && 'errors' in payload ? payload.errors : undefined;
  const errors: GraphQLFormattedError[] = [...error.graphQLErrors, ...(Array.isArray(served) ? served : [])];
  return (
    errors.length > 0 &&
    errors.every(
      issue =>
        nativeErrorKey(issue) === NOT_AVAILABLE_YET_KEY ||
        (issue.extensions?.code === NativeErrorCode.UNAVAILABLE &&
          issue.path?.length === 1 &&
          issue.path[0] === 'search')
    )
  );
};
