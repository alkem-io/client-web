import { useApolloClient } from '@apollo/client';
import { useState, useTransition } from 'react';
import { PostBodyFragmentDoc, usePollVoteMutation } from '@/core/apollo/generated-v2/apollo-hooks';
import type { PostBodyFragment } from '@/core/apollo/generated-v2/graphql-schema';
import { useApolloErrorHandler } from '@/core/apollo/hooks/useApolloErrorHandler';
import type { PollPostContent } from '@/domain/collaboration/poll/models/PollModels';
import { postFraming } from '@/domain/collaboration/post/postFraming';

type UsePollVoteParams = {
  /** The poll's post: a native poll is its post. */
  pollId: string;
};

/** The cached post as the vote leaves it, so the vote shows at once. A count or percentage the server hides stays
 * hidden; an empty selection removes the vote. */
const votedPost = (post: PostBodyFragment, poll: PollPostContent, selectedOptionIds: string[]): PostBodyFragment => {
  const totalDelta = (selectedOptionIds.length > 0 ? 1 : 0) - (poll.myVotes.length > 0 ? 1 : 0);
  const totalVotes = poll.totalVotes == null ? poll.totalVotes : Math.max(poll.totalVotes + totalDelta, 0);
  const framing: PollPostContent = {
    ...poll,
    totalVotes,
    myVotes: selectedOptionIds,
    options: poll.options.map(option => {
      const wasSelected = poll.myVotes.includes(option.id);
      const isNowSelected = selectedOptionIds.includes(option.id);
      const votes = option.votes == null ? option.votes : option.votes + Number(isNowSelected) - Number(wasSelected);
      return {
        ...option,
        mine: isNowSelected,
        votes,
        percentage:
          votes == null || totalVotes == null
            ? option.percentage
            : totalVotes > 0
              ? Math.round((votes / totalVotes) * 100)
              : 0,
      };
    }),
  };
  const content = post.content?.__typename === 'TaskBoardContent' ? { ...post.content, framing } : framing;
  return { ...post, content };
};

export const usePollVote = ({ pollId }: UsePollVoteParams) => {
  const [isPending, startTransition] = useTransition();
  const [voteRemoved, setVoteRemoved] = useState(false);
  const apolloClient = useApolloClient();
  const handleError = useApolloErrorHandler();

  // A refused vote shows the server's reason; the native client has no global error link (#10654).
  const [voteMutation, { loading: mutationLoading, error }] = usePollVoteMutation({ onError: handleError });

  const readCachedPost = () =>
    apolloClient.readFragment<PostBodyFragment>({
      id: apolloClient.cache.identify({ __typename: 'Post', id: pollId }),
      fragment: PostBodyFragmentDoc,
      fragmentName: 'PostBody',
    });

  const vote = (post: PostBodyFragment | null, selectedOptionIds: string[]) => {
    const poll = postFraming(post?.content);
    return voteMutation({
      variables: { post: pollId, options: selectedOptionIds },
      optimisticResponse:
        post && poll?.__typename === 'PollContent' ? { vote: votedPost(post, poll, selectedOptionIds) } : undefined,
    });
  };

  const castVote = (selectedOptionIds: string[]) => {
    setVoteRemoved(false);
    return vote(readCachedPost(), selectedOptionIds);
  };

  const removeVote = () => {
    setVoteRemoved(true);

    startTransition(async () => {
      // Make sure we have voted, and not removed the vote from some other tab
      // the cache is up to date thanks to the subscription
      const cachedPost = readCachedPost();
      const poll = postFraming(cachedPost?.content);
      if (poll?.__typename !== 'PollContent' || !poll.myVotes.length) {
        return;
      }

      await vote(cachedPost, []);
    });
  };

  return {
    castVote,
    removeVote,
    voteRemoved,
    loading: isPending || mutationLoading,
    error,
  };
};
