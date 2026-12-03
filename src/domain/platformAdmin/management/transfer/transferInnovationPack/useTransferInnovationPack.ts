import { useState } from 'react';
import { useTranslation } from 'react-i18next';
import { useNativePackTransferResolveQuery } from '@/core/apollo/generated-v2/apollo-hooks';
import { NOT_AVAILABLE_YET_KEY } from '@/core/apollo/hooks/nativeErrorWording';
import { useNotification } from '@/core/ui/notifications/useNotification';
import toFullUrl from '../toFullUrl';

const T_PREFIX = 'pages.admin.transferPack' as const;

export default function useTransferInnovationPack() {
  const { t } = useTranslation();
  const notify = useNotification();
  const [packUrl, setPackUrl] = useState('');
  const {
    data,
    loading,
    error: requestError,
  } = useNativePackTransferResolveQuery({
    variables: { url: packUrl },
    skip: !packUrl,
  });
  const result = data?.resolve;
  const pack =
    !loading && result?.state === 'OK' && result.remainder.length === 0 && result.node?.__typename === 'InnovationPack'
      ? result.node
      : undefined;
  const error:
    | `${typeof T_PREFIX}.urlNotFound`
    | `${typeof T_PREFIX}.urlForbidden`
    | `${typeof T_PREFIX}.urlNotPack`
    | 'apollo.errors.generic'
    | undefined =
    loading || !packUrl
      ? undefined
      : requestError
        ? 'apollo.errors.generic'
        : result?.state === 'NOT_FOUND'
          ? `${T_PREFIX}.urlNotFound`
          : result?.state === 'FORBIDDEN'
            ? `${T_PREFIX}.urlForbidden`
            : result && !pack
              ? `${T_PREFIX}.urlNotPack`
              : undefined;

  return {
    pack,
    currentAccountName: pack?.host?.about?.displayName,
    loading,
    transferLoading: false,
    error,
    handleResolve: (url: string) => setPackUrl(toFullUrl(url)),
    handleTransfer: async (_targetAccountId: string) => {
      if (pack) notify(t(NOT_AVAILABLE_YET_KEY), 'error');
    },
  };
}
