import { ApolloError } from '@apollo/client';
import { act, renderHook } from '@testing-library/react';
import { beforeEach, expect, test, vi } from 'vitest';
import { useOrgAssociatesTabData } from './useOrgAssociatesTabData';

const mocks = vi.hoisted(() => ({
  members: vi.fn(),
  setRoles: vi.fn(),
  refetch: vi.fn(),
  requests: vi.fn(),
  refetchRequests: vi.fn(),
  cancel: vi.fn(),
  archive: vi.fn(),
  notify: vi.fn(),
  can: vi.fn(),
}));

vi.mock('react-i18next', () => ({ useTranslation: () => ({ t: (key: string) => key }) }));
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
  useSetSpaceCommunityRolesMutation: () => [mocks.setRoles, { loading: false }],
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

test('removes all roles atomically after confirmation and reports the native last-owner refusal', async () => {
  mocks.setRoles.mockRejectedValueOnce(
    new ApolloError({
      graphQLErrors: [
        { message: 'at least 1 holder(s) of owner required', extensions: { code: 'VALIDATION' } } as never,
      ],
    })
  );
  const { result } = renderHook(() => useOrgAssociatesTabData('org-1'));
  act(() => result.current.onRequestRemoveAll('user-1', 'Ada'));
  expect(mocks.setRoles).not.toHaveBeenCalled();
  await act(async () => result.current.onConfirm());
  expect(mocks.setRoles).toHaveBeenCalledExactlyOnceWith({ variables: { space: 'org-1', actor: 'user-1', roles: [] } });
  expect(mocks.notify).toHaveBeenCalledExactlyOnceWith('org.associates.errors.minOwner', 'error');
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
