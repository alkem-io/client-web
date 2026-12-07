import { useTransferResource } from '../shared/useTransferResource';

export default function useTransferInnovationHub() {
  const { resource, ...transfer } = useTransferResource('InnovationHub');
  return { hub: resource, ...transfer };
}
