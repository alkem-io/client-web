import type { QueryResult } from '@apollo/client';
import { createContext, type PropsWithChildren, useContext } from 'react';
import { useLocation } from 'react-router-dom';
import { useV2FoundationQuery } from '@/core/apollo/generated-v2/apollo-hooks';
import type { V2FoundationQuery, V2FoundationQueryVariables } from '@/core/apollo/generated-v2/graphql-schema';
import { isSessionStoreUnavailable } from '@/core/apollo/v2/isSessionStoreUnavailable';
import { useNotServed, useWasNotServed } from '@/core/apollo/v2/readAvailability';

export type NativeFoundationState = Pick<
  QueryResult<V2FoundationQuery, V2FoundationQueryVariables>,
  'data' | 'loading' | 'error' | 'refetch'
> & { notServed?: boolean };
export const NativeFoundationContext = createContext<NativeFoundationState | undefined>(undefined);

export const useNativeFoundation = () => {
  const state = useContext(NativeFoundationContext);
  if (!state) throw new Error('The foundation observation is not mounted');
  return state;
};

export function NativeFoundationProvider({ children }: PropsWithChildren) {
  const { pathname } = useLocation();
  const resolveHomepage = pathname === '/' || pathname === '/home';
  const origin = new URL('/', window.location.origin).href;
  const subject = `${origin} ${resolveHomepage}`;
  const query = useV2FoundationQuery({
    variables: { origin, resolveHomepage },
    skip: useWasNotServed('foundation', subject),
    notifyOnNetworkStatusChange: true,
  });
  const notServed = useNotServed('foundation', subject, query.error?.networkError ? query.error : undefined);
  const data = query.data ?? (isSessionStoreUnavailable(query.error) ? query.previousData : undefined);
  return (
    <NativeFoundationContext
      value={{ data, loading: query.loading, error: query.error, refetch: query.refetch, notServed }}
    >
      {children}
    </NativeFoundationContext>
  );
}
