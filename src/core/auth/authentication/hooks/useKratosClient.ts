import { Configuration, FrontendApi, type UiContainer } from '@ory/kratos-client';
import axios, { type AxiosError, type AxiosResponse } from 'axios';
import { once } from 'lodash-es';
import { useContext, useRef } from 'react';
import type { AuthenticationProviderConfigUnion, OryConfig } from '@/core/apollo/generated/graphql-schema';
import { error as logError, TagCategoryValues } from '@/core/logging/sentry/log';
import { useConfig } from '@/domain/platform/config/useConfig';
import { KratosPublicUrlContext } from './KratosPublicUrlContext';

export function isOryConfig(pet: AuthenticationProviderConfigUnion): pet is OryConfig {
  return (pet as OryConfig).__typename === 'OryConfig';
}

const logFlowErrors = (response: AxiosResponse<{ ui: UiContainer } | {}>) => {
  if ('ui' in response.data && response.data.ui.messages) {
    for (const { text, type } of response.data.ui.messages) {
      if (type !== 'error') {
        continue;
      }
      const errorMessage = `Kratos Flow Error: ${text}`;
      logError(new Error(errorMessage), { category: TagCategoryValues.AUTH });
    }
  }
};

const isWhoamiError401 = (error: AxiosError<{ error?: { code?: number } }>) =>
  error.config?.url?.endsWith('/sessions/whoami') && error.response?.data?.error?.code === 401;

const isAxiosError = (error: { isAxiosError: boolean }): error is AxiosError<{ error?: { code?: number } }> =>
  error.isAxiosError;

const getKratosErrorMessage = (requestError: AxiosError) => {
  const errMessage = requestError.message;

  if (errMessage) {
    return `Kratos Error: ${errMessage}`;
  }

  if (requestError.response?.data) {
    const data = requestError.response.data as { message?: string; reason?: string; error?: { message?: string } };
    const { message, reason, error } = data;
    const errorMessage = message ? [message, reason].filter(v => v).join(' ') : error?.message;
    return `Kratos Error: ${errorMessage}`;
  } else {
    return `Kratos ${requestError}`;
  }
};

const createAxiosClient = () => {
  const client = axios.create({
    withCredentials: true,
  });
  client.interceptors.response.use(
    value => {
      try {
        logFlowErrors(value);
      } catch (_error) {}
      return value;
    },
    error => {
      if (isAxiosError(error) && !isWhoamiError401(error)) {
        const errorMessage = getKratosErrorMessage(error);
        logError(new Error(errorMessage), { category: TagCategoryValues.AUTH });
      }
      throw error;
    }
  );
  return client;
};

export const useKratosClient = (): FrontendApi | undefined => {
  const { authentication } = useConfig();
  const kratosPublicUrl = useContext(KratosPublicUrlContext);

  const axiosClient = useRef(once(createAxiosClient)).current();

  const config = authentication?.providers?.map(x => x.config).find(x => isOryConfig(x));
  const basePath = kratosPublicUrl ?? config?.kratosPublicBaseURL;

  const clientRef = useRef<{ basePath: string | undefined; client: FrontendApi } | null>(null);

  if (!kratosPublicUrl && !authentication) {
    return undefined;
  }

  if (!clientRef.current || clientRef.current.basePath !== basePath) {
    const apiConfig = new Configuration({ basePath });
    clientRef.current = { basePath, client: new FrontendApi(apiConfig, undefined, axiosClient) };
  }

  return clientRef.current.client;
};
