/** @vitest-environment jsdom */
import { act, render } from '@testing-library/react';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { PollResultsDetail, PollStatus } from '@/core/apollo/generated/graphql-schema';
import type { CalloutDetailsModelExtended } from '@/domain/collaboration/callout/models/CalloutDetailsModel';
import type { PollDetailsModel } from '@/domain/collaboration/poll/models/PollModels';
import { CalloutPollConnector } from './CalloutPollConnector';

const harness = vi.hoisted(() => ({
  addOption: vi.fn(),
  castVote: vi.fn(),
  handleError: vi.fn(),
  pollProps: undefined as
    | undefined
    | {
        selectedOptionIds?: string[];
        onChange?: (ids: string[]) => void;
        onSubmitCustomOption?: (text: string) => void;
      },
}));

vi.mock('react-i18next', () => ({ useTranslation: () => ({ t: (key: string) => key }) }));
vi.mock('@/core/apollo/hooks/useApolloErrorHandler', () => ({ useApolloErrorHandler: () => harness.handleError }));
vi.mock('@/domain/platform/config/useConfig', () => ({ useConfig: () => ({ isFeatureEnabled: () => false }) }));
vi.mock('@/domain/community/userCurrent/useCurrentUserContext', () => ({
  useCurrentUserContext: () => ({ isAuthenticated: true }),
}));
vi.mock('@/domain/collaboration/poll/hooks/usePollSubscriptions', () => ({ usePollSubscriptions: () => undefined }));
vi.mock('@/domain/collaboration/poll/hooks/usePollVote', () => ({
  usePollVote: () => ({ castVote: harness.castVote, removeVote: vi.fn(), voteRemoved: false, loading: false }),
}));
vi.mock('@/domain/collaboration/poll/hooks/usePollOptionManagement', () => ({
  usePollOptionManagement: () => ({ addOption: harness.addOption }),
}));
vi.mock('@/crd/components/callout/CalloutPoll', () => ({
  CalloutPoll: (props: NonNullable<typeof harness.pollProps>) => {
    harness.pollProps = props;
    return null;
  },
}));
vi.mock('@/crd/components/dialogs/ConfirmationDialog', () => ({ ConfirmationDialog: () => null }));

const poll = (maxResponses: number, voted = true): PollDetailsModel => ({
  id: 'post-1',
  title: 'Lunch?',
  status: PollStatus.Open,
  settings: {
    allowContributorsAddOptions: true,
    minResponses: 1,
    maxResponses,
    resultsVisibility: 'VISIBLE' as never,
    resultsDetail: PollResultsDetail.Full,
  },
  totalVotes: 1,
  canVote: true,
  canSeeDetailedResults: true,
  options: [
    { id: 'opt-1', text: 'Pizza', sortOrder: 0 },
    { id: 'opt-2', text: 'Soup', sortOrder: 1 },
  ],
  myVote: voted ? { id: 'post-1', selectedOptions: [{ id: 'opt-1' }] } : undefined,
});

const renderConnector = (maxResponses: number, voted = true) =>
  render(
    <CalloutPollConnector
      callout={
        {
          framing: { poll: poll(maxResponses, voted) },
        } as unknown as CalloutDetailsModelExtended
      }
    />
  );

// addPollOption answers the poll's post; the new option is the one the poll did not have.
const pollWithNewOption = {
  __typename: 'PollContent',
  options: [
    { id: 'opt-1', value: 'Pizza' },
    { id: 'opt-2', value: 'Soup' },
    { id: 'opt-new', value: 'Salad' },
  ],
};

const addedPost = (board: boolean) => ({
  data: {
    addPollOption: {
      id: 'post-1',
      content: board ? { __typename: 'TaskBoardContent', framing: pollWithNewOption } : pollWithNewOption,
    },
  },
});

describe('CalloutPollConnector — who may vote', () => {
  it.each([true, false])("passes the server's vote verdict (%s) to the poll", canVote => {
    render(
      <CalloutPollConnector
        callout={{ framing: { poll: { ...poll(0), canVote } } } as unknown as CalloutDetailsModelExtended}
      />
    );

    expect((harness.pollProps as { canVote?: boolean }).canVote).toBe(canVote);
  });
});

describe.each([false, true])('CalloutPollConnector — add a custom option (board: %s)', board => {
  beforeEach(() => {
    harness.addOption.mockReset();
    harness.castVote.mockReset().mockResolvedValue({});
    harness.handleError.mockReset();
    harness.pollProps = undefined;
  });

  afterEach(() => {
    vi.useRealTimers();
  });

  it('a single-choice poll votes the new option from the returned post', async () => {
    harness.addOption.mockResolvedValue(addedPost(board));
    renderConnector(1);

    await act(async () => harness.pollProps?.onSubmitCustomOption?.('Salad'));

    expect(harness.addOption).toHaveBeenCalledWith('Salad');
    expect(harness.castVote).toHaveBeenCalledWith(['opt-new']);
  });

  // Saving at once would lock the poll before the voter could choose anything else (#10917).
  it('a multiple-choice poll ticks the new option and saves the vote with the other ticks', async () => {
    vi.useFakeTimers();
    harness.addOption.mockResolvedValue(addedPost(board));
    renderConnector(0, false);

    act(() => harness.pollProps?.onChange?.(['opt-1']));
    await act(async () => harness.pollProps?.onSubmitCustomOption?.('Salad'));

    expect(harness.pollProps?.selectedOptionIds).toEqual(['opt-1', 'opt-new']);
    expect(harness.castVote).not.toHaveBeenCalled();

    act(() => harness.pollProps?.onChange?.(['opt-1', 'opt-new', 'opt-2']));
    act(() => {
      vi.advanceTimersByTime(2_000);
    });

    expect(harness.castVote).toHaveBeenCalledTimes(1);
    expect(harness.castVote).toHaveBeenCalledWith(['opt-1', 'opt-new', 'opt-2']);
  });

  it("a refused option shows the server's reason and casts no vote", async () => {
    const refusal = new Error('refused');
    harness.addOption.mockRejectedValue(refusal);
    renderConnector(1);

    await act(async () => harness.pollProps?.onSubmitCustomOption?.('Salad'));

    expect(harness.handleError).toHaveBeenCalledWith(refusal);
    expect(harness.castVote).not.toHaveBeenCalled();
  });
});
