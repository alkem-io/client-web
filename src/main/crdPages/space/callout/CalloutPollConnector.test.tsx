/** @vitest-environment jsdom */
import { act, render } from '@testing-library/react';
import { beforeEach, describe, expect, it, vi } from 'vitest';
import { PollResultsDetail, PollStatus } from '@/core/apollo/generated/graphql-schema';
import type { CalloutDetailsModelExtended } from '@/domain/collaboration/callout/models/CalloutDetailsModel';
import type { PollDetailsModel } from '@/domain/collaboration/poll/models/PollModels';
import { CalloutPollConnector } from './CalloutPollConnector';

const harness = vi.hoisted(() => ({
  addOption: vi.fn(),
  castVote: vi.fn(),
  handleError: vi.fn(),
  pollProps: undefined as undefined | { onSubmitCustomOption?: (text: string) => void },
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
  CalloutPoll: (props: { onSubmitCustomOption?: (text: string) => void }) => {
    harness.pollProps = props;
    return null;
  },
}));
vi.mock('@/crd/components/dialogs/ConfirmationDialog', () => ({ ConfirmationDialog: () => null }));

const poll = (maxResponses: number): PollDetailsModel => ({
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
  myVote: { id: 'post-1', selectedOptions: [{ id: 'opt-1' }] },
});

const renderConnector = (maxResponses: number) =>
  render(
    <CalloutPollConnector
      callout={
        {
          framing: { poll: poll(maxResponses) },
        } as unknown as CalloutDetailsModelExtended
      }
    />
  );

// addPollOption answers the poll's post; the new option is the one the poll did not have.
const addedPost = {
  data: {
    addPollOption: {
      id: 'post-1',
      content: {
        options: [
          { id: 'opt-1', value: 'Pizza' },
          { id: 'opt-2', value: 'Soup' },
          { id: 'opt-new', value: 'Salad' },
        ],
      },
    },
  },
};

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

describe('CalloutPollConnector — add a custom option', () => {
  beforeEach(() => {
    harness.addOption.mockReset();
    harness.castVote.mockReset().mockResolvedValue({});
    harness.handleError.mockReset();
    harness.pollProps = undefined;
  });

  it('a single-choice poll votes the new option from the returned post', async () => {
    harness.addOption.mockResolvedValue(addedPost);
    renderConnector(1);

    await act(async () => harness.pollProps?.onSubmitCustomOption?.('Salad'));

    expect(harness.addOption).toHaveBeenCalledWith('Salad');
    expect(harness.castVote).toHaveBeenCalledWith(['opt-new']);
  });

  it('a multiple-choice poll adds the new option to the current selection', async () => {
    harness.addOption.mockResolvedValue(addedPost);
    renderConnector(0);

    await act(async () => harness.pollProps?.onSubmitCustomOption?.('Salad'));

    expect(harness.castVote).toHaveBeenCalledWith(['opt-1', 'opt-new']);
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
