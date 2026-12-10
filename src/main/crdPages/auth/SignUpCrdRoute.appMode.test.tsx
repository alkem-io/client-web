import { render, screen } from '@testing-library/react';
import type { ReactNode } from 'react';
import { MemoryRouter, Route, Routes } from 'react-router-dom';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import useKratosFlow from '@/core/auth/authentication/hooks/useKratosFlow';
import { RegistrationCrdRoute, SignUpCrdRoute } from './SignUpCrdRoute';

// Inside the native app, a sign-up entry that Kratos did not start must leave
// the WebView for the OIDC sign-in entry, which the shell opens in the sign-in
// sheet. These cases drive the real routes with the real query-string reading
// and return-URL resolution; only the Kratos / CRD rendering stack is stubbed.

const h = vi.hoisted(() => ({
  storedReturnUrl: undefined as string | undefined,
  setReturnUrl: vi.fn<(url: string | null) => void>(),
  viewer: undefined as undefined | { session: { authenticated: boolean }; actor: { actorType: string } | null },
  loading: false,
}));

vi.mock('@/domain/platform/routes/usePlatformOrigin', () => ({ default: () => 'https://sandbox-alkem.io' }));
vi.mock('@/core/auth/authentication/hooks/useKratosFlow', () => ({
  default: vi.fn(() => ({ flow: undefined, loading: true })),
  FlowTypeName: { Registration: 'Registration' },
}));
vi.mock('@/core/auth/authentication/utils/useSignUpReturnUrl', () => ({
  useReturnUrl: () => ({ returnUrl: h.storedReturnUrl, setReturnUrl: h.setReturnUrl }),
  useSignUpRoundTrip: () => ({ armed: false, arm: vi.fn(), clearArmed: vi.fn() }),
}));
vi.mock('@/core/foundation/NativeFoundationProvider', () => ({
  useNativeFoundation: () => ({ data: h.viewer && { viewer: h.viewer }, loading: h.loading }),
}));
vi.mock('@/crd/components/auth/SignUpCard', () => ({
  SignUpCard: ({ signInHref }: { signInHref: string }) => (
    <div data-testid="crd-signup-card" data-signin-href={signInHref} />
  ),
}));
vi.mock('./CrdEmailVerificationRequiredPage', () => ({
  CrdEmailVerificationRequiredPage: () => <div data-testid="registration-success" />,
}));
vi.mock('@/domain/collaboration/whiteboard/guestAccess/hooks/useGuestSessionReturn', () => ({
  useGuestSessionReturn: () => ({ shouldShowNotification: false }),
}));
vi.mock('./AuthShellWrapper', () => ({
  AuthFlowContext: ({ children }: { children: ReactNode }) => <>{children}</>,
  AuthShellWrapper: ({ children }: { children: ReactNode }) => <>{children}</>,
}));
vi.mock('@/domain/platform/config/useConfig', () => ({ useConfig: () => ({ locations: {} }) }));
vi.mock('@/core/auth/authentication/hooks/usePasskeyScript', () => ({ default: () => ({}) }));
vi.mock('@/core/analytics/SentryTransactionScopeContext', () => ({ useTransactionScope: () => {} }));
vi.mock('@/core/routing/usePageTitle', () => ({ usePageTitle: () => {} }));
vi.mock('./useKratosMessageCopy', () => ({ useTranslateDescriptor: () => (d: unknown) => d }));
vi.mock('react-i18next', () => ({ useTranslation: () => ({ t: (key: string) => key }) }));

const OIDC = 'https://sandbox-alkem.io/api/auth/oidc/login';
const replaceSpy = vi.fn<(url: string) => void>();

const renderAt = (url: string) =>
  render(
    <MemoryRouter initialEntries={[url]}>
      <Routes>
        <Route path="/sign_up" element={<SignUpCrdRoute />} />
        <Route path="/registration/*" element={<RegistrationCrdRoute />} />
        <Route path="/home" element={<div data-testid="home" />} />
      </Routes>
    </MemoryRouter>
  );

const setAppMode = (native: boolean) => {
  vi.stubGlobal('Capacitor', { isNativePlatform: () => native });
};

