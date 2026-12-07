import { useTransferResource } from '../shared/useTransferResource';

export default function useTransferInnovationPack() {
  const { resource, ...transfer } = useTransferResource('InnovationPack');
  return { pack: resource, ...transfer };
}
