import { ApolloError } from '@apollo/client';
import { render, screen, waitFor, within } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { GraphQLError } from 'graphql';
import { createInstance } from 'i18next';
import { I18nextProvider } from 'react-i18next';
import { beforeAll, beforeEach, describe, expect, it, vi } from 'vitest';
import commonEn from '@/crd/i18n/common/common.en.json';
import contributorSettingsEn from '@/crd/i18n/contributorSettings/contributorSettings.en.json';
import { AlkemioGraphqlErrorCode } from '@/main/constants/errors';

const mockOrganizationContext = vi.fn();
const mockRolesQuery = vi.fn();
const mockRefetch = vi.fn();
const mockLeave = vi.fn();
const mockNotify = vi.fn();

vi.mock('@/domain/community/organization/hooks/useOrganizationContext', () => ({
  useOrganizationContext: () => mockOrganizationContext(),
}));

vi.mock('@/core/apollo/generated-v2/apollo-hooks', () => ({
  useV2OrganizationMembershipsTabQuery: (options: unknown) => mockRolesQuery(options),
  useV2LeaveMutation: () => [mockLeave],
}));

vi.mock('@/core/ui/notifications/useNotification', () => ({
  useNotification: () => mockNotify,
}));

import CrdOrgMembershipTab from '../CrdOrgMembershipTab';

const en = contributorSettingsEn.org.membership;

const i18n = createInstance();

beforeAll(async () => {
  await i18n.init({
    lng: 'en',
    defaultNS: 'crd-common',
    resources: { en: { 'crd-common': commonEn, 'crd-contributorSettings': contributorSettingsEn } },
    interpolation: { escapeValue: false },
  });
});

const ROLES_DATA = {
  node: {
    __typename: 'Organization',
    spacesLed: [],
    spacesMemberOf: [
      { id: 'space-a', status: 'ACTIVE', depth: 0, about: { displayName: 'Garden Space' } },
      { id: 'sub-a-1', status: 'ACTIVE', depth: 1, parent: { id: 'space-a' }, about: { displayName: 'Garden Patch' } },
    ],
  },
};

const renderTab = () =>
  render(
    <I18nextProvider i18n={i18n}>
      <CrdOrgMembershipTab />
    </I18nextProvider>
  );

beforeEach(() => {
  mockOrganizationContext.mockReset().mockReturnValue({ organizationId: 'org-1', loading: false });
  mockRefetch.mockReset().mockResolvedValue({});
  mockRolesQuery.mockReset().mockReturnValue({ data: ROLES_DATA, loading: false, refetch: mockRefetch });
  mockLeave.mockReset().mockResolvedValue({ data: {} });
  mockNotify.mockReset();
});

const openLeaveDialogFor = async (user: ReturnType<typeof userEvent.setup>, cardIndex: number) => {
  const leaveButtons = screen.getAllByRole('button', { name: /^Leave / });
  await user.click(leaveButtons[cardIndex]);
  return screen.findByRole('alertdialog');
};

