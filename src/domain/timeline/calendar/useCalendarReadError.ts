import { ApolloError } from '@apollo/client';
import type { GraphQLFormattedError } from 'graphql';
import { useTranslation } from 'react-i18next';
import { getTranslationForCode } from '@/core/apollo/hooks/useApolloErrorHandler';

export function useCalendarReadError(cause: unknown) {
  const { t, i18n } = useTranslation();
  if (!cause) return undefined;

  if (cause instanceof ApolloError) {
    const network = cause.networkError;
    const payload = network && 'result' in network ? network.result : undefined;
    const networkErrors = (
      typeof payload === 'object' && payload !== null && 'errors' in payload && Array.isArray(payload.errors)
        ? payload.errors
        : []
    ) as GraphQLFormattedError[];
    const error = [...cause.graphQLErrors, ...networkErrors][0];
    if (error) return getTranslationForCode(error, t, i18n);
    if (network) return t('apollo.errors.network.generic');
  }
  return t('apollo.errors.UNSPECIFIED');
}
