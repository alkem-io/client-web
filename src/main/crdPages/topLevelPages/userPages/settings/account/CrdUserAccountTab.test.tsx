import { act, render, screen } from '@testing-library/react';
import { beforeEach, describe, expect, it, vi } from 'vitest';
import type { ContributorAccountViewProps } from '@/crd/components/contributor/settings/ContributorAccountView.types';
import { mapUserAccountToViewProps, type UserAccountData } from './userAccountMapper';

vi.mock('react-i18next', () => ({
  useTranslation: () => ({ t: (key: string) => key, ready: true }),
}));

let mockData: unknown;
let mockError: Error | undefined;
const deleteSpace = vi.hoisted(() => vi.fn());
const deleteVc = vi.hoisted(() => vi.fn());
const deleteCatalogue = vi.hoisted(() => vi.fn());
const mutationOptions = vi.hoisted(() => ({}) as Record<string, { onError?: (error: Error) => void }>);
vi.mock('@/core/apollo/generated-v2/apollo-hooks', () => ({
  useV2UserAccountTabQuery: () => ({ data: mockData, loading: false, error: mockError }),
  useV2ParkActorMutation: (options: { onError?: (error: Error) => void }) => {
    mutationOptions.vc = options;
    return [deleteVc, { loading: false }];
  },
  useV2DeleteHostedCatalogueMutation: () => [deleteCatalogue, { loading: false }],
  useV2DeleteHostedSpaceMutation: () => [deleteSpace, { loading: false }],
  useSpaceDeletePreflightQuery: () => ({
    data: { deletePreflight: { allowed: true, blockers: [] } },
    refetch: () => Promise.resolve(),
  }),
}));
// The legacy account reads are never used.
vi.mock('@/core/apollo/generated/apollo-hooks', () => ({
  useUserAccountQuery: () => {
    throw new Error('Unserved query');
  },
  useAccountInformationQuery: () => {
    throw new Error('Unserved query');
  },
}));
const handleError = vi.hoisted(() => vi.fn());
vi.mock('@/core/apollo/hooks/useApolloErrorHandler', () => ({ useApolloErrorHandler: () => handleError }));

vi.mock('@/core/routing/useNavigate', () => ({ default: () => vi.fn() }));
const notify = vi.hoisted(() => vi.fn());
vi.mock('@/core/ui/notifications/useNotification', () => ({ useNotification: () => notify }));
const viewProps = vi.hoisted(() => vi.fn<(props: ContributorAccountViewProps) => void>());
vi.mock('@/crd/components/contributor/settings/ContributorAccountView', () => ({
  ContributorAccountView: (props: ContributorAccountViewProps) => {
    viewProps(props);
    return null;
  },
}));
type DialogProps = { open: boolean; title: string; onConfirm: (event?: { preventDefault: () => void }) => void };
const dialogs = vi.hoisted(() => vi.fn<(props: DialogProps) => void>());
vi.mock('@/crd/components/dialogs/ConfirmationDialog', () => ({
  ConfirmationDialog: (props: DialogProps) => {
    dialogs(props);
    return null;
  },
}));
vi.mock('@/main/crdPages/innovationHub/CrdCreateInnovationHubDialog', () => ({
  CrdCreateInnovationHubDialog: () => null,
}));
vi.mock('@/main/crdPages/innovationPack/CrdCreateInnovationPackDialog', () => ({
  CrdCreateInnovationPackDialog: () => null,
}));
vi.mock('@/main/crdPages/topLevelPages/createSpace/CrdCreateSpaceDialog', () => ({ CrdCreateSpaceDialog: () => null }));
vi.mock('@/main/crdPages/topLevelPages/vcPages/creationWizard/CrdVCCreationWizardDialog', () => ({
  CrdVCCreationWizardDialog: () => null,
}));
vi.mock('../../useCanEditUserSettings', () => ({ default: () => ({ isOwner: false }) }));
vi.mock('../../useUserPageRouteContext', () => ({
  default: () => ({ userId: 'user-1', userModel: undefined, profileUrl: '/user/jdoe' }),
}));
vi.mock('./AccountDangerZone', () => ({ default: () => null }));

import CrdUserAccountTab from './CrdUserAccountTab';

