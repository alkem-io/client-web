import { type OperationVariables, type QueryHookOptions, type QueryResult, useQuery } from '@apollo/client';
import { canonicalStringify } from '@apollo/client/utilities';
import type { DocumentNode } from 'graphql';
import { createContext, type PropsWithChildren, useContext, useLayoutEffect, useState } from 'react';

/** Own the route's normal Apollo watch above its lazy UI. The mounted reader adopts the watch, including its errors. */
export function preparedRouteQuery<Data, Variables extends OperationVariables>(document: DocumentNode) {
  const Result = createContext<QueryResult<Data, Variables> | undefined>(undefined);

  function Provider({ children, variables, fetchPolicy }: PropsWithChildren<QueryHookOptions<Data, Variables>>) {
    const key = variables && canonicalStringify(variables);
    const [lifetime, setLifetime] = useState(() => ({ key, controller: key ? new AbortController() : undefined }));
    if (lifetime.key !== key) setLifetime({ key, controller: key ? new AbortController() : undefined });
    const controller = lifetime.controller;
    useLayoutEffect(() => () => controller?.abort(), [controller]);
    const query = useQuery<Data, Variables>(document, {
      variables,
      skip: !key || lifetime.key !== key,
      fetchPolicy,
      context: { fetchOptions: { signal: controller?.signal } },
    });
    return <Result value={variables ? query : undefined}>{children}</Result>;
  }

  function useResult(variables: Variables | undefined) {
    const query = useContext(Result);
    if (variables && query && canonicalStringify(variables) === canonicalStringify(query.variables)) return query;
  }

  return { Provider, useResult };
}
