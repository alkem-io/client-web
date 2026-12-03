import { usePollPostChangedSubscription } from '@/core/apollo/generated-v2/apollo-hooks';

type UsePollSubscriptionsParams = {
  pollId: string | undefined;
  skip?: boolean;
};

/** A native poll is its post (pollId is the post id). Upstream's pollVoteUpdated and pollOptionsChanged are one server
 * field, postChanged; Apollo writes the pushed post into the cached post by id, the write upstream made by hand. */
export const usePollSubscriptions = ({ pollId, skip = false }: UsePollSubscriptionsParams) => {
  usePollPostChangedSubscription({
    variables: { post: pollId ?? '' },
    skip: skip || !pollId,
  });
};
