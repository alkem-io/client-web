import useAccountOwnerByUrl from '../shared/useAccountOwnerByUrl';
import { useTransferResource } from '../shared/useTransferResource';

export default function useTransferSpace() {
  const source = useTransferResource('Space');
  const owner = useAccountOwnerByUrl();
  return {
    space: source.resource,
    accountOwner: owner.accountOwner,
    spaceError: source.error,
    ownerError: owner.ownerError,
    spaceLoading: source.loading,
    ownerLoading: owner.ownerLoading,
    transferLoading: source.transferLoading,
    handleSpaceSubmit: source.handleResolve,
    handleAccountOwnerSubmit: owner.submit,
    handleTransfer: async () => {
      const account = owner.accountOwner?.accountId;
      if (account && (await source.handleTransfer(account))) owner.reset();
    },
  };
}
