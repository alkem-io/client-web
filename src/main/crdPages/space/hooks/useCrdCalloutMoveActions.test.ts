import { ApolloError } from '@apollo/client';
import { act, renderHook } from '@testing-library/react';
import { describe, expect, it, vi } from 'vitest';

const sortOrderOptions = vi.fn();
const updateSortOrder = vi.fn();
const notify = vi.fn();

vi.mock('@/core/apollo/generated-v2/apollo-hooks', () => ({
  useSpaceReorderLayoutPostsMutation: (options: unknown) => {
    sortOrderOptions(options);
    return [updateSortOrder, { loading: false }];
  },
}));
vi.mock('@/core/ui/notifications/useNotification', () => ({ useNotification: () => notify }));
// The native client has no global error link: a refused move reports through the Apollo error handler.
const handleError = vi.fn();
vi.mock('@/core/apollo/hooks/useApolloErrorHandler', () => ({ useApolloErrorHandler: () => handleError }));
vi.mock('@/core/logging/sentry/log', () => ({ error: vi.fn() }));

import { useCrdCalloutMoveActions } from './useCrdCalloutMoveActions';

describe('useCrdCalloutMoveActions', () => {
  it("leaves a refused move to the global error handler, which shows the server's reason", async () => {
    const refusal = new ApolloError({ graphQLErrors: [{ message: 'Refused' }] });
    updateSortOrder.mockRejectedValueOnce(refusal);
    const { result } = renderHook(() =>
      useCrdCalloutMoveActions({ calloutsSetId: 'set-1', orderedCalloutIds: ['a', 'b'], calloutId: 'a' })
    );

    await act(async () => {
      await result.current.onMoveDown?.();
    });

    expect(sortOrderOptions.mock.calls[0][0]).toBeUndefined();
    expect(updateSortOrder).toHaveBeenCalledTimes(1);
    // The callouts are the set owner's posts: reorderPosts with the owner as parent, the page's tree read again.
    expect(updateSortOrder.mock.calls[0][0]).toMatchObject({
      variables: { input: { parent: 'set-1', ids: ['b', 'a'] } },
      refetchQueries: ['SpaceTree', 'SpaceStageFeed', 'PostDetail', 'SpacePostResponses'],
    });
    expect(notify).not.toHaveBeenCalled();
    // The one message, with the server's reason, as upstream's global error link would show it.
    expect(handleError).toHaveBeenCalledExactlyOnceWith(refusal);
  });
});
