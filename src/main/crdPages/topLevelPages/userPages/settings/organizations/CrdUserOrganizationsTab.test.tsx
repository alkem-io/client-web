import { act, render, screen } from '@testing-library/react';
import { assert, beforeEach, describe, expect, it, vi } from 'vitest';
import { mapUserOrganizations } from './userOrganizationsMapper';

const read = vi.hoisted(() => ({
  value: { data: undefined as unknown, loading: false, error: undefined as Error | undefined, refetch: vi.fn() },
}));
const disassociate = vi.hoisted(() => vi.fn());
const leave = vi.hoisted(() => vi.fn());
const view = vi.hoisted(() => ({ props: undefined as Record<string, unknown> | undefined }));
const dialog = vi.hoisted(() => ({ props: undefined as Record<string, unknown> | undefined }));
const handleError = vi.hoisted(() => vi.fn());
const route = vi.hoisted(() => ({ userId: 'user-1' }));

vi.mock('react-i18next', () => ({ useTranslation: () => ({ t: (key: string) => key, ready: true }) }));
// The native read and Associate-only action.
vi.mock('@/core/apollo/generated-v2/apollo-hooks', () => ({
  useV2UserOrganizationsTabQuery: () => read.value,
  useV2LeaveMutation: () => [leave, { loading: false }],
  useV2DisassociateMutation: () => [disassociate, { loading: false }],
}));
// The legacy client is never used by the tab.
vi.mock('@/core/apollo/generated/apollo-hooks', () => ({
  useRemoveRoleFromUserMutation: () => {
    throw new Error('Unserved mutation');
  },
  useUserOrganizationIdsQuery: () => {
    throw new Error('Unserved query');
  },
}));
vi.mock('@/core/apollo/hooks/useApolloErrorHandler', () => ({ useApolloErrorHandler: () => handleError }));
vi.mock('@/core/ui/notifications/useNotification', () => ({ useNotification: () => vi.fn() }));
const viewer = vi.hoisted(() => ({ id: 'user-1' }));
vi.mock('@/domain/community/userCurrent/useCurrentUserContext', () => ({
  useCurrentUserContext: () => ({ platformPrivilegeWrapper: undefined, userModel: { id: viewer.id } }),
}));
vi.mock('@/crd/components/dialogs/ConfirmationDialog', () => ({
  ConfirmationDialog: (props: Record<string, unknown>) => {
    dialog.props = props;
    return null;
  },
}));
vi.mock('@/crd/components/user/settings/UserOrganizationsTabView', () => ({
  UserOrganizationsTabView: (props: Record<string, unknown>) => {
    view.props = props;
    return <div data-testid="organizations-view" />;
  },
}));
vi.mock('@/main/crdPages/topLevelPages/organizationPages/form/CreateOrganizationDialog', () => ({
  default: () => null,
}));
vi.mock('../../useUserPageRouteContext', () => ({ default: () => ({ userId: route.userId }) }));

import CrdUserOrganizationsTab from './CrdUserOrganizationsTab';

// One native User.organizations entry, as V2UserOrganizationsTab returns it.
const organization = (id: string, roles: string[], extra: Record<string, unknown> = {}) => ({
  __typename: 'OrganizationMembership',
  roles,
  organization: {
    __typename: 'Organization',
    id,
    url: `/organization/${id}`,
    verification: 'NOT_VERIFIED',
    associateCount: 3,
    about: {
      __typename: 'About',
      displayName: `Org ${id}`,
      location: { city: 'Delft', country: 'NL' },
      avatar: [],
    },
    ...extra,
  },
});
const readOf = (organizations: unknown[]) => ({
  data: { node: { __typename: 'User', id: 'user-1', organizations } },
  loading: false,
  error: undefined,
  refetch: vi.fn().mockResolvedValue(undefined),
});

beforeEach(() => {
  leave.mockReset().mockResolvedValue({ data: {} });
  disassociate.mockReset().mockResolvedValue({ data: {} });
  handleError.mockReset();
  viewer.id = 'user-1';
  route.userId = 'user-1';
  view.props = undefined;
});

describe('mapUserOrganizations', () => {
  it('maps role, verification, location and associates from the native read', () => {
    const rows = mapUserOrganizations([
      organization('o1', ['admin', 'associate'], { verification: 'VERIFIED' }),
      organization('o2', ['associate'], { associateCount: null }),
      organization('o3', ['owner']),
    ] as never);
    expect(rows[0]).toMatchObject({
      id: 'o1',
      role: 'Admin',
      canDisassociate: true,
      verified: true,
      location: 'Delft, NL',
      associatesCount: 3,
    });
    expect(rows[1]).toMatchObject({
      id: 'o2',
      role: 'Associate',
      canDisassociate: true,
      verified: false,
      associatesCount: undefined,
    });
    expect(rows[2]).toMatchObject({ id: 'o3', role: 'Admin', canDisassociate: false });
  });
});

