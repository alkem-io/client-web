import { renderHook } from '@testing-library/react';
import { beforeEach, describe, expect, test, vi } from 'vitest';
import type { LeadItem } from '@/crd/components/space/sidebar/InfoBlock';

const mockLegacy = vi.fn();
let mockUserId: string | undefined = 'me';

// The leads and their Message verdict (ActorCan.message) come from the page's native Space document; no other request.
vi.mock('@/core/apollo/generated/apollo-hooks', () => ({
  useUsersContactabilityQuery: (options: unknown) => mockLegacy(options),
}));
vi.mock('@/domain/space/hooks/useSpacePage', () => ({
  useSpacePageData: (id: string | undefined) =>
    id
      ? {
          node: {
            id,
            handle: 'space',
            leads: [
              { id: 'u-on', actorType: 'user', url: '/u/open', about: { displayName: 'Open' }, can: { message: true } },
              {
                id: 'u-off',
                actorType: 'user',
                url: '/u/closed',
                about: { displayName: 'Closed' },
                can: { message: false },
              },
              { id: 'u-none', actorType: 'user', url: '/u/none', about: { displayName: 'Unanswered' } },
              { id: 'me', actorType: 'user', url: '/u/me', about: { displayName: 'Me' }, can: { message: true } },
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

describe('useCrdSpaceLeads Message verdict', () => {
  beforeEach(() => {
    mockUserId = 'me';
    mockLegacy.mockReset();
  });

  test('a lead offers Message exactly when its face says can.message', () => {
    const { result } = renderHook(() => useCrdSpaceLeads('space-1'));
    expect(canMessage(result.current.leads, 'u-on')).toBe(true);
    expect(canMessage(result.current.leads, 'u-off')).toBe(false);
    expect(canMessage(result.current.leads, 'u-none')).toBe(false);
    expect(canMessage(result.current.leads, 'me')).toBe(false);
  });

  test('no legacy contactability request is made', () => {
    renderHook(() => useCrdSpaceLeads('space-1'));
    mockUserId = undefined;
    renderHook(() => useCrdSpaceLeads('space-1'));
    expect(mockLegacy).not.toHaveBeenCalled();
  });

  test('a signed-out viewer gets no Message action', () => {
    mockUserId = undefined;
    const { result } = renderHook(() => useCrdSpaceLeads('space-1'));
    expect(canMessage(result.current.leads, 'u-on')).toBe(false);
  });
});
