import { act, renderHook } from '@testing-library/react';
import { describe, expect, it, vi } from 'vitest';
import { CalloutVisibility } from '@/core/apollo/generated/graphql-schema';

const setStatusOptions = vi.fn();
const deleteOptions = vi.fn();
const setStatus = vi.fn().mockResolvedValue({});
const deletePost = vi.fn().mockResolvedValue({});

vi.mock('@/core/apollo/generated-v2/apollo-hooks', () => ({
  useCalloutSetPostStatusMutation: (options: unknown) => {
    setStatusOptions(options);
    return [setStatus];
  },
  useCalloutDeletePostMutation: (options: unknown) => {
    deleteOptions(options);
    return [deletePost];
  },
}));

import { useCalloutManager } from './useCalloutManager';

describe('useCalloutManager', () => {
  it("leaves a refused visibility change or delete to the global error handler, which shows the server's reason", () => {
    renderHook(() => useCalloutManager());

    expect(setStatusOptions.mock.calls[0][0]?.context).toBeUndefined();
    expect(deleteOptions.mock.calls[0][0]?.context).toBeUndefined();
  });

  it('publishes, unpublishes and deletes the callout post natively', async () => {
    const { result } = renderHook(() => useCalloutManager());

    await act(async () => {
      await result.current.changeCalloutVisibility({ id: 'post-1' }, CalloutVisibility.Published, true);
      await result.current.changeCalloutVisibility({ id: 'post-1' }, CalloutVisibility.Draft, false);
      await result.current.deleteCallout({ id: 'post-1' });
    });

    expect(setStatus.mock.calls.map(call => call[0].variables)).toEqual([
      { id: 'post-1', event: 'publish', notify: true },
      { id: 'post-1', event: 'unpublish', notify: false },
    ]);
    expect(deletePost).toHaveBeenCalledWith({ variables: { id: 'post-1' } });
    expect(deleteOptions.mock.calls[0][0]?.refetchQueries).toEqual([
      'SpaceTree',
      'SpaceStageFeed',
      'PostDetail',
      'SpacePostResponses',
    ]);
  });
});
