import { useState } from 'react';
import { useNativeTransferOwnerQuery } from '@/core/apollo/generated-v2/apollo-hooks';
import type TranslationKey from '@/core/i18n/utils/TranslationKey';
import toFullUrl from '../toFullUrl';

export type AccountOwner = {
  name: string | undefined;
  accountId: string | undefined;
};

export default function useAccountOwnerByUrl() {
  const [url, setUrl] = useState('');
  const { data, error, loading } = useNativeTransferOwnerQuery({ variables: { url }, skip: !url });
  const result = data?.resolve;
  const node = result?.node;
  const isOwner =
    result?.state === 'OK' &&
    result.remainder.length === 0 &&
    (node?.__typename === 'User' || node?.__typename === 'Organization');
  const accountOwner: AccountOwner | undefined =
    url && !loading && !error && isOwner && node.account?.canAcceptTransfer
      ? { name: node.about.displayName ?? undefined, accountId: node.account.id }
      : undefined;

  let ownerError: TranslationKey | undefined;
  if (!loading && url) {
    if (error) ownerError = 'apollo.errors.generic' as const;
    else if (result?.state === 'NOT_FOUND') ownerError = 'pages.admin.transferSpace.urlNotFound' as const;
    else if (result?.state === 'FORBIDDEN' || (isOwner && !accountOwner)) {
      ownerError = 'pages.admin.transferSpace.accountNotAccessible' as const;
    } else if (result && !isOwner) ownerError = 'pages.admin.transferSpace.urlNotUserOrOrg' as const;
  }

  return {
    accountOwner,
    ownerError,
    ownerLoading: loading,
    submit: (value: string) => setUrl(toFullUrl(value)),
    reset: () => setUrl(''),
  };
}