describe('sign-up routes inside the native app', () => {
  beforeEach(() => {
    h.storedReturnUrl = undefined;
    h.setReturnUrl.mockReset();
    h.viewer = undefined;
    h.loading = false;
    replaceSpy.mockReset();
    vi.mocked(useKratosFlow).mockReset();
    vi.mocked(useKratosFlow).mockReturnValue({ flow: undefined, loading: true } as unknown as ReturnType<
      typeof useKratosFlow
    >);
    vi.stubGlobal('location', {
      origin: 'https://sandbox-alkem.io',
      replace: replaceSpy,
      assign: vi.fn(),
      href: '',
      pathname: '/sign_up',
      search: '',
    });
  });

  afterEach(() => {
    vi.unstubAllGlobals();
  });

  it('hands /sign_up?returnUrl= to the OIDC sign-in entry with that destination', () => {
    setAppMode(true);

    renderAt('/sign_up?returnUrl=%2Fspaces%2Fdemo%3Fdialog%3Dinvitations');

    expect(replaceSpy).toHaveBeenCalledWith(
      `${OIDC}?returnTo=${encodeURIComponent('/spaces/demo?dialog=invitations')}`
    );
    expect(h.setReturnUrl).toHaveBeenCalledWith('/spaces/demo?dialog=invitations');
    expect(screen.queryByTestId('crd-signup-card')).not.toBeInTheDocument();
    // No registration flow is created for a page that is leaving.
    expect(useKratosFlow).not.toHaveBeenCalled();
  });

  it('hands a flow-less /registration to the OIDC entry with the stored destination', () => {
    setAppMode(true);
    h.storedReturnUrl = 'https://sandbox-alkem.io/organization/acme';

    renderAt('/registration');

    expect(replaceSpy).toHaveBeenCalledWith(`${OIDC}?returnTo=${encodeURIComponent('/organization/acme')}`);
    expect(screen.queryByTestId('crd-signup-card')).not.toBeInTheDocument();
  });

  it('falls back to the home page when there is no pending destination', () => {
    setAppMode(true);

    renderAt('/sign_up');

    expect(replaceSpy).toHaveBeenCalledWith(`${OIDC}?returnTo=${encodeURIComponent('/')}`);
  });

  it('renders a Kratos-owned continuation (?flow=) unchanged', () => {
    setAppMode(true);

    renderAt('/registration?flow=reg-flow');

    expect(replaceSpy).not.toHaveBeenCalled();
    expect(useKratosFlow).toHaveBeenCalledWith('Registration', 'reg-flow');
    expect(screen.getByTestId('crd-signup-card')).toBeInTheDocument();
  });

  it('renders the registration success page unchanged', () => {
    setAppMode(true);

    renderAt('/registration/success');

    expect(replaceSpy).not.toHaveBeenCalled();
    expect(screen.getByTestId('registration-success')).toBeInTheDocument();
  });

  it('still sends a signed-in member home before any hand-off', () => {
    setAppMode(true);
    h.viewer = { session: { authenticated: true }, actor: { actorType: 'user' } };

    renderAt('/sign_up?returnUrl=%2Fspaces%2Fdemo');

    expect(replaceSpy).not.toHaveBeenCalled();
    expect(screen.getByTestId('home')).toBeInTheDocument();
  });

  it('sends a signed-in member home from a flow-less /registration instead of handing off', () => {
    setAppMode(true);
    h.viewer = { session: { authenticated: true }, actor: { actorType: 'user' } };

    renderAt('/registration');

    expect(replaceSpy).not.toHaveBeenCalled();
    expect(screen.getByTestId('home')).toBeInTheDocument();
  });

  it('still hands a guest on a flow-less /registration to the OIDC entry', () => {
    setAppMode(true);
    h.viewer = { session: { authenticated: true }, actor: { actorType: 'guest' } };

    renderAt('/registration');

    expect(replaceSpy).toHaveBeenCalledWith(`${OIDC}?returnTo=${encodeURIComponent('/')}`);
  });

  it('waits for the viewer before handing off, so a member who loads late still goes home', () => {
    setAppMode(true);
    h.loading = true;

    const view = renderAt('/registration');

    expect(replaceSpy).not.toHaveBeenCalled();

    h.loading = false;
    h.viewer = { session: { authenticated: true }, actor: { actorType: 'user' } };
    view.rerender(
      <MemoryRouter initialEntries={['/registration']}>
        <Routes>
          <Route path="/registration/*" element={<RegistrationCrdRoute />} />
          <Route path="/home" element={<div data-testid="home" />} />
        </Routes>
      </MemoryRouter>
    );

    expect(replaceSpy).not.toHaveBeenCalled();
    expect(screen.getByTestId('home')).toBeInTheDocument();
  });

  it('sends the sign-in link of a sign-up that is part of a sign-in back to that sign-in', () => {
    setAppMode(false);
    const pending = 'https://sandbox-alkem.io/api/oidc/login?login_challenge=abc';
    vi.mocked(useKratosFlow).mockReturnValue({
      flow: { id: 'reg-flow', return_to: pending, ui: { nodes: [], messages: [] } },
      loading: false,
    } as unknown as ReturnType<typeof useKratosFlow>);

    renderAt('/registration?flow=reg-flow');

    expect(screen.getByTestId('crd-signup-card')).toHaveAttribute(
      'data-signin-href',
      `/ory/kratos/public/self-service/login/browser?return_to=${encodeURIComponent(pending)}`
    );
  });

  it('keeps the plain sign-in link when the sign-up carries no pending sign-in', () => {
    setAppMode(false);

    renderAt('/sign_up?returnUrl=%2Fspaces%2Fdemo');

    expect(screen.getByTestId('crd-signup-card').getAttribute('data-signin-href')).toMatch(/^\/login/);
  });

  it.each(['/sign_up?returnUrl=%2Fspaces%2Fdemo', '/registration'])('renders the form on the web for %s', url => {
    setAppMode(false);

    renderAt(url);

    expect(replaceSpy).not.toHaveBeenCalled();
    expect(screen.getByTestId('crd-signup-card')).toBeInTheDocument();
  });
});