describe('CrdUserOrganizationsTab', () => {
  it('a refused read shows as unavailable, never as an empty list', () => {
    read.value = { data: undefined, loading: false, error: new Error('forbidden'), refetch: vi.fn() };
    render(<CrdUserOrganizationsTab />);
    expect(screen.queryByTestId('organizations-view')).not.toBeInTheDocument();
    expect(screen.getByText('tabs.unavailable')).toBeInTheDocument();
  });

  it.each([
    ['the viewer disassociates (SELF_LEAVE)', 'user-1', undefined],
    ['an admin removes the page user’s Associate role (GRANT)', 'admin-1', 'user-1'],
  ])('disassociate: %s', async (_case, viewerId, actor) => {
    viewer.id = viewerId;
    read.value = readOf([organization('o1', ['associate', 'admin', 'owner'])]);
    render(<CrdUserOrganizationsTab />);
    const props = view.props;
    assert(props, 'Expected the organizations view to render');
    const rows = props.rows as unknown[];
    act(() => (props.onDisassociate as (row: unknown) => void)(rows[0]));
    const confirmation = dialog.props;
    assert(confirmation, 'Expected the disassociate confirmation');
    await act(async () => {
      await (confirmation.onConfirm as () => Promise<void>)();
    });
    expect(disassociate).toHaveBeenCalledExactlyOnceWith({ variables: { resource: 'o1', actor } });
    expect(read.value.refetch).toHaveBeenCalled();
    expect(handleError).not.toHaveBeenCalled();
  });

  it('a refused disassociate is reported once', async () => {
    read.value = readOf([organization('o1', ['associate', 'admin', 'owner'])]);
    const refusal = new Error('forbidden');
    disassociate.mockRejectedValueOnce(refusal);
    render(<CrdUserOrganizationsTab />);
    const props = view.props;
    assert(props, 'Expected the organizations view to render');
    const rows = props.rows as unknown[];
    act(() => (props.onDisassociate as (row: unknown) => void)(rows[0]));
    const confirmation = dialog.props;
    assert(confirmation, 'Expected the disassociate confirmation');
    await act(async () => {
      await (confirmation.onConfirm as () => Promise<void>)();
    });
    expect(handleError).toHaveBeenCalledExactlyOnceWith(refusal);
  });
});

it('steps down from the selected organization role while retaining disassociation as its own action', async () => {
  read.value = readOf([organization('o1', ['owner', 'admin', 'associate'])]);
  render(<CrdUserOrganizationsTab />);
  expect(view.props?.canStepDown).toBe(true);
  const onDisassociate = view.props?.onDisassociate as (row: { id: string; displayName: string }, role: string) => void;
  act(() => onDisassociate({ id: 'o1', displayName: 'Org o1' }, 'admin'));
  const confirm = dialog.props?.onConfirm as () => Promise<void>;
  await act(confirm);
  expect(leave).toHaveBeenCalledExactlyOnceWith({ variables: { resource: 'o1', role: 'admin' } });
  expect(disassociate).not.toHaveBeenCalled();
});

it('discards a pending step-down when the page user changes, so a role intent never runs as disassociate', async () => {
  read.value = readOf([organization('o1', ['owner', 'admin', 'associate'])]);
  const { rerender } = render(<CrdUserOrganizationsTab />);
  const onDisassociate = view.props?.onDisassociate as (row: { id: string; displayName: string }, role: string) => void;
  act(() => onDisassociate({ id: 'o1', displayName: 'Org o1' }, 'admin'));
  expect(dialog.props?.open).toBe(true);
  route.userId = 'user-2'; // the named-user route reuses the tab for another page user
  rerender(<CrdUserOrganizationsTab />);
  expect(dialog.props?.open).toBe(false);
  await act(dialog.props?.onConfirm as () => Promise<void>);
  expect(leave).not.toHaveBeenCalled();
  expect(disassociate).not.toHaveBeenCalled();
  route.userId = 'user-1'; // back on the original page user: the old selection is gone, not parked
  rerender(<CrdUserOrganizationsTab />);
  expect(dialog.props?.open).toBe(false);
  await act(dialog.props?.onConfirm as () => Promise<void>);
  expect(leave).not.toHaveBeenCalled();
  expect(disassociate).not.toHaveBeenCalled();
});
