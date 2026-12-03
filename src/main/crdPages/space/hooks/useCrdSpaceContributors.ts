import { usePostDetailQuery, useSpaceContributorCardsQuery } from '@/core/apollo/generated-v2/apollo-hooks';
import type { ContributorTypeId } from '@/crd/forms/callout/types';
import { useCachedPost } from '@/domain/collaboration/callout/useCalloutDetails/useCalloutDetails';
import { contributorTypeToServer } from '../callout/contributorCollectionMapper';
import { nativeContributorCards, nativeContributorCollection } from '../dataMappers/contributorCollectionDataMapper';

export function useCrdSpaceContributors(calloutId: string | undefined, requestedType?: ContributorTypeId) {
  const cached = useCachedPost(calloutId);
  const { data } = usePostDetailQuery({
    variables: { id: calloutId ?? '' },
    skip: !calloutId || Boolean(cached),
  });
  const node = data?.post;
  const post = cached ?? (node && 'content' in node ? node : undefined);
  const collection = nativeContributorCollection(post?.content);
  const activeType = requestedType ?? collection.defaultType;
  const {
    data: cardData,
    loading,
    error,
  } = useSpaceContributorCardsQuery({
    variables: { post: calloutId ?? '', actorType: contributorTypeToServer(activeType).toLowerCase() },
    skip: !calloutId || post?.content?.__typename !== 'ContributorsContent',
  });
  if (error) throw error;
  const cards = nativeContributorCards(cardData?.post?.content);
  return {
    ...collection,
    activeType,
    loading: !post || loading,
    getCards: (type: ContributorTypeId) => (type === activeType ? cards : undefined),
  };
}
