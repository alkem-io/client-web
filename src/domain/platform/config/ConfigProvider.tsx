import type { ApolloError } from '@apollo/client';
import React from 'react';
import type { Metadata } from '@/core/apollo/generated/graphql-schema';
import type { Configuration } from './configuration';
import type { LegacyConfigurationProjection } from './native/legacyConfigDataMapper';

export interface ConfigContextProps {
  config?: Configuration | LegacyConfigurationProjection;
  serverMetadata: Metadata;
  loading: boolean;
  error?: ApolloError;
}

/**
 * The platform configuration. NativeConfigProvider provides it from server-go's Query.config; the legacy ConfigProvider
 * that read it from legacy's configuration query is gone (its startup timeout, retry and maintenance page are
 * NativeConfigProvider's).
 */
const ConfigContext = React.createContext<ConfigContextProps>({
  config: undefined,
  serverMetadata: { services: [] },
  loading: false,
  error: undefined,
});

export { ConfigContext };
