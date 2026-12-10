import { render, screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { MemoryRouter } from 'react-router-dom';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { aal2LoginFlow, passkeyLoginFlow } from './__fixtures__/secondFactorFlows';
import { LoginCrdRoute } from './LoginCrdRoute';

let mockSearch = '';
// The props the route last passed to the welcome screen.
let mockWelcomeProps: Record<string, unknown> | undefined;
const mockIsAuthenticated = vi.fn<() => boolean>();
const replaceSpy = vi.fn<(url: string) => void>();

vi.mock('@/core/routing/useQueryParams', () => ({
  useQueryParams: () => new URLSearchParams(mockSearch),
}));

// The OIDC BFF (/api/auth/oidc/*) is apex-only; the redirect must be prefixed
// with the apex origin returned by this hook (mirrors `LoginPage`).
vi.mock('@/domain/platform/routes/usePlatformOrigin', () => ({
  default: () => 'https://sandbox-alkem.io',
}));

vi.mock('@/core/auth/authentication/hooks/useAuthenticationContext', () => ({
  useAuthenticationContext: () => ({ isAuthenticated: mockIsAuthenticated() }),
}));

// Render a cheap sentinel for the login screen so we can assert whether it
// mounted without pulling in the full CRD auth UI / Kratos stack.
// The second-step cases render the real card and adapter against recorded flows; every other
// case keeps the cheap sentinel.
let mockRealFlow = false;
vi.mock('@/crd/components/auth/LoginCard', async importOriginal => {
  const actual = await importOriginal<typeof import('@/crd/components/auth/LoginCard')>();
  const Sentinel = ({
    descriptor,
    notice,
    signUpHref,
  }: {
    descriptor?: { flowType?: string };
    notice?: { text: string; actionLabel: string; actionHref: string; tone?: string };
    signUpHref?: string;
  }) => (
    <div data-testid="crd-login-card" data-signup-href={signUpHref ?? 'none'}>
      {descriptor?.flowType ?? 'no-descriptor'}
      {notice ? (
        <div data-testid="card-notice" data-tone={notice.tone ?? 'destructive'}>
          <span>{notice.text}</span>
          <a href={notice.actionHref}>{notice.actionLabel}</a>
        </div>
      ) : null}
    </div>
  );
  return {
    LoginCard: (props: Parameters<typeof actual.LoginCard>[0]) =>
      mockRealFlow ? <actual.LoginCard {...props} /> : <Sentinel {...props} />,
  };
});
vi.mock('@/crd/components/auth/AppSignInWelcome', () => ({
  AppSignInWelcome: (props: {
    signInHref: string;
    browseSpacesHref?: string;
    message?: { text: string; tone: string };
  }) => {
    mockWelcomeProps = props;
    const { signInHref, browseSpacesHref, message } = props;
    return (
      <div data-testid="app-signin-welcome">
        {message ? (
          <span data-testid="welcome-message" data-tone={message.tone}>
            {message.text}
          </span>
        ) : null}
        <a data-testid="welcome-sign-in" href={signInHref}>
          sign in
        </a>
        {browseSpacesHref ? (
          <a data-testid="welcome-browse-spaces" href={browseSpacesHref}>
            browse
          </a>
        ) : null}
      </div>
    );
  },
}));
vi.mock('./AuthShellWrapper', () => ({
  AuthFlowContext: ({ children }: { children: React.ReactNode }) => <>{children}</>,
  AuthShellWrapper: ({ children }: { children: React.ReactNode }) => <>{children}</>,
}));
vi.mock('@/core/auth/authentication/pages/LoginSuccessPage', () => ({ default: () => <div /> }));
// Mutable so a test can put the hook into its error state — the shape it
// reports when Kratos refuses the flow id on the URL (403 security_csrf_violation).
let mockFlowState: { flow: unknown; error: Error | undefined; loading: boolean } = {
  flow: undefined,
  error: undefined,
  loading: false,
};
vi.mock('@/core/auth/authentication/hooks/useKratosFlow', () => ({
  default: () => ({ ...mockFlowState, refetch: vi.fn() }),
  FlowTypeName: { Login: 'Login' },
}));
vi.mock('@/core/auth/authentication/hooks/usePasskeyScript', () => ({
  default: () => ({ status: 'idle', error: null, isReady: false }),
}));
vi.mock('@/core/auth/authentication/utils/useSignUpReturnUrl', () => ({
  useReturnUrl: () => ({ returnUrl: undefined, setReturnUrl: vi.fn(), clearReturnUrl: vi.fn() }),
}));
vi.mock('@/core/analytics/SentryTransactionScopeContext', () => ({ useTransactionScope: () => {} }));
vi.mock('@/core/routing/usePageTitle', () => ({ usePageTitle: () => {} }));
vi.mock('./useKratosMessageCopy', async importOriginal => {
  const actual = await importOriginal<typeof import('./useKratosMessageCopy')>();
  return {
    useTranslateDescriptor: () => {
      const translate = actual.useTranslateDescriptor();
      return (descriptor: Parameters<typeof translate>[0]) => (mockRealFlow ? translate(descriptor) : descriptor);
    },
    useKratosMessageCopy: () => (messages: unknown) => messages,
  };
});
vi.mock('./flowDescriptorAdapter', async importOriginal => {
  const actual = await importOriginal<typeof import('./flowDescriptorAdapter')>();
  return {
    flowDescriptorAdapter: (...args: Parameters<typeof actual.flowDescriptorAdapter>) =>
      mockRealFlow ? actual.flowDescriptorAdapter(...args) : {},
  };
});
vi.mock('./passkeyTrigger', () => ({
  invokePasskeyTrigger: vi.fn(),
  translatePasskeyError: vi.fn(),
}));
vi.mock('react-i18next', () => ({
  useTranslation: () => ({
    // Surfaces the interpolated `duration` (lockout) or `min_length` (short code) so the copy can be asserted on.
    t: (key: string, options?: Record<string, unknown>) => {
      const value = options?.duration ?? options?.min_length;
      return value === undefined ? key : `${key}:${String(value)}`;
    },
    i18n: { language: 'en' },
  }),
}));

const renderRoute = () =>
  render(
    <MemoryRouter initialEntries={['/']}>
      <LoginCrdRoute />
    </MemoryRouter>
  );

describe('LoginCrdRoute', () => {
  beforeEach(() => {
    mockSearch = '';
    mockWelcomeProps = undefined;
    mockFlowState = { flow: undefined, error: undefined, loading: false };
    mockRealFlow = false;
    mockIsAuthenticated.mockReset();
    replaceSpy.mockReset();
    // Simulate the page being served on the identity subdomain (where signup
    // lives), so a same-origin-relative redirect would land on the unrouted
    // identity host. `origin` feeds the returnTo same-origin check.
    vi.stubGlobal('location', {
      origin: 'https://identity.sandbox-alkem.io',
      replace: replaceSpy,
      assign: vi.fn(),
      href: '',
      pathname: '/login',
      search: '',
    });
  });

  afterEach(() => {
    vi.unstubAllGlobals();
  });

  it('renders the login page for an unauthenticated user with no flow', () => {
    mockIsAuthenticated.mockReturnValue(false);

    renderRoute();

    expect(screen.getByTestId('crd-login-card')).toBeInTheDocument();
  });

  it('offers the sign-up link on the web', () => {
    mockIsAuthenticated.mockReturnValue(false);

    renderRoute();

    expect(screen.getByTestId('crd-login-card')).toHaveAttribute('data-signup-href', '/sign_up');
  });

  it('offers no sign-up link inside the app, where sign-up hands back to sign-in', () => {
    // Inside the app this card only renders in the WebView in the shell's
    // degraded fallback; a Sign up link there would loop back to sign-in.
    vi.stubGlobal('Capacitor', { isNativePlatform: () => true });
    mockIsAuthenticated.mockReturnValue(false);

    renderRoute();

    expect(screen.getByTestId('crd-login-card')).toHaveAttribute('data-signup-href', 'none');
  });

  it('keeps the pending sign-in in the sign-up link of a sign-in flow', () => {
    // The flow's return_to is the pending OIDC sign-in; a sign-up started from here must carry it,
    // or a sign-in started by the app finishes as a web sign-in in the sign-in sheet.
    const pending = 'https://sandbox-alkem.io/api/oidc/login?login_challenge=abc';
    mockIsAuthenticated.mockReturnValue(false);
    mockSearch = 'flow=login-aal1';
    mockRealFlow = true;
    mockFlowState = { flow: { ...passkeyLoginFlow, return_to: pending }, error: undefined, loading: false };

    const { container } = renderRoute();

    const hrefs = Array.from(container.querySelectorAll('a'), a => a.getAttribute('href'));
    expect(hrefs).toContain(
      `/ory/kratos/public/self-service/registration/browser?return_to=${encodeURIComponent(pending)}`
    );
    expect(hrefs).not.toContain('/sign_up');
  });

  it('redirects an authenticated user away when there is no flow id', () => {
    mockIsAuthenticated.mockReturnValue(true);

    renderRoute();

    expect(screen.queryByTestId('crd-login-card')).not.toBeInTheDocument();
  });

  it('a lockout arrival renders the notice instead of redirecting into the OIDC entry', () => {
    // The login-backoff proxy 303s a locked-out browser to a flow-less
    // /login?lockout=true&retry_after=N. Treating that as a fresh OIDC entry
    // discarded the params before the notice could render (the silent-lockout
    // walk finding) — the page must stay put and explain.
    mockIsAuthenticated.mockReturnValue(false);
    mockSearch = 'lockout=true&retry_after=120';

    renderRoute();

    expect(replaceSpy).not.toHaveBeenCalled();
    const notice = screen.getByTestId('card-notice');
    expect(notice).toHaveTextContent('authentication.lockout');
    expect(notice.querySelector('a')?.getAttribute('href')).toBe(
      'https://sandbox-alkem.io/api/auth/oidc/login?returnTo=%2F'
    );
  });

  it.each([
    ['120', '2 minutes'],
    ['110', '1 minute 50 seconds'],
    // date-fns's `intervalToDuration` banks whole hours in a `hours` field this format
    // list omits, so these two used to render "" and "1 minute" respectively — a lockout
    // notice that says nothing about how long, or understates it by an hour.
    ['3600', '60 minutes'],
    ['3660', '61 minutes'],
  ])('a lockout of %s seconds states the full remaining time', (retryAfter, expected) => {
    mockIsAuthenticated.mockReturnValue(false);
    mockSearch = `lockout=true&retry_after=${retryAfter}`;

    renderRoute();

    expect(screen.getByTestId('card-notice')).toHaveTextContent(`authentication.lockout:${expected}`);
  });

  it('a lockout arrival keeps the pending returnUrl in the retry action', () => {
    mockIsAuthenticated.mockReturnValue(false);
    mockSearch = 'lockout=true&retry_after=120&returnUrl=https%3A%2F%2Fsandbox-alkem.io%2Fhome';

    renderRoute();

    expect(screen.getByTestId('card-notice').querySelector('a')?.getAttribute('href')).toBe(
      'https://sandbox-alkem.io/api/auth/oidc/login?returnTo=%2Fhome'
    );
  });

  it('OIDC entry hands off to the apex BFF absolutely, not the current (identity) subdomain', () => {
    // Repro of the signup → "Sign in" → /login redirect bug. The signup form is
    // served on identity.<domain>, so its sign-in link bakes that origin into
    // returnUrl. On /login (no flow id → OIDC entry) the page must redirect to
    // the apex BFF; a relative replace would hit identity.<domain>/api/auth/oidc/login
    // which Traefik routes to the SPA catch-all (404 / no OIDC flow).
    mockIsAuthenticated.mockReturnValue(false);
    mockSearch = 'returnUrl=https://identity.sandbox-alkem.io/home';

    renderRoute();

    expect(replaceSpy).toHaveBeenCalledWith('https://sandbox-alkem.io/api/auth/oidc/login?returnTo=%2Fhome');
  });

  it('OIDC entry keeps an apex-absolute returnUrl when rendered on the identity subdomain', () => {
    // The sign-up / verify screens are served on identity.<domain> and link back
    // to /login relatively, so this page runs there with an apex-absolute
    // returnUrl. Resolving it against `window.location.origin` (identity) would
    // judge it cross-origin and collapse returnTo to '/', dropping the
    // destination on every deployed sign-up — it must resolve against the apex.
    mockIsAuthenticated.mockReturnValue(false);
    mockSearch = 'returnUrl=https://sandbox-alkem.io/challenges/my-subspace';

    renderRoute();

    expect(replaceSpy).toHaveBeenCalledWith(
      'https://sandbox-alkem.io/api/auth/oidc/login?returnTo=%2Fchallenges%2Fmy-subspace'
    );
  });

  it('preserves the memo signing server callback as the OIDC return path', () => {
    mockIsAuthenticated.mockReturnValue(false);
    mockSearch =
      'returnUrl=%2Fapi%2Fpublic%2Frest%2Fcontent-signing%2Fcomplete%3FcorrelationId%3Dcorrelation-1%26clientState%3Dstate-1';

    renderRoute();

    expect(replaceSpy).toHaveBeenCalledWith(
      'https://sandbox-alkem.io/api/auth/oidc/login?returnTo=%2Fapi%2Fpublic%2Frest%2Fcontent-signing%2Fcomplete%3FcorrelationId%3Dcorrelation-1%26clientState%3Dstate-1'
    );
  });

  it('OIDC entry refuses an off-platform returnUrl', () => {
    mockIsAuthenticated.mockReturnValue(false);
    mockSearch = 'returnUrl=https://evil.example.com/steal';

    renderRoute();

    expect(replaceSpy).toHaveBeenCalledWith('https://sandbox-alkem.io/api/auth/oidc/login?returnTo=%2F');
  });

  it('renders the login page for an authenticated user when a flow id is present (refresh / step-up re-auth)', () => {
    // Kratos redirects refresh logins here as `/login?flow=<id>` while the user
    // still holds a (non-privileged) session — the page must render so the
    // re-authentication can complete and the Settings change can proceed.
    mockSearch = 'flow=refresh-flow-123';
    mockIsAuthenticated.mockReturnValue(true);

    renderRoute();

    expect(screen.getByTestId('crd-login-card')).toBeInTheDocument();
  });

  // Kratos rejects a flow id whose anti-CSRF cookie has moved on with 403
  // `security_csrf_violation`. `useKratosFlow` reports that as `error` with no
  // flow, but the page used to read only `flow`/`loading` — so a terminal
  // failure rendered identically to "still loading" and sign-in sat on
  // "Preparing secure sign-in…" for ever, with no way out. Restarting through
  // the BFF is the only real recovery: it mints a fresh flow AND a matching
  // cookie, which re-reading the dead flow id never could.
  it('a flow that cannot be read offers a restart instead of a permanent spinner', () => {
    mockIsAuthenticated.mockReturnValue(false);
    mockSearch = 'flow=dead-flow-id';
    mockFlowState = { flow: undefined, error: new Error('Request failed with status code 403'), loading: false };

    renderRoute();

    const notice = screen.getByTestId('card-notice');
    expect(notice).toHaveTextContent('authentication.flowUnavailable');
    expect(notice.querySelector('a')?.getAttribute('href')).toBe(
      'https://sandbox-alkem.io/api/auth/oidc/login?returnTo=%2F'
    );
  });

  it('a flow error keeps the pending returnUrl in the restart action', () => {
    mockIsAuthenticated.mockReturnValue(false);
    mockSearch = 'flow=dead-flow-id&returnUrl=https%3A%2F%2Fsandbox-alkem.io%2Fhome';
    mockFlowState = { flow: undefined, error: new Error('boom'), loading: false };

    renderRoute();

    expect(screen.getByTestId('card-notice').querySelector('a')?.getAttribute('href')).toBe(
      'https://sandbox-alkem.io/api/auth/oidc/login?returnTo=%2Fhome'
    );
  });

  // The native shell (and the server's /app-handoff route) bounce an interrupted
  // sign-in back to a flow-less `/login?app_signin=<reason>`. Redirecting on
  // arrival — today's OIDC-entry behaviour — would discard the reason before it
  // could be read and put the app straight back into the loop it just left.
  it.each([
    ['cancelled', 'info'],
    ['failed', 'destructive'],
  ])('an app_signin=%s arrival renders the welcome view with its reason, in the %s tone', (reason, tone) => {
    mockIsAuthenticated.mockReturnValue(false);
    mockSearch = `app_signin=${reason}`;

    renderRoute();

    expect(replaceSpy).not.toHaveBeenCalled();
    expect(screen.queryByTestId('card-notice')).not.toBeInTheDocument();
    const message = screen.getByTestId('welcome-message');
    expect(message).toHaveTextContent(`appSignIn.${reason}`);
    expect(message).toHaveAttribute('data-tone', tone);
    expect(screen.getByTestId('welcome-sign-in')).toHaveAttribute(
      'href',
      'https://sandbox-alkem.io/api/auth/oidc/login?returnTo=%2F'
    );
  });

  // `required` is the app's first sign-in screen, before any attempt was made:
  // it renders the welcome view (sign in + browse) instead of a card
  // whose only content was a "Sign in to continue." notice.
  it('an app_signin=required arrival renders the welcome view instead of the notice card', () => {
    mockIsAuthenticated.mockReturnValue(false);
    mockSearch = 'app_signin=required';

    renderRoute();

    expect(replaceSpy).not.toHaveBeenCalled();
    expect(screen.queryByTestId('crd-login-card')).not.toBeInTheDocument();
    expect(screen.getByTestId('welcome-sign-in')).toHaveAttribute(
      'href',
      'https://sandbox-alkem.io/api/auth/oidc/login?returnTo=%2F'
    );
    expect(screen.getByTestId('welcome-browse-spaces')).toHaveAttribute('href', 'https://sandbox-alkem.io/spaces');
    expect(screen.queryByTestId('welcome-message')).not.toBeInTheDocument();
    // No sign-up entry: in the app the shell turns /sign_up into an OIDC
    // sign-in, so a Create account button would open the sign-in screen.
    expect(JSON.stringify(mockWelcomeProps)).not.toContain('sign_up');
  });

  it('the welcome view forwards the pending returnUrl to sign-in', () => {
    mockIsAuthenticated.mockReturnValue(false);
    mockSearch = 'app_signin=required&returnUrl=%2Fspace%2Fdemo';

    renderRoute();

    expect(screen.getByTestId('welcome-sign-in')).toHaveAttribute(
      'href',
      'https://sandbox-alkem.io/api/auth/oidc/login?returnTo=%2Fspace%2Fdemo'
    );
  });

  it('a lockout wins over app_signin=required', () => {
    mockIsAuthenticated.mockReturnValue(false);
    mockSearch = 'app_signin=required&lockout=true&retry_after=120';

    renderRoute();

    expect(screen.queryByTestId('app-signin-welcome')).not.toBeInTheDocument();
    expect(screen.getByTestId('card-notice')).toHaveAttribute('data-tone', 'destructive');
  });

  // The user this landing exists for is signed in: the WebView holds a live
  // `alkemio_session`, so `isAuthenticated` is true when Settings > Security
  // bounces them back here. Without the route-level exemption
  // `NotAuthenticatedRoute` navigates to /home and the notice never renders —
  // the case the three tests above miss, because they all pin `false`.
  it('an authenticated app_signin=required arrival still lands on the welcome view', () => {
    mockIsAuthenticated.mockReturnValue(true);
    mockSearch = 'app_signin=required';

    renderRoute();

    expect(replaceSpy).not.toHaveBeenCalled();
    expect(screen.getByTestId('app-signin-welcome')).toBeInTheDocument();
  });

  // The exemption is value-scoped too: an authenticated visitor on a crafted
  // `?app_signin=<anything>` must still be bounced by the guard.
  it('an authenticated unrecognised app_signin value is still bounced by the guard', () => {
    mockIsAuthenticated.mockReturnValue(true);
    mockSearch = 'app_signin=bogus';

    renderRoute();

    expect(screen.queryByTestId('crd-login-card')).not.toBeInTheDocument();
  });

  // The disqualifier is value-scoped, not presence-scoped: an unrecognised value
  // must fall through to today's redirect. Scoping it to presence would let any
  // crafted `/login?app_signin=<anything>` park a visitor on a card with no
  // notice and no redirect — a dead sign-in screen.
  it('an unrecognised app_signin value falls through to the ordinary OIDC entry', () => {
    mockIsAuthenticated.mockReturnValue(false);
    mockSearch = 'app_signin=bogus';

    renderRoute();

    expect(screen.queryByTestId('card-notice')).not.toBeInTheDocument();
    expect(replaceSpy).toHaveBeenCalledWith('https://sandbox-alkem.io/api/auth/oidc/login?returnTo=%2F');
  });

  it('a flow-less /login with no app_signin and no lockout still redirects', () => {
    mockIsAuthenticated.mockReturnValue(false);

    renderRoute();

    expect(screen.queryByTestId('card-notice')).not.toBeInTheDocument();
    expect(replaceSpy).toHaveBeenCalledWith('https://sandbox-alkem.io/api/auth/oidc/login?returnTo=%2F');
  });

  it('a lockout arrival keeps its destructive tone', () => {
    mockIsAuthenticated.mockReturnValue(false);
    mockSearch = 'lockout=true&retry_after=120';

    renderRoute();

    expect(screen.getByTestId('card-notice')).toHaveAttribute('data-tone', 'destructive');
  });

  it('still shows the loading state while the flow request is in flight', () => {
    mockIsAuthenticated.mockReturnValue(false);
    mockSearch = 'flow=pending-flow-id';
    mockFlowState = { flow: undefined, error: undefined, loading: true };

    renderRoute();

    expect(screen.queryByTestId('card-notice')).not.toBeInTheDocument();
    expect(screen.getByTestId('crd-login-card')).toBeInTheDocument();
  });

  describe('second step (requested_aal: aal2)', () => {
    beforeEach(() => {
      mockRealFlow = true;
      mockIsAuthenticated.mockReturnValue(true);
    });

    const codeInput = (container: HTMLElement, name: string) => container.querySelector(`input[name="${name}"]`);

    it('renders the code entry, posts to the flow, and is not treated as an OIDC entry', () => {
      mockSearch = 'flow=login-aal2';
      mockFlowState = { flow: aal2LoginFlow, error: undefined, loading: false };

      const { container } = renderRoute();

      expect(screen.getByText('secondFactor.title')).toBeInTheDocument();
      expect(codeInput(container, 'totp_code')).not.toBeNull();
      expect(codeInput(container, 'lookup_secret')).toBeNull();
      // Kratos owns the submission and, on success, its own return_to (the pending sign-in).
      expect(container.querySelector('form')).toHaveAttribute('action', aal2LoginFlow.ui.action);
      expect(container.querySelector('button[name="method"][value="totp"]')).not.toBeNull();
      expect(screen.queryByText('signIn.forgotPassword')).not.toBeInTheDocument();
      expect(replaceSpy).not.toHaveBeenCalled();
    });

    it('offers a way out of the step to someone without their second factor', () => {
      mockSearch = 'flow=login-aal2';
      mockFlowState = { flow: aal2LoginFlow, error: undefined, loading: false };

      renderRoute();

      expect(screen.getByRole('link', { name: 'secondFactorPage.signOut' })).toHaveAttribute('href', '/logout');
    });

    it("shows the identity provider's own message for a wrong code", () => {
      mockSearch = 'flow=login-aal2';
      mockFlowState = {
        flow: {
          ...aal2LoginFlow,
          ui: {
            ...aal2LoginFlow.ui,
            messages: [{ id: 4000008, type: 'error', text: 'The provided authentication code is invalid.' }],
          },
        },
        error: undefined,
        loading: false,
      };

      renderRoute();

      expect(screen.getByRole('alert')).toHaveTextContent('The provided authentication code is invalid.');
    });

    it('"Use a recovery code" swaps the code for the recovery code, submitted as method lookup_secret', async () => {
      mockSearch = 'flow=login-aal2';
      mockFlowState = { flow: aal2LoginFlow, error: undefined, loading: false };

      const { container } = renderRoute();
      await userEvent.click(screen.getByRole('button', { name: 'secondFactor.useRecoveryCode' }));

      expect(codeInput(container, 'lookup_secret')).not.toBeNull();
      expect(codeInput(container, 'totp_code')).toBeNull();
      expect(container.querySelector('button[name="method"][value="lookup_secret"]')).not.toBeNull();
      expect(screen.getByRole('button', { name: 'secondFactor.useAuthenticator' })).toBeInTheDocument();
    });

    it('reopens on the recovery code after a submitted one is refused, and can switch back', async () => {
      mockSearch = 'flow=login-aal2';
      mockFlowState = {
        flow: {
          ...aal2LoginFlow,
          active: 'lookup_secret',
          ui: {
            ...aal2LoginFlow.ui,
            messages: [{ id: 4000016, type: 'error', text: 'The recovery code is not valid.' }],
          },
        },
        error: undefined,
        loading: false,
      };

      const { container } = renderRoute();

      expect(codeInput(container, 'lookup_secret')).not.toBeNull();
      expect(codeInput(container, 'totp_code')).toBeNull();
      expect(screen.getByRole('alert')).toHaveTextContent('The recovery code is not valid.');

      await userEvent.click(screen.getByRole('button', { name: 'secondFactor.useAuthenticator' }));
      expect(codeInput(container, 'totp_code')).not.toBeNull();
    });

    it('reopens on the recovery code when the refused one comes back without an active method', () => {
      // Kratos v26.2.0: a wrong recovery code returns `active` unset and one flow-level message.
      mockSearch = 'flow=login-aal2';
      mockFlowState = {
        flow: {
          ...aal2LoginFlow,
          state: 'choose_method',
          ui: {
            ...aal2LoginFlow.ui,
            messages: [{ id: 4000016, type: 'error', text: 'The backup recovery code is not valid.' }],
          },
        },
        error: undefined,
        loading: false,
      };

      const { container } = renderRoute();

      expect(codeInput(container, 'lookup_secret')).not.toBeNull();
      expect(codeInput(container, 'totp_code')).toBeNull();
      expect(screen.getAllByText('The backup recovery code is not valid.')).toHaveLength(1);
    });

    it('shows Alkemio copy, once, for a code that is too short', () => {
      mockSearch = 'flow=login-aal2';
      mockFlowState = {
        flow: {
          ...aal2LoginFlow,
          ui: {
            ...aal2LoginFlow.ui,
            nodes: aal2LoginFlow.ui.nodes.map(node =>
              'name' in node.attributes && node.attributes.name === 'totp_code'
                ? {
                    ...node,
                    messages: [
                      {
                        id: 4000003,
                        type: 'error',
                        text: 'length must be >= 6, but got 3',
                        context: { min_length: 6, actual_length: 3 },
                      },
                    ],
                  }
                : node
            ),
          },
        },
        error: undefined,
        loading: false,
      };

      renderRoute();

      expect(screen.getAllByText('kratos.messages.min-length:6')).toHaveLength(1);
      expect(screen.queryByText(/length must be/)).not.toBeInTheDocument();
    });

    it('starts the code entry empty again after switching away and back, with its submit disabled', async () => {
      mockSearch = 'flow=login-aal2';
      mockFlowState = { flow: aal2LoginFlow, error: undefined, loading: false };

      const { container } = renderRoute();
      await userEvent.type(codeInput(container, 'totp_code') as HTMLInputElement, '123456');
      await userEvent.click(screen.getByRole('button', { name: 'secondFactor.useRecoveryCode' }));
      await userEvent.click(screen.getByRole('button', { name: 'secondFactor.useAuthenticator' }));

      expect(codeInput(container, 'totp_code')).toHaveValue('');
      expect(container.querySelector('button[name="method"][value="totp"]')).toBeDisabled();
    });

    it('offers the security key beside the code', () => {
      mockSearch = 'flow=login-aal2';
      mockFlowState = { flow: aal2LoginFlow, error: undefined, loading: false };

      const { container } = renderRoute();

      expect(container.querySelector('button[name="webauthn_login_trigger"]')).not.toBeNull();
      expect(screen.getByRole('button', { name: /secondFactor\.useSecurityKey/ })).toBeInTheDocument();
    });

    it('leaves a passkey sign-in (first factor) unchanged: the passkey button and no second-factor group', () => {
      mockSearch = 'flow=login-aal1';
      mockFlowState = { flow: passkeyLoginFlow, error: undefined, loading: false };

      const { container } = renderRoute();

      expect(screen.getByText('signIn.title')).toBeInTheDocument();
      expect(screen.getByRole('button', { name: 'Sign in with passkey' })).toBeInTheDocument();
      expect(codeInput(container, 'totp_code')).toBeNull();
      expect(codeInput(container, 'lookup_secret')).toBeNull();
      expect(container.querySelector('[name="webauthn_login_trigger"]')).toBeNull();
    });
  });
});