const facet = (name: string, file: string) => [
  { __typename: 'AboutFacet' as const, namespace: 'profile', name, value: { file_id: file, alt: null } },
];

// The native account as V2UserAccountTab returns it: canCreate per creation kind, entitlements under READ_LICENSE.
const account = (overrides: Partial<UserAccountData> = {}): UserAccountData => ({
  __typename: 'AccountSummary',
  id: 'account-1',
  canCreate: [
    { __typename: 'CanCreate', kind: 'space', allowed: false, reason: 'ENTITLEMENT' },
    { __typename: 'CanCreate', kind: 'vc', allowed: true, reason: null },
    { __typename: 'CanCreate', kind: 'pack', allowed: false, reason: 'PRIVILEGE' },
    { __typename: 'CanCreate', kind: 'homepage', allowed: true, reason: null },
  ],
  entitlements: [
    { __typename: 'Entitlement', name: 'account-space-free', limit: 3, usage: 3 },
    { __typename: 'Entitlement', name: 'account-space-plus', limit: 1, usage: 0 },
    { __typename: 'Entitlement', name: 'account-innovation-hub', limit: 2, usage: 1 },
    { __typename: 'Entitlement', name: 'account-virtual-contributor', limit: null, usage: 0 },
  ],
  hosted: {
    __typename: 'HostedResources',
    spaces: [
      {
        __typename: 'Space',
        id: 'space-1',
        can: { __typename: 'SpaceCan', delete: true },
        url: '/space-one',
        about: { __typename: 'About', displayName: 'Space one', tagline: 'First', card: facet('card', 'file-card') },
      },
    ],
    agents: [
      {
        __typename: 'Agent',
        id: 'vc-1',
        can: { __typename: 'ActorCan', delete: true },
        url: '/vc/helper',
        about: { __typename: 'About', displayName: 'Helper', tagline: '', description: 'Answers', avatar: [] },
      },
    ],
    packs: [],
    homepages: [
      {
        __typename: 'InnovationHub',
        id: 'hub-1',
        can: { __typename: 'CatalogCan', delete: false },
        url: '/hub/my-hub',
        about: { __typename: 'About', displayName: 'My hub', description: 'Hub', banner: [] },
      },
    ],
  },
  ...overrides,
});

const callbacks = {
  onCreateSpace: vi.fn(),
  onCreateVc: vi.fn(),
  onCreateInnovationPack: vi.fn(),
  onCreateInnovationHub: vi.fn(),
  onManage: vi.fn(),
  onDelete: vi.fn(),
};
const t = ((key: string) => key) as never;

beforeEach(() => {
  mockData = { node: { __typename: 'User', id: 'user-1', account: account() } };
  mockError = undefined;
  notify.mockReset();
  viewProps.mockReset();
  dialogs.mockReset();
  deleteSpace.mockReset().mockResolvedValue({ data: {} });
  deleteVc.mockReset().mockResolvedValue({ data: {} });
  deleteCatalogue.mockReset().mockResolvedValue({ data: {} });
  handleError.mockReset();
});

