import { renderHook } from '@testing-library/react';
import { beforeEach, describe, expect, test, vi } from 'vitest';
import type { LeadItem } from '@/crd/components/space/sidebar/InfoBlock';

const mockContactability = vi.fn();
let mockUserId: string | undefined = 'me';

// The leads come from the page's native Space document; contactability is still the legacy query, which the
// new server refuses (usersContactability is not served), so at runtime no lead offers Message yet.
vi.mock('@/core/apollo/generated/apollo-hooks', () => ({
  useUsersContactabilityQuery: (options: unknown) => mockContactability(options),
}));
vi.mock('@/domain/space/hooks/useSpacePage', () => ({
  useSpacePageData: (id: string | undefined) =>
    id
      ? {
          node: {
            id,
            handle: 'space',
            leads: [
              { id: 'u-on', actorType: 'user', url: '/u/open', about: { displayName: 'Open' } },
              { id: 'u-off', actorType: 'user', url: '/u/closed', about: { displayName: 'Closed' } },
            ],
          },
        }
      : undefined,
}));
vi.mock('@/domain/community/userCurrent/useCurrentUserContext', () => ({
  useCurrentUserContext: () => ({ userModel: mockUserId ? { id: mockUserId } : undefined }),
}));

const { useCrdSpaceLeads } = await import('./useCrdSpaceLeads');

const canMessage = (leads: LeadItem[], id: string) => leads.find(lead => lead.id === id)?.preview?.canMessage;

describe('useCrdSpaceLeads contactability', () => {
  beforeEach(() => {
    mockUserId = 'me';
    mockContactability.mockReset();
  });

  test('only a lead who accepts messages keeps the Message action', () => {
    mockContactability.mockReturnValue({
      data: {
        users: [
          { id: 'u-on', isContactable: true },
          { id: 'u-off', isContactable: false },
        ],
      },
    });
    const { result } = renderHook(() => useCrdSpaceLeads('space-1'));
    expect(canMessage(result.current.leads, 'u-on')).toBe(true);
    expect(canMessage(result.current.leads, 'u-off')).toBe(false);
    expect(mockContactability).toHaveBeenCalledWith({ variables: { ids: ['u-off', 'u-on'] }, skip: false });
  });

  test('no lead offers Message until the answer arrives', () => {
    mockContactability.mockReturnValue({ data: undefined });
    const { result } = renderHook(() => useCrdSpaceLeads('space-1'));
    expect(canMessage(result.current.leads, 'u-on')).toBe(false);
  });

  test('a signed-out viewer never sends the query', () => {
    mockUserId = undefined;
    mockContactability.mockReturnValue({ data: undefined });
    renderHook(() => useCrdSpaceLeads('space-1'));
    expect(mockContactability).not.toHaveBeenCalledWith(expect.objectContaining({ skip: false }));
  });
});
