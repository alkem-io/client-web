import { type ApolloError, type ServerError, useApolloClient } from '@apollo/client';
import type { GraphQLFormattedError } from 'graphql';
import { useEffect } from 'react';
import { NativeErrorCode } from '@/core/apollo/hooks/nativeErrorWording';

const isReadRefusal = (error: GraphQLFormattedError) =>
  (error?.extensions?.code === NativeErrorCode.UNAVAILABLE || error?.extensions?.code === NativeErrorCode.VALIDATION) &&
  !error.path;

export const isNotServedYet = (error: ApolloError | undefined) => {
  const network = error?.networkError as ServerError | undefined;
  const payload = network?.statusCode === 422 ? network.result : undefined;
  const errors = typeof payload === 'object' && payload !== null ? payload.errors : error?.graphQLErrors;
  return Array.isArray(errors) && errors.length > 0 && errors.every(isReadRefusal);
};

// Remember terminal reads across route remounts within the active Apollo authorization scope.
const notServedReads = new WeakMap<object, Set<string>>();

export const useWasNotServed = (read: string, subject: string | undefined) => {
  const client = useApolloClient();
  return Boolean(subject && notServedReads.get(client)?.has(`${read} ${subject}`));
};

export const useNotServed = (read: string, subject: string | undefined, error: ApolloError | undefined) => {
  const client = useApolloClient();
  const notServed = useWasNotServed(read, subject) || isNotServedYet(error);
  useEffect(() => {
    if (!subject || !notServed) return;
    const refused = notServedReads.get(client) ?? new Set<string>();
    refused.add(`${read} ${subject}`);
    notServedReads.set(client, refused);
  }, [client, read, subject, notServed]);
  return notServed;
};
