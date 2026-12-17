import { ApolloError } from '@apollo/client';
import { act, renderHook } from '@testing-library/react';
import { beforeEach, expect, test, vi } from 'vitest';
import { useOrgAssociatesTabData } from './useOrgAssociatesTabData';

const mocks = vi.hoisted(() => ({
  members: vi.fn(),
  setRoles: vi.fn(),
  setRolesOptions: vi.fn(),
  refetch: vi.fn(),
  requests: vi.fn(),
  refetchRequests: vi.fn(),
  cancel: vi.fn(),
  archive: vi.fn(),
  notify: vi.fn(),
  can: vi.fn(),
}));

vi.mock('react-i18next', () => ({
  useTranslation: () => ({
    t: (key: string, options?: Record<string, unknown>) => (options ? `${key} ${JSON.stringify(options)}` : key),
  }),
}));
vi.mock('@/core/apollo/hooks/useApolloErrorHandler', () => ({
  useServerErrorMessage: () => (error: Error) => error.message,
}));
vi.mock('@/core/ui/notifications/useNotification', () => ({ useNotification: () => mocks.notify }));
vi.mock('@/main/crdPages/permissions/usePermissionReasonText', () => ({ default: () => () => 'no permission' }));
vi.mock('@/domain/community/organization/hooks/useOrganizationContext', () => ({
  useOrganizationContext: () => ({ native: { can: mocks.can() } }),
}));
vi.mock('@/core/apollo/generated-v2/apollo-hooks', () => ({
  useV2OrganizationMembersQuery: mocks.members,
  useSetSpaceCommunityRolesMutation: (options: unknown) => {
    mocks.setRolesOptions(options);
    return [mocks.setRoles, { loading: false }];
  },
}));
vi.mock('@/domain/access/ApplicationsAndInvitations/useRoleSetApplicationsAndInvitations', () => ({
  REQUEST_CANCEL_EVENT: 'CANCEL',
  default: mocks.requests,
}));

beforeEach(() => {
  vi.resetAllMocks();
  mocks.can.mockReturnValue({ privileges: ['GRANT'], invite: true });
  mocks.members.mockReturnValue({
    loading: false,
    refetch: mocks.refetch,
    data: {
      members: {
        edges: [
          {
            node: {
              actor: { id: 'user-1', actorType: 'user', about: { displayName: 'Ada' } },
              roles: ['owner', 'admin', 'associate'],
            },
          },
        ],
        pageInfo: { hasNextPage: false },
      },
    },
  });
  mocks.refetch.mockResolvedValue(undefined);
  mocks.refetchRequests.mockResolvedValue(undefined);
  mocks.requests.mockReturnValue({
    applications: [],
    invitations: [],
    platformInvitations: [],
    deleteInvitation: mocks.cancel,
    invitationStateChange: mocks.archive,
    refetch: mocks.refetchRequests,
  });
});

test('saves the full edited role set in one native mutation', async () => {
  const { result } = renderHook(() => useOrgAssociatesTabData('org-1'));
  expect(result.current.associates[0]).toMatchObject({ isOwner: true, isAdmin: true, isAssociate: true });
  await act(async () => result.current.onSaveRoles('user-1', { isAssociate: true, isAdmin: false, isOwner: false }));
  expect(mocks.setRoles).toHaveBeenCalledExactlyOnceWith({
    variables: { space: 'org-1', actor: 'user-1', roles: ['associate'] },
  });
  expect(mocks.refetch).toHaveBeenCalledOnce();
});

const roleLimitRefusal = (code: string, role: string, limit: number, message: string) =>
  new ApolloError({ graphQLErrors: [{ message, extensions: { code, role, limit } } as never] });

