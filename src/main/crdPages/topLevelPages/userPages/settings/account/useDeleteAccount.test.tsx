import { ApolloError } from '@apollo/client';
import { act, renderHook, waitFor } from '@testing-library/react';
import type { PropsWithChildren } from 'react';
import { MemoryRouter, useSearchParams } from 'react-router-dom';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import useDeleteAccount from './useDeleteAccount';

const mockRunPreflight = vi.fn();
const mockDeleteUserMutation = vi.fn();
const mockUseDeleteUserMutation = vi.fn();
const mockNavigate = vi.fn();
const mockEndKratosSsoSession = vi.fn();

// The pre-flight is the native deletePreflight on the user; the account deletion stays legacy's deleteUser (no native
// account deletion yet, WP-W7).
vi.mock('@/core/apollo/generated-v2/apollo-hooks', () => ({
  useV2DeleteAccountPreflightLazyQuery: () => [mockRunPreflight],
}));
vi.mock('@/core/apollo/generated/apollo-hooks', () => ({
  useAccountDeletionPreflightLazyQuery: () => {
    throw new Error('Unserved query');
  },
  useDeleteUserMutation: (options?: unknown) => {
    mockUseDeleteUserMutation(options);
    return [mockDeleteUserMutation];
  },
}));

vi.mock('@/core/routing/useNavigate', () => ({
  default: () => mockNavigate,
}));

vi.mock('@/core/auth/authentication/hooks/useKratosLogout', () => ({
  useKratosLogout: () => ({ endKratosSsoSession: mockEndKratosSsoSession }),
}));

const wrapperWithUrl =
  (url: string) =>
  ({ children }: PropsWithChildren) => <MemoryRouter initialEntries={[url]}>{children}</MemoryRouter>;

const useHarness = (userId: string | undefined, returnTabUrl: string) => {
  const result = useDeleteAccount(userId, returnTabUrl);
  const [searchParams] = useSearchParams();
  return { result, resumeParam: searchParams.get('resume') };
};

// deletePreflight as V2DeleteAccountPreflight returns it (admin.graphql; blocker groups per delete_blocker_kind).
const freshCanDelete = {
  __typename: 'DeletePreflight',
  allowed: true,
  sessionFresh: true,
  truncated: false,
  externalSubscriptionLinked: false,
  blockers: [] as unknown[],
};

const sample = (id: string, displayName: string, url: string, typename = 'Space') => ({
  __typename: 'DeleteBlockerSample',
  url,
  selfResolvable: true,
  node: { __typename: typename, id, about: { __typename: 'About', displayName } },
});

const freshBlocked = {
  ...freshCanDelete,
  allowed: false,
  blockers: [
    {
      __typename: 'DeleteBlocker',
      kind: 'HOSTED',
      resourceKind: 'space',
      count: 1,
      samples: [sample('space-1', 'My Space', '/my-space')],
    },
  ],
};

const stale = { ...freshCanDelete, sessionFresh: false };

const REAUTH_ATTEMPTED_KEY = 'alkemio_delete_account_reauth_attempted';

