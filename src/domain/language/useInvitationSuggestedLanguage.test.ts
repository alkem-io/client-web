/**
 * T012 paired tests — useInvitationSuggestedLanguage (DL-7 / R-6 determinism).
 *
 * Covers:
 *  - skip for unauthenticated users
 *  - skip when account already has a language set
 *  - skip when account languageOfferAnswered = true
 *  - no invitations → null
 *  - single eligible suggestion returned
 *  - two eligible suggestions: latest createdDate wins (DL-7)
 *  - latest invitation ineligible (null suggestedLanguage) → next-latest eligible wins
 *
 * Native read: Viewer.pendingInvitations[].language (V2InvitationSuggestedLanguage); the legacy UserPendingMemberships
 * operation is not served and is never called.
 */
import { renderHook } from '@testing-library/react';
import { describe, expect, it, vi } from 'vitest';

// ── mocks ────────────────────────────────────────────────────────────────────

const mockUseCurrentUserContext = vi.fn();
vi.mock('@/domain/community/userCurrent/useCurrentUserContext', () => ({
  useCurrentUserContext: () => mockUseCurrentUserContext(),
}));

const mockUseInvitationLanguageQuery = vi.fn();
vi.mock('@/core/apollo/generated-v2/apollo-hooks', () => ({
  useV2InvitationSuggestedLanguageQuery: (opts: unknown) => mockUseInvitationLanguageQuery(opts),
}));
// The legacy client is never used in the language flow.
vi.mock('@/core/apollo/generated/apollo-hooks', () => ({
  useUserPendingMembershipsQuery: () => {
    throw new Error('Unserved legacy query');
  },
}));

// ── helpers ──────────────────────────────────────────────────────────────────

type MinimalUser = {
  settings?: {
    language?: string | null;
    languageOfferAnswered?: boolean;
  };
};

const makeUserCtx = (overrides: { isAuthenticated?: boolean; user?: MinimalUser } = {}) => ({
  isAuthenticated: overrides.isAuthenticated ?? true,
  userModel: overrides.user ?? { settings: { language: null, languageOfferAnswered: false } },
});

// A native MembershipRequest of Viewer.pendingInvitations.
const makeInvitation = (language: string | null, createdAt: string) => ({
  __typename: 'MembershipRequest',
  id: `inv-${createdAt}`,
  createdAt,
  language,
});
const pending = (pendingInvitations: ReturnType<typeof makeInvitation>[]) => ({
  data: { viewer: { __typename: 'Viewer', id: 'viewer-1', pendingInvitations } },
});

// ── tests ────────────────────────────────────────────────────────────────────

describe('useInvitationSuggestedLanguage', () => {
  it('returns null for unauthenticated users (skip=true)', async () => {
    mockUseCurrentUserContext.mockReturnValue(makeUserCtx({ isAuthenticated: false }));
    mockUseInvitationLanguageQuery.mockReturnValue({ data: undefined });

    const { useInvitationSuggestedLanguage } = await import('./useInvitationSuggestedLanguage');
    const { result } = renderHook(() => useInvitationSuggestedLanguage());

    expect(result.current).toBeNull();
    // Query must have been called with skip=true
    expect(mockUseInvitationLanguageQuery).toHaveBeenCalledWith(expect.objectContaining({ skip: true }));
  });

  it('returns null when account already has language set (skip=true)', async () => {
    mockUseCurrentUserContext.mockReturnValue(
      makeUserCtx({ user: { settings: { language: 'nl', languageOfferAnswered: false } } })
    );
    mockUseInvitationLanguageQuery.mockReturnValue({ data: undefined });

    const { useInvitationSuggestedLanguage } = await import('./useInvitationSuggestedLanguage');
    const { result } = renderHook(() => useInvitationSuggestedLanguage());

    expect(result.current).toBeNull();
    expect(mockUseInvitationLanguageQuery).toHaveBeenCalledWith(expect.objectContaining({ skip: true }));
  });

  it('returns null when languageOfferAnswered=true (skip=true)', async () => {
    mockUseCurrentUserContext.mockReturnValue(
      makeUserCtx({ user: { settings: { language: null, languageOfferAnswered: true } } })
    );
    mockUseInvitationLanguageQuery.mockReturnValue({ data: undefined });

    const { useInvitationSuggestedLanguage } = await import('./useInvitationSuggestedLanguage');
    const { result } = renderHook(() => useInvitationSuggestedLanguage());

    expect(result.current).toBeNull();
  });

  it('returns null when no pending invitations', async () => {
    mockUseCurrentUserContext.mockReturnValue(makeUserCtx());
    mockUseInvitationLanguageQuery.mockReturnValue(pending([]));

    const { useInvitationSuggestedLanguage } = await import('./useInvitationSuggestedLanguage');
    const { result } = renderHook(() => useInvitationSuggestedLanguage());

    expect(result.current).toBeNull();
  });

  it('returns the single eligible suggestion', async () => {
    mockUseCurrentUserContext.mockReturnValue(makeUserCtx());
    mockUseInvitationLanguageQuery.mockReturnValue(pending([makeInvitation('nl', '2024-01-10T10:00:00Z')]));

    const { useInvitationSuggestedLanguage } = await import('./useInvitationSuggestedLanguage');
    const { result } = renderHook(() => useInvitationSuggestedLanguage());

    expect(result.current).toBe('nl');
  });

  it('returns latest-created suggestion when two eligible invitations exist (DL-7 determinism)', async () => {
    mockUseCurrentUserContext.mockReturnValue(makeUserCtx());
    mockUseInvitationLanguageQuery.mockReturnValue(
      pending([
        // Older invitation comes FIRST in array — but latest must win.
        makeInvitation('nl', '2024-01-05T08:00:00Z'),
        makeInvitation('de', '2024-01-10T15:00:00Z'),
      ])
    );

    const { useInvitationSuggestedLanguage } = await import('./useInvitationSuggestedLanguage');
    const { result } = renderHook(() => useInvitationSuggestedLanguage());

    // 'de' has a later createdDate, so it should win regardless of array order.
    expect(result.current).toBe('de');
  });

  it('skips ineligible (null suggestedLanguage) invitations and returns next-latest eligible', async () => {
    mockUseCurrentUserContext.mockReturnValue(makeUserCtx());
    mockUseInvitationLanguageQuery.mockReturnValue(
      pending([
        // Latest has no suggestion — should be skipped.
        makeInvitation(null, '2024-02-01T12:00:00Z'),
        makeInvitation('es', '2024-01-15T09:00:00Z'),
        makeInvitation('nl', '2024-01-01T00:00:00Z'),
      ])
    );

    const { useInvitationSuggestedLanguage } = await import('./useInvitationSuggestedLanguage');
    const { result } = renderHook(() => useInvitationSuggestedLanguage());

    // null invitation skipped; 'es' has the later eligible createdDate.
    expect(result.current).toBe('es');
  });

  it('reads the native pending invitations, cache-first, for a never-chose user', async () => {
    mockUseCurrentUserContext.mockReturnValue(makeUserCtx());
    mockUseInvitationLanguageQuery.mockReturnValue(pending([makeInvitation('fr', '2024-03-01T00:00:00Z')]));

    const { useInvitationSuggestedLanguage } = await import('./useInvitationSuggestedLanguage');
    const { result } = renderHook(() => useInvitationSuggestedLanguage());

    expect(mockUseInvitationLanguageQuery).toHaveBeenCalledWith({ skip: false, fetchPolicy: 'cache-first' });
    expect(result.current).toBe('fr');
  });
});
