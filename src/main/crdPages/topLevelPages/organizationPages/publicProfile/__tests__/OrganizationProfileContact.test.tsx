import { render, screen, waitFor } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import i18next from 'i18next';
import { I18nextProvider, initReactI18next } from 'react-i18next';
import { MemoryRouter } from 'react-router-dom';
import { afterEach, beforeAll, expect, test, vi } from 'vitest';
import { V2ApolloProvider } from '@/core/apollo/v2/V2ApolloProvider';
import { NativeFoundationContext } from '@/core/foundation/NativeFoundationProvider';
import commonEn from '@/crd/i18n/common/common.en.json';
import profilePagesEn from '@/crd/i18n/profilePages/profilePages.en.json';
import { BreadcrumbsProvider } from '@/main/ui/breadcrumbs/BreadcrumbsContext';
import { CrdOrganizationProfilePage } from '../CrdOrganizationProfilePage';

const organizationId = '10000000-0000-4000-8000-000000000001';
const viewerId = '10000000-0000-4000-8000-000000000002';
let isAuthenticated = true;
const toastSuccess = vi.fn();

vi.mock('../useCrdOrganizationProfilePageData', () => ({
  useCrdOrganizationProfilePageData: () => ({
    org: {
      id: organizationId,
      url: '/organization/acme',
      about: { displayName: 'Acme Foundation' },
      can: { privileges: [], join: false, apply: false },
    },
    organization: undefined,
    provided: {
      contributions: [],
      permissions: { canEdit: false, canReadUsers: false },
      keywords: [],
      capabilities: [],
      references: [],
      associates: [],
    },
    accountResources: undefined,
    isAuthenticated,
    loadingMe: false,
    loading: { context: false, provider: false, account: false },
    refreshOrganization: vi.fn(),
    references: [],
  }),
}));

vi.mock('@/core/ui/notifications/useNotification', () => ({ useNotification: () => vi.fn() }));
vi.mock('sonner', () => ({ toast: { success: (...args: unknown[]) => toastSuccess(...args) } }));

const i18n = i18next.createInstance();
beforeAll(async () => {
  Element.prototype.scrollIntoView = vi.fn();
  await i18n.use(initReactI18next).init({
    lng: 'en',
    resources: { en: { 'crd-profilePages': profilePagesEn, 'crd-common': commonEn } },
    ns: ['crd-profilePages', 'crd-common'],
    defaultNS: 'crd-common',
  });
});

afterEach(() => {
  isAuthenticated = true;
  toastSuccess.mockClear();
  vi.unstubAllGlobals();
  vi.restoreAllMocks();
});

const mountProfile = () =>
  render(
    <MemoryRouter initialEntries={['/organization/acme']}>
      <I18nextProvider i18n={i18n}>
        <V2ApolloProvider uri="/api/private/graphql">
          <NativeFoundationContext value={{ data: undefined, loading: false, error: undefined, refetch: vi.fn() }}>
            <BreadcrumbsProvider>
              <CrdOrganizationProfilePage />
            </BreadcrumbsProvider>
          </NativeFoundationContext>
        </V2ApolloProvider>
      </I18nextProvider>
    </MemoryRouter>
  );

test.each(['success', 'refusal'] as const)('a signed-in viewer can submit from the profile (%s)', async outcome => {
  const consoleError = vi.spyOn(console, 'error');
  const fetch = vi.fn(async (_url: RequestInfo | URL, _options?: RequestInit) =>
    Response.json({
      ...(outcome === 'success'
        ? { data: { sendContactMessage: true } }
        : { errors: [{ message: 'Contact unavailable', extensions: { code: 'FORBIDDEN' } }] }),
      extensions: { requestContext: { requester: viewerId, effective: viewerId, anonymous: false } },
    })
  );
  vi.stubGlobal('fetch', fetch);
  mountProfile();
  expect(fetch).not.toHaveBeenCalled();
  await userEvent.click(screen.getByRole('button', { name: 'Message' }));
  expect(screen.getByText('Send an email')).toBeVisible();
  const draft = screen.getByRole('textbox', { name: 'Compose message' });
  await userEvent.type(draft, 'Hello there');
  await userEvent.click(screen.getByRole('button', { name: 'Send' }));

  if (outcome === 'success') {
    await waitFor(() => expect(screen.queryByText('Send an email')).not.toBeInTheDocument());
    expect(toastSuccess).toHaveBeenCalledExactlyOnceWith('Your message has been sent.');
  } else {
    // A native refusal code shows its translation (upstream #10654); the server's bare classification adds nothing.
    expect(await screen.findByText(commonEn.apollo.errors.userMessages.authorization.forbiddenPolicy)).toBeVisible();
    expect(draft).toHaveValue('Hello there');
    expect(toastSuccess).not.toHaveBeenCalled();
  }
  expect(fetch).toHaveBeenCalledTimes(1);
  const request = JSON.parse(String(fetch.mock.calls[0][1]?.body));
  expect(request.operationName).toBe('SendContactMessage');
  expect(request.variables).toEqual({ actor: organizationId, message: 'Hello there' });
  expect(consoleError).not.toHaveBeenCalled();
});

test('a signed-out viewer has no Message control', () => {
  isAuthenticated = false;
  const fetch = vi.fn();
  vi.stubGlobal('fetch', fetch);
  const consoleError = vi.spyOn(console, 'error');
  mountProfile();
  expect(screen.queryByRole('button', { name: 'Message' })).not.toBeInTheDocument();
  expect(fetch).not.toHaveBeenCalled();
  expect(consoleError).not.toHaveBeenCalled();
});
