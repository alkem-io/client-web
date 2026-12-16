import { render, screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import i18next from 'i18next';
import { I18nextProvider, initReactI18next } from 'react-i18next';
import { beforeAll, describe, expect, test, vi } from 'vitest';
import { RequestDirection, RequestState } from '@/core/apollo/generated-v2/graphql-schema';

vi.mock('@/core/routing/useNavigate', () => ({ default: () => vi.fn() }));
vi.mock('@/core/routing/usePageTitle', () => ({ usePageTitle: () => {} }));
vi.mock('@/main/ui/breadcrumbs/BreadcrumbsContext', () => ({ useSetBreadcrumbs: () => {} }));
vi.mock('@/main/crdPages/topLevelPages/common/MembershipCardConnector', () => ({
  MembershipCardConnector: () => null,
}));
vi.mock('./OrgApplyDialogConnector', () => ({ OrgApplyDialogConnector: () => null }));
vi.mock('@/core/apollo/generated-v2/apollo-hooks', async importOriginal => ({
  ...(await importOriginal<typeof import('@/core/apollo/generated-v2/apollo-hooks')>()),
  useSendContactMessageMutation: () => [vi.fn(), { loading: false }],
}));

// The roles the invitation offers, as server-go sends them (lower case); a case may change them before rendering.
const invitation = vi.hoisted(() => ({ roles: ['associate'] }));

// What server-go answers for an invitee (seen live): the invitation is the organization's Outbound request.
vi.mock('./useCrdOrganizationProfilePageData', () => ({
  useCrdOrganizationProfilePageData: () => ({
    org: {
      id: '10000000-0000-4000-8000-000000000001',
      url: 'https://alkemio.test/green',
      about: { displayName: 'Green Future Labs' },
      can: { privileges: [], join: false, apply: false, message: false },
      membership: {
        status: 'INVITED',
        request: {
          id: '10000000-0000-4000-8000-000000000002',
          state: RequestState.Invited,
          direction: RequestDirection.Outbound,
          roles: invitation.roles,
          message: 'Welcome aboard',
        },
      },
    },
    accountResources: undefined,
    isAuthenticated: true,
    loadingMe: false,
    loading: { context: false, account: false },
    refreshOrganization: vi.fn(),
    references: [],
  }),
}));

vi.mock('./useOrganizationAssociateAction', () => ({
  useOrganizationAssociateAction: () => ({ action: 'respond', loading: false, onJoin: vi.fn(), joining: false }),
}));

const respondedTo: (string | undefined)[] = [];
vi.mock('./useOrgInvitationResponse', () => ({
  useOrgInvitationResponse: (_onDone: () => void, invitationId?: string) => {
    respondedTo.push(invitationId);
    return {
      onAccept: vi.fn(),
      onDecline: vi.fn(),
      accepting: false,
      declining: false,
      withheldNotice: undefined,
      clearWithheldNotice: vi.fn(),
    };
  },
}));

import { CrdOrganizationProfilePage } from './CrdOrganizationProfilePage';

const pageI18n = i18next.createInstance();
beforeAll(async () => {
  // jsdom does not implement scrollIntoView; the tab strip calls it on mount.
  Element.prototype.scrollIntoView = vi.fn();
  await pageI18n.use(initReactI18next).init({ lng: 'en', resources: {}, react: { useSuspense: false } });
});

describe('CrdOrganizationProfilePage — an invitee responds from the profile (client-web#10800)', () => {
  test('the respond button is usable and opens the invitation', async () => {
    render(
      <I18nextProvider i18n={pageI18n}>
        <CrdOrganizationProfilePage />
      </I18nextProvider>
    );

    const respond = screen.getByRole('button', { name: /respond/i });
    expect(respond).toBeEnabled();
    expect(respondedTo).toContain('10000000-0000-4000-8000-000000000002');

    await userEvent.click(respond);
    expect(await screen.findByRole('dialog')).toHaveTextContent('Welcome aboard');
  });

  test.each([
    [['associate', 'admin'], 'associateAdmin'],
    [['associate', 'owner'], 'associateOwner'],
    [['associate'], 'associate'],
  ])('the dialog names the offered roles %j as %s', async (roles, labelKey) => {
    invitation.roles = roles;
    render(
      <I18nextProvider i18n={pageI18n}>
        <CrdOrganizationProfilePage />
      </I18nextProvider>
    );

    await userEvent.click(screen.getByRole('button', { name: /respond/i }));
    // The label key is followed directly by the invitation's message, so the whole key is pinned.
    expect(await screen.findByRole('dialog')).toHaveTextContent(
      `orgProfile.invitationDialog.offeredRole.${labelKey}Welcome aboard`
    );
  });
});
