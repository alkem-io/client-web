import { useSetPromotionMutation } from '@/core/apollo/generated-v2/apollo-hooks';

export function usePromotion(__typename: 'Space' | 'InnovationPack' | 'Agent', context?: object) {
  return useSetPromotionMutation({
    context,
    update(cache, { data }) {
      const row = data?.setPromotion;
      if (row) cache.modify({ id: cache.identify({ __typename, id: row.id }), fields: { promote: () => row.promote } });
    },
  });
}
