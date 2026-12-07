import { useState } from 'react';
import { useNativeTransferAccountsLazyQuery } from '@/core/apollo/generated-v2/apollo-hooks';
import { isNotAvailableError, useApolloErrorHandler } from '@/core/apollo/hooks/useApolloErrorHandler';
import type { FormikSelectValue } from '@/core/ui/forms/FormikAutocomplete.model';

type AccountSearchResult = FormikSelectValue & { accountId: string; type: 'User' | 'Organization' };

export default function useAccountSearch() {
  const [searchTerm, setSearchTerm] = useState('');
  const handleError = useApolloErrorHandler();
  const options = {
    onError: (error: Parameters<typeof handleError>[0]) => {
      if (!error.graphQLErrors.length || !error.graphQLErrors.every(isNotAvailableError)) handleError(error);
    },
  };
  const [searchUsers, users] = useNativeTransferAccountsLazyQuery(options);
  const [searchOrgs, orgs] = useNativeTransferAccountsLazyQuery(options);

  function handleSearch(term: string) {
    setSearchTerm(term);
    if (term.length < 2) return;
    const filter = { terms: term, admin: true, hasAccount: true, canAcceptTransfer: true };
    void searchUsers({ variables: { filter: { ...filter, types: ['user'] } } });
    void searchOrgs({ variables: { filter: { ...filter, types: ['organization'] } } });
  }

  const errors = [users.error, orgs.error].filter(error => error != null);
  const denied =
    errors.length > 0 &&
    errors.every(error => error.graphQLErrors.length > 0 && error.graphQLErrors.every(isNotAvailableError));
  const results: AccountSearchResult[] = [];
  if (searchTerm.length >= 2) {
    for (const { data } of [users, orgs]) {
      for (const { node } of data?.actors.edges ?? []) {
        const type = node.__typename;
        if ((type === 'User' || type === 'Organization') && node.account?.canAcceptTransfer) {
          const id = node.account.id;
          results.push({ id, accountId: id, name: `${node.about.displayName} (${type})`, type });
        }
      }
    }
  }
  return {
    searchTerm,
    results,
    loading: users.loading || orgs.loading,
    hasSearched: users.called || orgs.called,
    denied,
    handleSearch,
  };
}