describe('CrdOrgMembershipTab', () => {
  it('shows the skeleton, never the empty caption, while the organization is still resolving', () => {
    mockOrganizationContext.mockReturnValue({ organizationId: '', loading: true });
    mockRolesQuery.mockReturnValue({ data: undefined, loading: false, refetch: mockRefetch });

    const { container } = renderTab();

    expect(container.querySelector('[data-slot="skeleton"]')).not.toBeNull();
    expect(mockRolesQuery).toHaveBeenCalledWith(expect.objectContaining({ skip: true }));
    expect(screen.queryByText(en.empty)).not.toBeInTheDocument();
    expect(screen.queryByText(en.title)).not.toBeInTheDocument();
  });

  it('shows the skeleton, never the empty caption, while the organization is unresolved even if the context reports not loading', () => {
    mockOrganizationContext.mockReturnValue({ organizationId: '', loading: false });
    mockRolesQuery.mockReturnValue({ data: undefined, loading: false, refetch: mockRefetch });

    const { container } = renderTab();

    expect(container.querySelector('[data-slot="skeleton"]')).not.toBeNull();
    expect(mockRolesQuery).toHaveBeenCalledWith(expect.objectContaining({ skip: true }));
    expect(screen.queryByText(en.empty)).not.toBeInTheDocument();
    expect(screen.queryByText(en.title)).not.toBeInTheDocument();
  });

  it('shows the empty caption once resolved with no memberships', () => {
    mockRolesQuery.mockReturnValue({
      data: { node: { __typename: 'Organization', spacesLed: [], spacesMemberOf: [] } },
      loading: false,
      refetch: mockRefetch,
    });

    renderTab();

    expect(screen.getByText(en.empty)).toBeInTheDocument();
  });

  it('renders a card for the space and one for its subspace', () => {
    renderTab();

    expect(screen.getByText(en.title)).toBeInTheDocument();
    expect(screen.getByText('Garden Space')).toBeInTheDocument();
    expect(screen.getByText('Garden Patch')).toBeInTheDocument();
    expect(screen.getByText('Showing 2 of 2 memberships')).toBeInTheDocument();
  });

  it('confirms before leaving, then sends a native leave on the exact subspace and reports success', async () => {
    const user = userEvent.setup({ pointerEventsCheck: 0 });
    renderTab();

    const dialog = await openLeaveDialogFor(user, 1);
    expect(dialog).toHaveTextContent('Garden Patch');
    expect(mockLeave).not.toHaveBeenCalled();

    await user.click(screen.getByRole('button', { name: en.leave.dialogConfirm }));

    await waitFor(() => expect(mockNotify).toHaveBeenCalledWith(en.leave.success, 'success'));
    expect(mockLeave).toHaveBeenCalledWith({
      variables: { resource: 'sub-a-1', actor: 'org-1' },
    });
    expect(mockRefetch).toHaveBeenCalled();
  });

  it('keeps the dialog open and busy, its buttons disabled, while the removal is in flight', async () => {
    let settleRemoval: (value: unknown) => void = () => {};
    mockLeave.mockReturnValue(
      new Promise(resolve => {
        settleRemoval = resolve;
      })
    );
    const user = userEvent.setup({ pointerEventsCheck: 0 });
    renderTab();

    await openLeaveDialogFor(user, 1);
    await user.click(screen.getByRole('button', { name: en.leave.dialogConfirm }));

    await waitFor(() => expect(mockLeave).toHaveBeenCalledTimes(1));
    const dialog = screen.getByRole('alertdialog');
    const confirm = within(dialog).getByRole('button', { name: en.leave.dialogConfirm });
    expect(confirm).toBeDisabled();
    expect(confirm).toHaveAttribute('aria-busy', 'true');
    expect(within(dialog).getByRole('button', { name: 'dialogs.cancel' })).toBeDisabled();

    await user.keyboard('{Escape}');
    expect(screen.getByRole('alertdialog')).toBeInTheDocument();
    expect(mockNotify).not.toHaveBeenCalled();

    settleRemoval({ data: {} });

    await waitFor(() => expect(screen.queryByRole('alertdialog')).not.toBeInTheDocument());
    expect(mockNotify).toHaveBeenCalledWith(en.leave.success, 'success');
    expect(mockLeave).toHaveBeenCalledTimes(1);
  });

  it("reports the server's reason, never success, when the leave is rejected", async () => {
    mockLeave.mockRejectedValue(
      new ApolloError({
        graphQLErrors: [
          new GraphQLError('The organisation is the last lead of this Space', {
            extensions: { code: 'BAD_USER_INPUT', userMessage: 'userMessages.validation.badUserInput' },
          }),
        ],
      })
    );
    const user = userEvent.setup({ pointerEventsCheck: 0 });
    renderTab();

    await openLeaveDialogFor(user, 1);
    await user.click(screen.getByRole('button', { name: en.leave.dialogConfirm }));

    await waitFor(() =>
      expect(mockNotify).toHaveBeenCalledWith('The organisation is the last lead of this Space', 'error')
    );
    expect(mockNotify).toHaveBeenCalledTimes(1);
    expect(screen.queryByRole('alertdialog')).not.toBeInTheDocument();
    expect(mockRefetch).toHaveBeenCalled();
  });

  it.each([
    ['one not-available error', [AlkemioGraphqlErrorCode.FORBIDDEN_POLICY]],
    ['several not-available errors', [AlkemioGraphqlErrorCode.FORBIDDEN_POLICY, AlkemioGraphqlErrorCode.FORBIDDEN]],
  ])('shows its own not-available text exactly once for %s', async (_, codes) => {
    mockLeave.mockRejectedValue(
      new ApolloError({
        graphQLErrors: codes.map(code => new GraphQLError('not available', { extensions: { code } })),
      })
    );
    const user = userEvent.setup({ pointerEventsCheck: 0 });
    renderTab();

    await openLeaveDialogFor(user, 1);
    await user.click(screen.getByRole('button', { name: en.leave.dialogConfirm }));

    await waitFor(() => expect(mockNotify).toHaveBeenCalledWith(en.leave.forbidden, 'error'));
    expect(mockNotify).toHaveBeenCalledTimes(1);
  });

  it('shows its own text exactly once, never the generic validation wording, when the membership is already gone', async () => {
    // The native server's answer to a leave for a Space the organization holds no role in any more:
    // a bare VALIDATION on the `leave` field, with no reason beyond "invalid".
    mockLeave.mockRejectedValue(
      new ApolloError({
        graphQLErrors: [
          {
            message: 'invalid',
            path: ['leave'],
            locations: [{ line: 2, column: 3 }],
            extensions: { code: 'VALIDATION', errorId: 'c0ffee00' },
          },
        ],
      })
    );
    const user = userEvent.setup({ pointerEventsCheck: 0 });
    renderTab();

    await openLeaveDialogFor(user, 1);
    await user.click(screen.getByRole('button', { name: en.leave.dialogConfirm }));

    await waitFor(() => expect(mockNotify).toHaveBeenCalledWith(en.leave.forbidden, 'error'));
    expect(mockNotify).toHaveBeenCalledTimes(1);
    expect(screen.queryByRole('alertdialog')).not.toBeInTheDocument();
    expect(mockRefetch).toHaveBeenCalled();
  });

  it('warns that leaving also leaves every subspace and gives up Lead', async () => {
    const user = userEvent.setup({ pointerEventsCheck: 0 });
    renderTab();

    const dialog = await openLeaveDialogFor(user, 1);

    expect(dialog).toHaveTextContent('all of its subspaces');
    expect(dialog).toHaveTextContent('Lead included');
  });

  it('cancelling the dialog sends nothing', async () => {
    const user = userEvent.setup({ pointerEventsCheck: 0 });
    renderTab();

    await openLeaveDialogFor(user, 1);
    await user.keyboard('{Escape}');

    await waitFor(() => expect(screen.queryByRole('alertdialog')).not.toBeInTheDocument());
    expect(mockLeave).not.toHaveBeenCalled();
    expect(mockNotify).not.toHaveBeenCalled();
  });
});
