import { render, screen } from '@testing-library/react';
import { describe, expect, it } from 'vitest';
import { CalloutPoll, type CalloutPollProps } from './CalloutPoll';

const props = (overrides: Partial<CalloutPollProps>): CalloutPollProps => ({
  title: 'Lunch?',
  options: [
    { id: 'o1', text: 'Pizza', sortOrder: 0, isSelected: false },
    { id: 'o2', text: 'Soup', sortOrder: 1, isSelected: false },
  ],
  selectedOptionIds: [],
  isSingleChoice: false,
  isClosed: false,
  canVote: true,
  showResults: false,
  showTotalOnly: false,
  resultsDetail: 'full',
  hasVoted: false,
  isAnonymous: false,
  showAddCustomOption: false,
  isAddingCustomOption: false,
  onChange: () => {},
  onRemoveVote: () => {},
  ...overrides,
});

// A cast vote locks the options until it is removed (server-go#290); the lock never depends on other voters.
describe('CalloutPoll — option lock', () => {
  it.each([
    ['multiple choice', false, 'checkbox'],
    ['single choice', true, 'radio'],
  ] as const)('%s: options are enabled before the viewer votes', (_name, isSingleChoice, role) => {
    render(<CalloutPoll {...props({ isSingleChoice })} />);

    for (const option of screen.getAllByRole(role)) expect(option).toBeEnabled();
  });

  it.each([
    ['multiple choice', false, 'checkbox'],
    ['single choice', true, 'radio'],
  ] as const)(
    '%s: options are disabled once the viewer has voted, and the vote can be removed',
    (_name, isSingleChoice, role) => {
      render(<CalloutPoll {...props({ isSingleChoice, hasVoted: true, selectedOptionIds: ['o1'] })} />);

      for (const option of screen.getAllByRole(role)) expect(option).toBeDisabled();
      expect(screen.getByRole('button', { name: 'poll.status.removeMyVote' })).toBeEnabled();
    }
  );

  // An added option becomes part of the vote, so the row is part of the lock.
  it.each([
    ['multiple choice', false],
    ['single choice', true],
  ] as const)(
    '%s: adding an option is offered before the viewer votes, and not once they have',
    (_name, isSingleChoice) => {
      const addOption = { name: 'poll.customOption.placeholder' };
      const { unmount } = render(<CalloutPoll {...props({ isSingleChoice, showAddCustomOption: true })} />);
      expect(screen.getByRole('button', addOption)).toBeEnabled();
      unmount();

      render(
        <CalloutPoll
          {...props({ isSingleChoice, showAddCustomOption: true, hasVoted: true, selectedOptionIds: ['o1'] })}
        />
      );
      expect(screen.queryByRole('button', addOption)).not.toBeInTheDocument();
      expect(screen.getAllByRole(isSingleChoice ? 'radio' : 'checkbox')).toHaveLength(2);
    }
  );

  it('options are disabled for a viewer who may not vote, and for a closed poll', () => {
    const { unmount } = render(<CalloutPoll {...props({ canVote: false })} />);
    for (const option of screen.getAllByRole('checkbox')) expect(option).toBeDisabled();
    unmount();

    render(<CalloutPoll {...props({ isClosed: true })} />);
    for (const option of screen.getAllByRole('checkbox')) expect(option).toBeDisabled();
  });
});
