import { act, renderHook } from '@testing-library/react';
import { beforeEach, describe, expect, test, vi } from 'vitest';
import { usePollVote } from './usePollVote';

const mockVoteMutation = vi.fn().mockResolvedValue({ data: {} });
const handleError = vi.fn();
const mockApolloClient = {
  readFragment: vi.fn(),
  cache: { identify: ({ __typename, id }: { __typename: string; id: string }) => `${__typename}:${id}` },
};

vi.mock('@apollo/client', () => ({
  useApolloClient: () => mockApolloClient,
}));

vi.mock('@/core/apollo/hooks/useApolloErrorHandler', () => ({
  useApolloErrorHandler: () => handleError,
}));

const mutationHookOptions = vi.fn();

vi.mock('@/core/apollo/generated-v2/apollo-hooks', () => ({
  PostBodyFragmentDoc: 'PostBodyFragmentDoc',
  usePollVoteMutation: (options: unknown) => {
    mutationHookOptions(options);
    return [mockVoteMutation, { loading: false, error: undefined }];
  },
}));

type Option = { id: string; value: string; sortOrder: number; votes: number | null; percentage: number | null };

const option = (id: string, votes: number | null, percentage: number | null, mine = false) =>
  ({ __typename: 'PollOption', id, value: id, sortOrder: 0, votes, percentage, voters: null, mine }) as Option;

const cachedPost = (poll: { totalVotes: number | null; myVotes: string[]; options: Option[] }) => ({
  __typename: 'Post',
  id: 'poll-1',
  contentKind: 'poll',
  content: { __typename: 'PollContent', question: 'Test Poll', status: 'OPEN', settings: {}, ...poll },
});

const basePost = cachedPost({
  totalVotes: 5,
  myVotes: [],
  options: [option('opt-1', 3, 60), option('opt-2', 2, 40)],
});

const votedPost = cachedPost({
  totalVotes: 5,
  myVotes: ['opt-1'],
  options: [option('opt-1', 3, 60, true), option('opt-2', 2, 40)],
});

const optimisticPoll = (call = 0) => mockVoteMutation.mock.calls[call][0].optimisticResponse.vote.content;

