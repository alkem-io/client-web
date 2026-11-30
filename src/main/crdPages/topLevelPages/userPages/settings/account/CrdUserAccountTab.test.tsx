import { render } from '@testing-library/react';
import { describe, expect, it, vi } from 'vitest';

const deleteMutationHooks = vi.hoisted(() => ({
  space: vi.fn((_options?: unknown) => [vi.fn(), { loading: false }]),
  virtualContributor: vi.fn((_options?: unknown) => [vi.fn(), { loading: false }]),
  innovationPack: vi.fn((_options?: unknown) => [vi.fn(), { loading: false }]),
  innovationHub: vi.fn((_options?: unknown) => [vi.fn(), { loading: false }]),
}));

vi.mock('react-i18next', () => ({
  useTranslation: () => ({ t: (key: string) => key }),
}));

vi.mock('@/core/apollo/generated/apollo-hooks', () => ({
  useAccountInformationQuery: () => ({ data: undefined, loading: false }),
  useUserAccountQuery: () => ({ data: undefined, loading: false }),
  useDeleteSpaceMutation: deleteMutationHooks.space,
  useDeleteVirtualContributorOnAccountMutation: deleteMutationHooks.virtualContributor,
  useDeleteInnovationPackMutation: deleteMutationHooks.innovationPack,
  useDeleteInnovationHubMutation: deleteMutationHooks.innovationHub,
}));

vi.mock('@/core/routing/useNavigate', () => ({ default: () => vi.fn() }));
const notify = vi.hoisted(() => vi.fn());
vi.mock('@/core/ui/notifications/useNotification', () => ({ useNotification: () => notify }));
// The native client has no global error link: the tab reports a failed delete through the Apollo handler.
const handleError = vi.hoisted(() => vi.fn());
vi.mock('@/core/apollo/hooks/useApolloErrorHandler', () => ({ useApolloErrorHandler: () => handleError }));
vi.mock('@/crd/components/contributor/settings/ContributorAccountView', () => ({ ContributorAccountView: () => null }));
vi.mock('@/crd/components/dialogs/ConfirmationDialog', () => ({ ConfirmationDialog: () => null }));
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
vi.mock('./userAccountMapper', () => ({ mapUserAccountToViewProps: () => ({}) }));

import CrdUserAccountTab from './CrdUserAccountTab';

describe('CrdUserAccountTab', () => {
  it("leaves a failed delete to the global error handler, so the server's reason is the one message", () => {
    render(<CrdUserAccountTab />);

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
});
