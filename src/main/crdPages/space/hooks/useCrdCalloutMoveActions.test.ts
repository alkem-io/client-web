import { ApolloError } from '@apollo/client';
import { act, renderHook } from '@testing-library/react';
import { describe, expect, it, vi } from 'vitest';

const sortOrderOptions = vi.fn();
const updateSortOrder = vi.fn();
const notify = vi.fn();
const { refreshSpacePostWindows, client } = vi.hoisted(() => ({ refreshSpacePostWindows: vi.fn(), client: {} }));

vi.mock('@apollo/client', async importOriginal => ({
  ...(await importOriginal<typeof import('@apollo/client')>()),
  useApolloClient: () => client,
}));
vi.mock('@/domain/space/hooks/spacePostWindows', () => ({ refreshSpacePostWindows }));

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
    expect(updateSortOrder.mock.calls[0][0]).toMatchObject({
      variables: { input: { parent: 'set-1', ids: ['b', 'a'] } },
    });
    expect(refreshSpacePostWindows).not.toHaveBeenCalled();
    expect(notify).not.toHaveBeenCalled();
    // The one message, with the server's reason, as upstream's global error link would show it.
    expect(handleError).toHaveBeenCalledExactlyOnceWith(refusal);
  });

  it('refreshes the ordered windows only after a successful reorder', async () => {
    updateSortOrder.mockResolvedValueOnce({});
    const { result } = renderHook(() =>
      useCrdCalloutMoveActions({ calloutsSetId: 'space-1', orderedCalloutIds: ['a', 'b'], calloutId: 'b' })
    );
    await act(async () => {
      await result.current.onMoveUp?.();
    });
    expect(refreshSpacePostWindows).toHaveBeenCalledExactlyOnceWith(client, 'space-1');
  });
});