describe('usePollVote', () => {
  beforeEach(() => {
    mockVoteMutation.mockClear();
    mockApolloClient.readFragment.mockReset();
    mockApolloClient.readFragment.mockReturnValue(basePost);
  });

  test("reports a refused vote with the server's reason; the native client has no global error link", () => {
    renderHook(() => usePollVote({ pollId: 'poll-1' }));

    expect(mutationHookOptions).toHaveBeenCalledWith({ onError: handleError });
  });

  test("castVote votes the selected options on the poll's post", async () => {
    const { result } = renderHook(() => usePollVote({ pollId: 'poll-1' }));

    await act(async () => {
      result.current.castVote(['opt-1']);
    });

    expect(mockVoteMutation).toHaveBeenCalledWith(
      expect.objectContaining({ variables: { post: 'poll-1', options: ['opt-1'] } })
    );
    expect(mockApolloClient.readFragment).toHaveBeenCalledWith(
      expect.objectContaining({ id: 'Post:poll-1', fragmentName: 'PostBody' })
    );
  });

  test('optimistic response increments totalVotes for new vote', async () => {
    const { result } = renderHook(() => usePollVote({ pollId: 'poll-1' }));

    await act(async () => {
      result.current.castVote(['opt-1']);
    });

    expect(optimisticPoll().totalVotes).toBe(6); // 5 + 1 (new vote)
  });

  test('optimistic response does not increment totalVotes for vote change', async () => {
    mockApolloClient.readFragment.mockReturnValue(votedPost);
    const { result } = renderHook(() => usePollVote({ pollId: 'poll-1' }));

    await act(async () => {
      result.current.castVote(['opt-2']);
    });

    expect(optimisticPoll().totalVotes).toBe(5); // unchanged
  });

  test('optimistic response updates option vote counts correctly', async () => {
    mockApolloClient.readFragment.mockReturnValue(votedPost);
    const { result } = renderHook(() => usePollVote({ pollId: 'poll-1' }));

    await act(async () => {
      result.current.castVote(['opt-2']);
    });

    const options = optimisticPoll().options;
    expect(options[0].votes).toBe(2); // opt-1: 3 - 1
    expect(options[1].votes).toBe(3); // opt-2: 2 + 1
    expect(options.map((o: Option & { percentage: number }) => o.percentage)).toEqual([40, 60]);
  });

  test('optimistic response sets myVote with selected options', async () => {
    const { result } = renderHook(() => usePollVote({ pollId: 'poll-1' }));

    await act(async () => {
      result.current.castVote(['opt-1', 'opt-2']);
    });

    const poll = optimisticPoll();
    expect(poll.myVotes).toEqual(['opt-1', 'opt-2']);
    expect(poll.options.map((o: Option & { mine: boolean }) => o.mine)).toEqual([true, true]);
  });

  test('the optimistic answer is the cached post with only its poll content changed', async () => {
    const { result } = renderHook(() => usePollVote({ pollId: 'poll-1' }));

    await act(async () => {
      result.current.castVote(['opt-1']);
    });

    const { content, ...post } = mockVoteMutation.mock.calls[0][0].optimisticResponse.vote;
    const { content: cachedContent, ...cached } = basePost;
    expect(post).toEqual(cached);
    expect(content).toMatchObject({ __typename: 'PollContent', question: cachedContent.question });
  });

  test('a count the server hides stays hidden in the optimistic answer', async () => {
    mockApolloClient.readFragment.mockReturnValue(
      cachedPost({ totalVotes: null, myVotes: [], options: [option('opt-1', null, null), option('opt-2', null, null)] })
    );
    const { result } = renderHook(() => usePollVote({ pollId: 'poll-1' }));

    await act(async () => {
      result.current.castVote(['opt-1']);
    });

    const poll = optimisticPoll();
    expect(poll.totalVotes).toBeNull();
    expect(poll.options.map((o: Option) => [o.votes, o.percentage])).toEqual([
      [null, null],
      [null, null],
    ]);
  });

  test('castVote still votes without an optimistic answer when the post is not cached', async () => {
    mockApolloClient.readFragment.mockReturnValue(null);
    const { result } = renderHook(() => usePollVote({ pollId: 'poll-1' }));

    await act(async () => {
      result.current.castVote(['opt-1']);
    });

    expect(mockVoteMutation).toHaveBeenCalledWith({
      variables: { post: 'poll-1', options: ['opt-1'] },
      optimisticResponse: undefined,
    });
  });

  test('removeVote votes an empty list, with the vote taken off optimistically', async () => {
    mockApolloClient.readFragment.mockReturnValue(votedPost);
    const { result } = renderHook(() => usePollVote({ pollId: 'poll-1' }));

    await act(async () => {
      result.current.removeVote();
    });

    expect(mockVoteMutation).toHaveBeenCalledWith(
      expect.objectContaining({ variables: { post: 'poll-1', options: [] } })
    );
    const poll = optimisticPoll();
    expect(poll.totalVotes).toBe(4);
    expect(poll.myVotes).toEqual([]);
    expect(poll.options.map((o: Option & { mine: boolean }) => [o.votes, o.mine])).toEqual([
      [2, false],
      [2, false],
    ]);
    expect(result.current.voteRemoved).toBe(true);
  });

  test.each([false, true])('board voting preserves columns, tasks and masked results (remove: %s)', async remove => {
    const post = cachedPost({
      totalVotes: null,
      myVotes: ['opt-1'],
      options: [option('opt-1', null, null, true), option('opt-2', null, null)],
    });
    const board = {
      __typename: 'TaskBoardContent',
      columns: [{ id: 'doing' }],
      tasks: [{ id: 'task-1', columnId: 'doing' }],
      framing: post.content,
    };
    mockApolloClient.readFragment.mockReturnValue({ ...post, contentKind: 'task_board', content: board });
    const { result } = renderHook(() => usePollVote({ pollId: 'poll-1' }));

    await act(async () => {
      if (remove) {
        result.current.removeVote();
      } else {
        result.current.castVote(['opt-2']);
      }
    });

    const selection = remove ? [] : ['opt-2'];
    expect(mockVoteMutation).toHaveBeenCalledWith(
      expect.objectContaining({ variables: { post: 'poll-1', options: selection } })
    );
    expect(optimisticPoll()).toEqual({
      ...board,
      framing: {
        ...post.content,
        myVotes: selection,
        options: [option('opt-1', null, null), option('opt-2', null, null, !remove)],
      },
    });
  });

  test('removeVote does nothing when the cached post holds no vote (removed from another tab)', async () => {
    const { result } = renderHook(() => usePollVote({ pollId: 'poll-1' }));

    await act(async () => {
      result.current.removeVote();
    });

    expect(mockVoteMutation).not.toHaveBeenCalled();
  });
});
