import type { ApolloError } from '@apollo/client';
import { isNotServedYet, NativeErrorCode } from '@/core/apollo/hooks/nativeErrorWording';

/**
 * Whether the server refused a `search` request as not served: its not-served refusal, or UNAVAILABLE on the root
 * field itself, which is how the root answers while search is off or its index cannot be reached.
 */
export const isSearchRefused = (error: ApolloError | undefined): boolean =>
  isNotServedYet(error) ||
  (!!error &&
    error.graphQLErrors.length > 0 &&
    error.graphQLErrors.every(graphQLError => graphQLError.extensions?.code === NativeErrorCode.UNAVAILABLE));
