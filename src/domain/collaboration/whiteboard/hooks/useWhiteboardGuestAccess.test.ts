import { act, renderHook } from '@testing-library/react';
import { describe, expect, it, vi } from 'vitest';

// Upstream's #10654 case on the native guest-offer hook (WP-OFF1): the legacy guest-access mutation is the native offer.
const createOffer = vi.fn();
const useCreateWhiteboardGuestOfferMutationMock = vi.fn((_options?: { context?: unknown }) => [
  createOffer,
  { loading: false },
]);
const handleApolloError = vi.fn();
vi.mock('@/core/apollo/generated-v2/apollo-hooks', () => ({
  useWhiteboardGuestOffersQuery: () => ({ data: { node: { offers: [] } }, refetch: vi.fn() }),
  useCreateWhiteboardGuestOfferMutation: (options?: { context?: unknown }) =>
    useCreateWhiteboardGuestOfferMutationMock(options),
  useRevokeWhiteboardGuestOfferMutation: () => [vi.fn(), { loading: false }],
}));
vi.mock('@/core/apollo/hooks/useApolloErrorHandler', () => ({ useApolloErrorHandler: () => handleApolloError }));
vi.mock('@/core/analytics/events/collaborationGuestAccess', () => ({
  trackGuestAccessToggleAttempt: vi.fn(),
  trackGuestAccessToggleFailure: vi.fn(),
  trackGuestAccessToggleSuccess: vi.fn(),
}));

import { AuthorizationPrivilege } from '@/core/apollo/generated/graphql-schema';
import useWhiteboardGuestAccess from './useWhiteboardGuestAccess';

describe('useWhiteboardGuestAccess', () => {
  it("leaves a failed toggle to the global error handler, which shows the server's reason, and adds no inline error", async () => {
    const refused = new Error('refused');
    createOffer.mockRejectedValueOnce(refused);
    const { result } = renderHook(() =>
      useWhiteboardGuestAccess({
        whiteboard: { id: 'wb-1', authorization: { myPrivileges: [AuthorizationPrivilege.PublicShare] } },
      })
    );

    await act(async () => {
      await result.current.onToggle(true).catch(() => undefined);
    });

    expect(useCreateWhiteboardGuestOfferMutationMock).toHaveBeenCalledWith(undefined);
    expect(createOffer).toHaveBeenCalled();
    expect(handleApolloError).toHaveBeenCalledWith(refused);
    expect(result.current.hasError).toBe(false);
  });
});