describe('mapUserAccountToViewProps — the native account', () => {
  it('reads the privilege and the entitlement from each creation kind', () => {
    const groups = mapUserAccountToViewProps(account(), false, t, callbacks).groups;
    const byId = Object.fromEntries(groups.map(group => [group.groupId, group]));
    // space: privileged, but no entitlement left → the Create tile opens the contact offer.
    expect(byId.spaces).toMatchObject({ canCreate: true, isEntitled: false });
    // pack: the privilege is missing → no Create tile.
    expect(byId.innovationPacks).toMatchObject({ canCreate: false, isEntitled: false });
    expect(byId.innovationHubs).toMatchObject({ canCreate: true, isEntitled: true });
    // VC creation is paused (#10398): the privilege shows as the paused notice.
    expect(byId.virtualContributors).toMatchObject({ canCreate: false, createPaused: true });
  });

  it('reads capacities from the entitlements; an absent grant is 0 of 0, an unbounded one has no capacity', () => {
    const byId = Object.fromEntries(
      mapUserAccountToViewProps(account(), false, t, callbacks).groups.map(group => [group.groupId, group])
    );
    expect(byId.spaces.capacity).toEqual({
      usage: 3,
      limit: 4,
      isAvailable: true,
      perPlan: { free: { usage: 3, limit: 3 }, plus: { usage: 0, limit: 1 }, premium: { usage: 0, limit: 0 } },
    });
    expect(byId.innovationHubs.capacity).toEqual({ usage: 1, limit: 2, isAvailable: true });
    expect(byId.innovationPacks.capacity).toEqual({ usage: 0, limit: 0, isAvailable: false });
    expect(byId.virtualContributors.capacity).toBeUndefined();
  });

  it('shows no capacity, never zero, when the licence is not readable (entitlements null)', () => {
    const groups = mapUserAccountToViewProps(account({ entitlements: null }), false, t, callbacks).groups;
    expect(groups.map(group => group.capacity)).toEqual([undefined, undefined, undefined, undefined]);
  });

  it('lists the hosted resources; a hub card opens its settings using its returned URL', () => {
    const groups = mapUserAccountToViewProps(account(), false, t, callbacks).groups;
    expect(groups[0].items[0]).toMatchObject({
      id: 'space-1',
      displayName: 'Space one',
      description: 'First',
      avatarUrl: '/api/files/file-card',
      href: '/space-one',
    });
    expect(groups[3].items[0]).toMatchObject({ id: 'hub-1', href: '/hub/my-hub/settings' });
    // Delete only under the resource's own DELETE verdict
    expect(groups[0].items[0].actions.map(action => action.kind)).toEqual(['delete']);
    expect(groups[3].items[0].actions.map(action => action.kind)).toEqual(['manage']);
  });
});

describe('CrdUserAccountTab', () => {
  const lastDialog = (title: string) => dialogs.mock.calls.filter(([props]) => props.title === title).at(-1)?.[0];
  const deleteFrom = (group: number) => {
    const props = viewProps.mock.calls[viewProps.mock.calls.length - 1][0];
    act(() => props.groups[group].items[0].actions.find(action => action.kind === 'delete')?.onClick());
  };

  it('confirms, then deletes a space through the native deleteSpace; its refusal shows once', async () => {
    render(<CrdUserAccountTab />);
    deleteFrom(0);
    const dialog = lastDialog('user.account.deleteDialog.title');
    expect(dialog?.open).toBe(true);
    const refusal = new Error('conflict');
    deleteSpace.mockRejectedValueOnce(refusal);
    await act(async () => dialog?.onConfirm({ preventDefault: vi.fn() }));
    expect(deleteSpace).toHaveBeenCalledWith({ variables: { id: 'space-1' }, update: expect.any(Function) });
    expect(deleteVc).not.toHaveBeenCalled();
    expect(handleError).toHaveBeenCalledExactlyOnceWith(refusal);
    expect(notify).not.toHaveBeenCalled();
  });

  it('dispatches a hosted homepage to the catalogue delete instead of the space delete', async () => {
    const data = account();
    data.hosted.homepages[0].can = { __typename: 'CatalogCan', delete: true };
    mockData = { node: { __typename: 'User', id: 'user-1', account: data } };
    render(<CrdUserAccountTab />);
    deleteFrom(3);
    await act(async () => lastDialog('user.account.deleteDialog.title')?.onConfirm());
    expect(deleteCatalogue).toHaveBeenCalledExactlyOnceWith({ variables: { id: 'hub-1' } });
    expect(deleteSpace).not.toHaveBeenCalled();
  });

  it('keeps the virtual contributor delete call, which has no native write yet', async () => {
    render(<CrdUserAccountTab />);
    deleteFrom(1);
    await act(async () => lastDialog('user.account.deleteDialog.title')?.onConfirm());
    expect(deleteVc).toHaveBeenCalledWith({ variables: { id: 'vc-1' } });
    expect(deleteSpace).not.toHaveBeenCalled();
  });

  it('shows a refused account read as unavailable, never an empty account', () => {
    mockError = new Error('refused');
    render(<CrdUserAccountTab />);
    expect(viewProps).not.toHaveBeenCalled();
    expect(screen.getByText('tabs.unavailable')).toBeInTheDocument();
  });
});
