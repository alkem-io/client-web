import { useTransferResource } from '../shared/useTransferResource';

export default function useTransferVirtualContributor() {
  const { resource, ...transfer } = useTransferResource('Agent');
  return { vc: resource, ...transfer };
}
