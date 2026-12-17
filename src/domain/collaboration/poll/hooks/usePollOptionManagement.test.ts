import { act, renderHook } from '@testing-library/react';
import { beforeEach, describe, expect, test, vi } from 'vitest';
import { usePollOptionManagement } from './usePollOptionManagement';

const mockReadPost = vi.fn();
const mockAddPollOption = vi.fn().mockResolvedValue({ data: {} });
const mockUpdatePollOptions = vi.fn().mockResolvedValue({ data: {} });
const mutationHookOptions = vi.fn();

vi.mock('@/core/apollo/generated-v2/apollo-hooks', () => ({
  usePostDetailLazyQuery: () => [mockReadPost, { loading: false }],
  usePollAddOptionMutation: (options: unknown) => {
    mutationHookOptions(options);
    return [mockAddPollOption, { loading: false }];
  },
  usePollUpdateOptionsMutation: (options: unknown) => {
    mutationHookOptions(options);
    return [mockUpdatePollOptions, { loading: false }];
  },
}));

describe('usePollOptionManagement', () => {
  beforeEach(() => {
    mockAddPollOption.mockClear();
    mockUpdatePollOptions.mockClear();
    mutationHookOptions.mockClear();
  });

  test('runs every option mutation with the context its caller passes', () => {
    renderHook(() => usePollOptionManagement({ pollId: 'poll-1', context: { skipGlobalErrorHandler: true } }));

    expect(mutationHookOptions).toHaveBeenCalledTimes(2);
    for (const [options] of mutationHookOptions.mock.calls) {
      expect(options).toEqual({ context: { skipGlobalErrorHandler: true } });
    }
  });

  test("addOption adds the value on the poll's post", async () => {
    const { result } = renderHook(() => usePollOptionManagement({ pollId: 'poll-1' }));

    await act(async () => {
      await result.current.addOption('New Option');
    });

    expect(mockAddPollOption).toHaveBeenCalledWith({
      variables: { post: 'poll-1', value: 'New Option' },
    });
  });

  test("updateOptions writes the whole option list on the poll's post", async () => {
    const { result } = renderHook(() => usePollOptionManagement({ pollId: 'poll-1' }));
    const options = [{ id: 'opt-2', value: 'Updated Text' }, { id: 'opt-1', value: 'A' }, { value: 'New' }];

    await act(async () => {
      await result.current.updateOptions(options);
    });

    expect(mockUpdatePollOptions).toHaveBeenCalledWith({ variables: { post: 'poll-1', options } });
  });
});
