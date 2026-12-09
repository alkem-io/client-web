import { fireEvent, render, screen, waitFor } from '@testing-library/react';
import { describe, expect, it, vi } from 'vitest';

const parkActor = vi.hoisted(() => vi.fn().mockResolvedValue({ data: { parkActor: { id: 'vc-1' } } }));

const deleteMutationHooks = vi.hoisted(() => ({
  space: vi.fn((_options?: unknown) => [vi.fn(), { loading: false }]),
  virtualContributor: vi.fn((_options?: unknown) => [parkActor, { loading: false }]),
  catalogue: vi.fn((_options?: unknown) => [vi.fn(), { loading: false }]),
}));

const readAccount = vi.hoisted(() => vi.fn());

vi.mock('react-i18next', () => ({
  useTranslation: () => ({ t: (key: string) => key }),
}));

vi.mock('@/core/apollo/generated-v2/apollo-hooks', () => ({
  useV2OrganizationAccountTabQuery: readAccount,
  useV2DeleteHostedSpaceMutation: deleteMutationHooks.space,
  useV2DeleteHostedCatalogueMutation: deleteMutationHooks.catalogue,
  useV2ParkActorMutation: deleteMutationHooks.virtualContributor,
}));
vi.mock('@/crd/components/common/ContentUnavailable', () => ({
  ContentUnavailable: () => <div>Account unavailable</div>,
}));

vi.mock('@/core/routing/useNavigate', () => ({ default: () => vi.fn() }));
const notify = vi.hoisted(() => vi.fn());
vi.mock('@/core/ui/notifications/useNotification', () => ({ useNotification: () => notify }));
// The native client has no global error link: the tab reports a failed delete through the Apollo handler.
const handleError = vi.hoisted(() => vi.fn());
vi.mock('@/core/apollo/hooks/useApolloErrorHandler', () => ({ useApolloErrorHandler: () => handleError }));
vi.mock('@/domain/community/organization/hooks/useOrganizationContext', () => ({
  useOrganizationContext: () => ({ organizationId: 'org-1' }),
}));
vi.mock('@/crd/components/contributor/settings/ContributorAccountView', () => ({
  ContributorAccountView: ({ requestDelete }: { requestDelete: () => void }) => (
    <button type="button" onClick={requestDelete}>
      Delete hosted contributor
    </button>
  ),
}));
vi.mock('@/crd/components/dialogs/ConfirmationDialog', () => ({
  ConfirmationDialog: ({ open, onConfirm }: { open: boolean; onConfirm: () => void }) =>
    open ? (
      <button type="button" onClick={onConfirm}>
        Confirm deletion
      </button>
    ) : null,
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
vi.mock('./orgAccountMapper', () => ({
  mapOrgAccountToViewProps: (
    _account: unknown,
    _loading: boolean,
    _t: unknown,
    actions: {
      onDelete: (kind: string, id: string, name: string) => void;
    }
  ) => ({ requestDelete: () => actions.onDelete('virtualContributor', 'vc-1', 'Contributor') }),
}));

import CrdOrgAccountTab from './CrdOrgAccountTab';

describe('CrdOrgAccountTab', () => {
  it('reads the selected organization account once and presents a withheld account', () => {
    readAccount.mockReturnValue({ data: { node: { account: null } }, loading: false });
    render(<CrdOrgAccountTab />);
    expect(readAccount).toHaveBeenLastCalledWith({ variables: { id: 'org-1' }, skip: false });
    expect(screen.getByText('Account unavailable')).toBeInTheDocument();
  });

  it("leaves a failed delete to the global error handler, so the server's reason is the one message", () => {
    readAccount.mockReturnValue({ data: { node: { account: { id: 'acct-1' } } }, loading: false });
    render(<CrdOrgAccountTab />);

    for (const useDeleteMutation of Object.values(deleteMutationHooks)) {
      const options = useDeleteMutation.mock.calls[0]?.[0] as {
        context?: unknown;
        onError?: (error: Error) => void;
      };
      expect(options.context).toBeUndefined();
      const refusal = new Error('refused');
      handleError.mockClear();
      options.onError?.(refusal);
      expect(handleError).toHaveBeenCalledExactlyOnceWith(refusal);
    }
    expect(notify).not.toHaveBeenCalled();
  });
  it('parks the hosted contributor selected in the organization account', async () => {
    readAccount.mockReturnValue({ data: { node: { account: { id: 'acct-1' } } }, loading: false });
    render(<CrdOrgAccountTab />);
    fireEvent.click(screen.getByRole('button', { name: 'Delete hosted contributor' }));
    expect(parkActor).not.toHaveBeenCalled();
    fireEvent.click(screen.getByRole('button', { name: 'Confirm deletion' }));
    await waitFor(() => expect(parkActor).toHaveBeenCalledExactlyOnceWith({ variables: { id: 'vc-1' } }));
    await waitFor(() => expect(screen.queryByRole('button', { name: 'Confirm deletion' })).toBeNull());
  });
});
