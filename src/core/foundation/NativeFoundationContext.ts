import type { QueryResult } from '@apollo/client';
import { createContext } from 'react';
import type { V2FoundationQuery, V2FoundationQueryVariables } from '@/core/apollo/generated-v2/graphql-schema';

export type NativeFoundationState = Pick<
  QueryResult<V2FoundationQuery, V2FoundationQueryVariables>,
  'data' | 'loading' | 'error' | 'refetch'
> & { notServed?: boolean; preparingRoute?: string };
export const NativeFoundationContext = createContext<NativeFoundationState | undefined>(undefined);