describe('useDeleteAccount', () => {
  let assignSpy: ReturnType<typeof vi.fn>;

  beforeEach(() => {
    vi.clearAllMocks();
    sessionStorage.clear();
    assignSpy = vi.fn();
    // `window.location.assign` drives the full-page OIDC redirect — jsdom's
    // native implementation throws "Not implemented: navigation", so it is
    // replaced with a spy for the duration of each test.
    Object.defineProperty(window, 'location', {
      value: { ...window.location, assign: assignSpy, origin: 'https://alkemio.test' },
      writable: true,
    });
    // No live Kratos session by default — most tests only care about the
    // BFF redirect; the fail-closed tests below override this to 'ended' /
    // 'failed'.
    mockEndKratosSsoSession.mockResolvedValue('no-session');
  });

  afterEach(() => {
    vi.restoreAllMocks();
    sessionStorage.clear();
  });

  it('opens the confirm dialog when the session is fresh and nothing blocks deletion', async () => {
    mockRunPreflight.mockResolvedValue({ data: { deletePreflight: freshCanDelete } });
    const { result } = renderHook(() => useHarness('user-1', '/user/me/settings/account'), {
      wrapper: wrapperWithUrl('/user/me/settings/account'),
    });

    await act(async () => result.current.result.onOpen());

    expect(result.current.result.dialog.kind).toBe('confirm');
    expect(assignSpy).not.toHaveBeenCalled();
  });

  it('routes to the blocked dialog with the itemized answer when blockers exist', async () => {
    mockRunPreflight.mockResolvedValue({ data: { deletePreflight: freshBlocked } });
    const { result } = renderHook(() => useHarness('user-1', '/user/me/settings/account'), {
      wrapper: wrapperWithUrl('/user/me/settings/account'),
    });

    await act(async () => result.current.result.onOpen());

    expect(result.current.result.dialog).toMatchObject({
      kind: 'blocked',
      blockers: [{ displayName: 'My Space' }],
    });
  });

  it('reads the native pre-flight of this user and maps its groups to the dialog kinds and totals', async () => {
    mockRunPreflight.mockResolvedValue({
      data: {
        deletePreflight: {
          ...freshCanDelete,
          allowed: false,
          truncated: true,
          blockers: [
            {
              __typename: 'DeleteBlocker',
              kind: 'LAST_HOLDER',
              resourceKind: 'organization',
              count: 2,
              samples: [sample('org-1', 'Acme', '/organization/acme', 'Organization')],
            },
            {
              __typename: 'DeleteBlocker',
              kind: 'HOSTED',
              resourceKind: 'virtual_contributor',
              count: 1,
              samples: [sample('vc-1', 'Helper', '/vc/helper', 'Agent')],
            },
            // a kind this client cannot render: dropped from the rows, while the decision still blocks
            { __typename: 'DeleteBlocker', kind: 'CHILD_SPACES', resourceKind: 'space', count: 4, samples: [] },
          ],
        },
      },
    });
    const { result } = renderHook(() => useHarness('user-1', '/user/me/settings/account'), {
      wrapper: wrapperWithUrl('/user/me/settings/account'),
    });

    await act(async () => result.current.result.onOpen());

    expect(mockRunPreflight).toHaveBeenCalledWith({ variables: { id: 'user-1' } });
    expect(result.current.result.dialog).toEqual({
      kind: 'blocked',
      truncated: true,
      blockers: [
        {
          kind: 'SOLE_ORGANIZATION_OWNER',
          resourceID: 'org-1',
          displayName: 'Acme',
          url: '/organization/acme',
          selfResolvable: true,
        },
        {
          kind: 'ACCOUNT_VIRTUAL_CONTRIBUTOR',
          resourceID: 'vc-1',
          displayName: 'Helper',
          url: '/vc/helper',
          selfResolvable: true,
        },
      ],
      totals: [
        { kind: 'SOLE_ORGANIZATION_OWNER', total: 2 },
        { kind: 'ACCOUNT_VIRTUAL_CONTRIBUTOR', total: 1 },
      ],
    });
  });

  it('routes a stale session to the OIDC BFF login BEFORE any dialog opens — never showing confirm on stale state', async () => {
    mockRunPreflight.mockResolvedValue({ data: { deletePreflight: stale } });
    const { result } = renderHook(() => useHarness('user-1', '/user/me/settings/account'), {
      wrapper: wrapperWithUrl('/user/me/settings/account'),
    });

    await act(async () => result.current.result.onOpen());

    expect(assignSpy).toHaveBeenCalledTimes(1);
    const target = assignSpy.mock.calls[0][0] as string;
    // The re-auth round trip must go through the BFF login route — the only
    // path whose callback re-mints the alkemio_session the server reads for
    // freshness. A Kratos-native login/browser redirect never does that.
    expect(target).toContain('/api/auth/oidc/login');
    expect(target).not.toContain('/ory/kratos/public');
    expect(target).toContain(encodeURIComponent('resume=delete-account'));
    // Never opens confirm — the dialog stays exactly where the preflight left it mid-redirect.
    expect(result.current.result.dialog.kind).not.toBe('confirm');
    // Sets the one-shot loop-guard marker so a resumed round trip that is
    // still stale can be told apart from a first attempt.
    expect(sessionStorage.getItem(REAUTH_ATTEMPTED_KEY)).toBe('1');
  });

  it('ends a live Kratos SSO session before the BFF redirect, so the round trip cannot silently ride it', async () => {
    mockRunPreflight.mockResolvedValue({ data: { deletePreflight: stale } });
    mockEndKratosSsoSession.mockResolvedValue('ended');
    const { result } = renderHook(() => useHarness('user-1', '/user/me/settings/account'), {
      wrapper: wrapperWithUrl('/user/me/settings/account'),
    });

    await act(async () => result.current.result.onOpen());

    expect(mockEndKratosSsoSession).toHaveBeenCalledTimes(1);
    expect(assignSpy).toHaveBeenCalledTimes(1);
    expect(assignSpy.mock.calls[0][0] as string).toContain('/api/auth/oidc/login');
  });

  it('fails CLOSED — never falls through to the BFF redirect — when the Kratos SSO session cannot be confirmed ended', async () => {
    mockRunPreflight.mockResolvedValue({ data: { deletePreflight: stale } });
    mockEndKratosSsoSession.mockResolvedValue('failed');
    const { result } = renderHook(() => useHarness('user-1', '/user/me/settings/account'), {
      wrapper: wrapperWithUrl('/user/me/settings/account'),
    });

    await act(async () => result.current.result.onOpen());

    expect(assignSpy).not.toHaveBeenCalled();
    expect(result.current.result.dialog).toEqual({ kind: 'reauth-failed' });
    // The one-shot resume marker is only set once a redirect actually fires
    // — a failed attempt must not poison it, or retrying (re-opening the
    // trigger) would be told "already attempted" and blocked forever.
    expect(sessionStorage.getItem(REAUTH_ATTEMPTED_KEY)).toBeNull();
  });

  it('proceeds to the BFF redirect when there is no live Kratos session to end', async () => {
    mockRunPreflight.mockResolvedValue({ data: { deletePreflight: stale } });
    mockEndKratosSsoSession.mockResolvedValue('no-session');
    const { result } = renderHook(() => useHarness('user-1', '/user/me/settings/account'), {
      wrapper: wrapperWithUrl('/user/me/settings/account'),
    });

    await act(async () => result.current.result.onOpen());

    expect(assignSpy).toHaveBeenCalledTimes(1);
  });

  it('a retry after a failed session-termination attempt tries again rather than being stuck on reauth-failed', async () => {
    mockRunPreflight.mockResolvedValue({ data: { deletePreflight: stale } });
    mockEndKratosSsoSession.mockResolvedValueOnce('failed').mockResolvedValueOnce('ended');
    const { result } = renderHook(() => useHarness('user-1', '/user/me/settings/account'), {
      wrapper: wrapperWithUrl('/user/me/settings/account'),
    });

    await act(async () => result.current.result.onOpen());
    expect(result.current.result.dialog).toEqual({ kind: 'reauth-failed' });
    expect(assignSpy).not.toHaveBeenCalled();

    await act(async () => result.current.result.onOpen());

    expect(mockEndKratosSsoSession).toHaveBeenCalledTimes(2);
    expect(assignSpy).toHaveBeenCalledTimes(1);
  });

  it("resumes on mount from a `?resume=delete-account` URL carrying this tab's marker, then strips the flag", async () => {
    sessionStorage.setItem(REAUTH_ATTEMPTED_KEY, '1');
    mockRunPreflight.mockResolvedValue({ data: { deletePreflight: freshCanDelete } });
    const { result } = renderHook(() => useHarness('user-1', '/user/me/settings/account'), {
      wrapper: wrapperWithUrl('/user/me/settings/account?resume=delete-account'),
    });

    await waitFor(() => expect(mockRunPreflight).toHaveBeenCalledTimes(1));
    await waitFor(() => expect(result.current.resumeParam).toBeNull());
    await waitFor(() => expect(result.current.result.dialog.kind).toBe('confirm'));
    // A fresh session clears the loop-guard marker so a later stale session can retry once more.
    expect(sessionStorage.getItem(REAUTH_ATTEMPTED_KEY)).toBeNull();
  });

  it('ignores a `?resume=delete-account` URL with no matching marker — never runs the pre-flight or redirects', async () => {
    // No REAUTH_ATTEMPTED_KEY set: this simulates a link supplied some other
    // way than this tab's own redirectToReauth (e.g. sent to a signed-in
    // victim), which must not be able to kick off a forced re-login.
    const { result } = renderHook(() => useHarness('user-1', '/user/me/settings/account'), {
      wrapper: wrapperWithUrl('/user/me/settings/account?resume=delete-account'),
    });

    await waitFor(() => expect(result.current.resumeParam).toBeNull());
    expect(mockRunPreflight).not.toHaveBeenCalled();
    expect(assignSpy).not.toHaveBeenCalled();
    expect(result.current.result.dialog).toEqual({ kind: 'closed' });
  });

  it('a resumed pre-flight that is STILL stale stops instead of redirecting again — no infinite loop', async () => {
    sessionStorage.setItem(REAUTH_ATTEMPTED_KEY, '1');
    mockRunPreflight.mockResolvedValue({ data: { deletePreflight: stale } });
    const { result } = renderHook(() => useHarness('user-1', '/user/me/settings/account'), {
      wrapper: wrapperWithUrl('/user/me/settings/account?resume=delete-account'),
    });

    await waitFor(() => expect(mockRunPreflight).toHaveBeenCalledTimes(1));
    await waitFor(() => expect(result.current.result.dialog.kind).toBe('reauth-failed'));
    // Exactly zero redirects: the ONE prior attempt is the marker already set above.
    expect(assignSpy).not.toHaveBeenCalled();
  });

  it('a fresh, non-resumed open still redirects exactly once even with a stale marker left over from a prior session', async () => {
    // Simulates: the marker was set by a stale-session redirect, the user
    // signs in successfully, then re-opens the trigger normally (not via the
    // `?resume=` URL) — the pre-flight succeeding must clear the guard.
    sessionStorage.setItem(REAUTH_ATTEMPTED_KEY, '1');
    mockRunPreflight.mockResolvedValue({ data: { deletePreflight: freshCanDelete } });
    const { result } = renderHook(() => useHarness('user-1', '/user/me/settings/account'), {
      wrapper: wrapperWithUrl('/user/me/settings/account'),
    });

    await act(async () => result.current.result.onOpen());

    expect(result.current.result.dialog.kind).toBe('confirm');
    expect(sessionStorage.getItem(REAUTH_ATTEMPTED_KEY)).toBeNull();
  });

  it('on SESSION_REFRESH_REQUIRED from the mutation, redirects to re-auth instead of showing a generic error', async () => {
    mockRunPreflight.mockResolvedValue({ data: { deletePreflight: freshCanDelete } });
    mockDeleteUserMutation.mockRejectedValue(
      new ApolloError({
        graphQLErrors: [{ message: 'stale', extensions: { code: 'SESSION_REFRESH_REQUIRED' } } as never],
      })
    );
    const { result } = renderHook(() => useHarness('user-1', '/user/me/settings/account'), {
      wrapper: wrapperWithUrl('/user/me/settings/account'),
    });

    await act(async () => result.current.result.onOpen());
    await act(async () => result.current.result.onConfirm());

    expect(assignSpy).toHaveBeenCalledTimes(1);
    expect(mockNavigate).not.toHaveBeenCalled();
  });

  it('on ACCOUNT_DELETION_BLOCKED from the mutation (TOCTOU), re-runs the pre-flight and renders the fresh blocked answer', async () => {
    mockRunPreflight
      .mockResolvedValueOnce({ data: { deletePreflight: freshCanDelete } })
      .mockResolvedValueOnce({ data: { deletePreflight: freshBlocked } });
    mockDeleteUserMutation.mockRejectedValue(
      new ApolloError({
        graphQLErrors: [{ message: 'blocked', extensions: { code: 'ACCOUNT_DELETION_BLOCKED' } } as never],
      })
    );
    const { result } = renderHook(() => useHarness('user-1', '/user/me/settings/account'), {
      wrapper: wrapperWithUrl('/user/me/settings/account'),
    });

    await act(async () => result.current.result.onOpen());
    await act(async () => result.current.result.onConfirm());

    expect(mockRunPreflight).toHaveBeenCalledTimes(2);
    expect(result.current.result.dialog).toMatchObject({ kind: 'blocked' });
  });

  it('on success, deletes and navigates to the logout path', async () => {
    mockRunPreflight.mockResolvedValue({ data: { deletePreflight: freshCanDelete } });
    mockDeleteUserMutation.mockResolvedValue({ data: { deleteUser: { id: 'user-1' } } });
    const { result } = renderHook(() => useHarness('user-1', '/user/me/settings/account'), {
      wrapper: wrapperWithUrl('/user/me/settings/account'),
    });

    await act(async () => result.current.result.onOpen());
    await act(async () => result.current.result.onConfirm());

    expect(mockDeleteUserMutation).toHaveBeenCalledWith({ variables: { input: { ID: 'user-1' } } });
    expect(mockNavigate).toHaveBeenCalledWith('/logout');
  });

  it('ignores a close request that arrives while a deletion is in flight, so a rejected mutation still surfaces its error', async () => {
    // Reproduces the Radix AlertDialogAction race: its own onClick composes
    // the caller's onConfirm with an implicit onOpenChange(false), fired in
    // the SAME click. A close that were allowed to win here would leave
    // nothing rendering the dialog by the time the mutation rejects.
    mockRunPreflight.mockResolvedValue({ data: { deletePreflight: freshCanDelete } });
    let rejectMutation: (error: unknown) => void = () => {};
    mockDeleteUserMutation.mockReturnValue(new Promise((_resolve, reject) => (rejectMutation = reject)));
    const { result } = renderHook(() => useHarness('user-1', '/user/me/settings/account'), {
      wrapper: wrapperWithUrl('/user/me/settings/account'),
    });

    await act(async () => result.current.result.onOpen());
    act(() => {
      // onConfirm's synchronous portion (setDialog deleting:true) runs first,
      // then Radix's implicit close fires in the same tick — model both.
      result.current.result.onConfirm();
      result.current.result.onDialogOpenChange(false);
    });

    expect(result.current.result.dialog).toMatchObject({ kind: 'confirm', deleting: true });

    await act(async () => {
      rejectMutation(new Error('network error'));
      await Promise.resolve();
    });

    expect(result.current.result.dialog).toMatchObject({ kind: 'confirm', deleting: false, error: true });
  });

  it('renders every deletion failure in its own dialog, so the deletion opts out of the global error handler', () => {
    renderHook(() => useHarness('user-1', '/user/me/settings/account'), {
      wrapper: wrapperWithUrl('/user/me/settings/account'),
    });

    expect(mockUseDeleteUserMutation).toHaveBeenCalledWith(
      expect.objectContaining({ context: { skipGlobalErrorHandler: true } })
    );
  });

  it('cancelling closes the dialog without ever calling the mutation', async () => {
    mockRunPreflight.mockResolvedValue({ data: { deletePreflight: freshCanDelete } });
    const { result } = renderHook(() => useHarness('user-1', '/user/me/settings/account'), {
      wrapper: wrapperWithUrl('/user/me/settings/account'),
    });

    await act(async () => result.current.result.onOpen());
    act(() => result.current.result.onCancel());

    expect(result.current.result.dialog).toEqual({ kind: 'closed' });
    expect(mockDeleteUserMutation).not.toHaveBeenCalled();
  });
});