test('removes all roles atomically after confirmation and reports the last-owner refusal', async () => {
  mocks.setRoles.mockRejectedValueOnce(
    roleLimitRefusal('ORGANIZATION_OWNER_REQUIRED', 'owner', 1, 'the minimum for organization role "owner" is 1')
  );
  const { result } = renderHook(() => useOrgAssociatesTabData('org-1'));
  act(() => result.current.onRequestRemoveAll('user-1', 'Ada'));
  expect(mocks.setRoles).not.toHaveBeenCalled();
  await act(async () => result.current.onConfirm());
  expect(mocks.setRoles).toHaveBeenCalledExactlyOnceWith({ variables: { space: 'org-1', actor: 'user-1', roles: [] } });
  expect(mocks.notify).toHaveBeenCalledExactlyOnceWith('org.associates.errors.minOwner', 'error');
});

test.each([
  ['ORGANIZATION_ADMIN_LIMIT_REACHED', 'admin', 6, 'the maximum for organization role "admin" is 6', 'limitAdmin'],
  ['ORGANIZATION_OWNER_LIMIT_REACHED', 'owner', 3, 'the maximum for organization role "owner" is 3', 'limitOwner'],
  ['ORGANIZATION_OWNER_REQUIRED', 'owner', 1, 'the minimum for organization role "owner" is 1', 'minOwner'],
] as const)(
  'a save refused with %s gives the editor its own copy and no toast',
  async (code, role, limit, message, kind) => {
    mocks.setRoles.mockRejectedValueOnce(roleLimitRefusal(code, role, limit, message));
    const { result } = renderHook(() => useOrgAssociatesTabData('org-1'));
    await act(async () => {
      await expect(
        result.current.onSaveRoles('user-1', { isAssociate: true, isAdmin: true, isOwner: true })
      ).rejects.toThrow();
    });
    expect(result.current.roleLimitError).toBe(kind);
    expect(mocks.notify).not.toHaveBeenCalled();
  }
);

test('a save refused for another reason shows one toast and no role-limit copy', async () => {
  mocks.setRoles.mockRejectedValueOnce(
    new ApolloError({ graphQLErrors: [{ message: 'conflict', extensions: { code: 'CONFLICT' } } as never] })
  );
  const { result } = renderHook(() => useOrgAssociatesTabData('org-1'));
  await act(async () => {
    await expect(
      result.current.onSaveRoles('user-1', { isAssociate: true, isAdmin: true, isOwner: true })
    ).rejects.toThrow();
  });
  expect(result.current.roleLimitError).toBeUndefined();
  expect(mocks.notify).toHaveBeenCalledOnce();
});

test('the role write keeps the global error handler silent, so a refusal shows one message', () => {
  renderHook(() => useOrgAssociatesTabData('org-1'));
  expect(mocks.setRolesOptions).toHaveBeenCalledWith({ context: { skipGlobalErrorHandler: true } });
});

test('uses the organization invite verdict and the server request events', async () => {
  mocks.can.mockReturnValue({ privileges: ['PLATFORM_SUPPORT_ORG_MEMBERSHIP'], invite: false });
  mocks.requests.mockReturnValue({
    ...mocks.requests(),
    invitations: [
      { id: 'refused', state: 'invited', actor: {}, extraRoles: [], nextEvents: [] },
      { id: 'closed', state: 'rejected', actor: {}, extraRoles: [], nextEvents: ['ARCHIVE'] },
    ],
  });
  const { result } = renderHook(() => useOrgAssociatesTabData('org-1'));
  expect(result.current.canManage).toBe(true);
  expect(result.current.canInvite).toBe(false);
  act(() => result.current.onPendingRevoke('refused'));
  expect(result.current.pendingConfirmation).toBeNull();
  act(() => result.current.onPendingRevoke('closed'));
  await act(async () => result.current.onConfirm());
  expect(mocks.archive).toHaveBeenCalledExactlyOnceWith('closed', 'ARCHIVE');
  expect(mocks.cancel).not.toHaveBeenCalled();
});

test('removing an associate names them in the success message (client-web#10803)', async () => {
  mocks.setRoles.mockResolvedValue({});
  const { result } = renderHook(() => useOrgAssociatesTabData('org-1'));
  act(() => result.current.onRequestRemoveAll('user-1', 'Ada'));
  await act(async () => result.current.onConfirm());
  expect(mocks.notify).toHaveBeenCalledExactlyOnceWith('org.associates.editor.removeSuccess {"name":"Ada"}', 'success');
});
