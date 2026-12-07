import type { ApolloError } from '@apollo/client';
import { useState } from 'react';
import { useTranslation } from 'react-i18next';
import {
  useNativeTransferResourceMutation,
  useNativeTransferSourceQuery,
} from '@/core/apollo/generated-v2/apollo-hooks';
import { useApolloErrorHandler } from '@/core/apollo/hooks/useApolloErrorHandler';
import type TranslationKey from '@/core/i18n/utils/TranslationKey';
import { useNotification } from '@/core/ui/notifications/useNotification';
import toFullUrl from '../toFullUrl';

const labels = {
  Space: { prefix: 'pages.admin.transferSpace', wrongSource: 'pages.admin.transferSpace.urlNotSpace' },
  InnovationPack: { prefix: 'pages.admin.transferPack', wrongSource: 'pages.admin.transferPack.urlNotPack' },
  InnovationHub: { prefix: 'pages.admin.transferHub', wrongSource: 'pages.admin.transferHub.urlNotHub' },
  Agent: { prefix: 'pages.admin.transferVc', wrongSource: 'pages.admin.transferVc.urlNotVc' },
} as const;

export function useTransferResource(type: keyof typeof labels) {
  const { t } = useTranslation();
  const notify = useNotification();
  const handleError = useApolloErrorHandler();
  const [url, setUrl] = useState('');
  const [transfer, { loading: transferLoading }] = useNativeTransferResourceMutation();
  const lookup = useNativeTransferSourceQuery({ variables: { url }, skip: !url });
  const result = lookup.data?.resolve;
  const node = result?.node;
  const matches = result?.state === 'OK' && result.remainder.length === 0 && node?.__typename === type;
  const subspace = matches && node?.__typename === 'Space' && node.depth !== 0;
  const resource = url && !lookup.loading && !lookup.error && matches && !subspace ? node : undefined;
  const { prefix, wrongSource } = labels[type];

  let error: TranslationKey | undefined;
  if (!lookup.loading && url) {
    if (lookup.error || (type === 'Space' && result?.state === 'FORBIDDEN')) error = 'apollo.errors.generic' as const;
    else if (result?.state === 'NOT_FOUND') error = `${prefix}.urlNotFound` as const;
    else if (result?.state === 'FORBIDDEN' && type !== 'Space') {
      error = `${labels[type].prefix}.urlForbidden` as const;
    } else if (result && !matches) error = wrongSource;
    else if (subspace) error = 'pages.admin.transferSpace.notL0Space' as const;
  }
  const host =
    resource?.__typename === 'Agent'
      ? resource.account?.host
      : resource && 'host' in resource
        ? resource.host
        : undefined;

  return {
    resource,
    currentAccountName: host?.about?.displayName,
    error,
    loading: lookup.loading,
    transferLoading,
    handleResolve: (address: string) => setUrl(toFullUrl(address)),
    handleTransfer: async (account: string) => {
      if (!resource || transferLoading) return;
      try {
        await transfer({ variables: { id: resource.id, account } });
        setUrl('');
        notify(t(`${prefix}.successMessage`), 'success');
        return true;
      } catch (failure) {
        handleError(failure as ApolloError);
      }
    },
  };
}
