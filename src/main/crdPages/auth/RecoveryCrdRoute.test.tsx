import { render } from '@testing-library/react';
import type { ReactNode } from 'react';
import { MemoryRouter } from 'react-router-dom';
import { afterEach, expect, it, vi } from 'vitest';
import { AUTH_RESET_PASSWORD_REQUEST } from '@/core/auth/authentication/constants/authentication.constants';
import useKratosFlow, { FlowTypeName } from '@/core/auth/authentication/hooks/useKratosFlow';
import { RecoveryCrdRoute } from './RecoveryCrdRoute';

vi.mock('@/core/auth/authentication/hooks/useKratosFlow', () => ({
  default: vi.fn(() => ({ loading: true })),
  FlowTypeName: { Recovery: 'Recovery' },
}));
vi.mock('@/core/analytics/SentryTransactionScopeContext', () => ({ useTransactionScope: vi.fn() }));
vi.mock('@/core/routing/usePageTitle', () => ({ usePageTitle: vi.fn() }));
const cardProps = vi.hoisted(() => ({ current: undefined as { signUpHref?: string } | undefined }));
vi.mock('@/crd/components/auth/RecoveryCard', () => ({
  RecoveryCard: (props: { signUpHref?: string }) => {
    cardProps.current = props;
    return null;
  },
}));
vi.mock('./AuthShellWrapper', () => ({
  AuthFlowContext: ({ children }: { children: ReactNode }) => <>{children}</>,
  AuthShellWrapper: ({ children }: { children: ReactNode }) => <>{children}</>,
}));
vi.mock('./useKratosMessageCopy', () => ({ useTranslateDescriptor: () => vi.fn() }));
// A call, not a property read: TypeScript would otherwise narrow the value to the `undefined` set before render.
const readCardProps = () => cardProps.current;

afterEach(() => {
  vi.clearAllMocks();
  vi.unstubAllGlobals();
});

const renderRoute = (url: string) =>
  render(
    <MemoryRouter initialEntries={[url]}>
      <RecoveryCrdRoute />
    </MemoryRouter>
  );

it('starts a document request so Kratos can redirect a browser with an existing session', () => {
  const replace = vi.fn();
  vi.stubGlobal('location', { replace });

  renderRoute('/recovery');

  expect(replace).toHaveBeenCalledWith(AUTH_RESET_PASSWORD_REQUEST);
  expect(useKratosFlow).not.toHaveBeenCalled();
});

it('loads the flow returned by Kratos without starting another one', () => {
  const replace = vi.fn();
  vi.stubGlobal('location', { replace });

  renderRoute('/recovery?flow=recovery-flow');

  expect(useKratosFlow).toHaveBeenCalledWith(FlowTypeName.Recovery, 'recovery-flow');
  expect(replace).not.toHaveBeenCalled();
});

it.each([
  [false, '/sign_up'],
  [true, undefined],
])('with app mode %s, passes the sign-up link %s', (native, expected) => {
  // Inside the app the sign-up route hands back to sign-in, so a link here would loop.
  vi.stubGlobal('location', { replace: vi.fn() });
  vi.stubGlobal('Capacitor', { isNativePlatform: () => native });
  cardProps.current = undefined;

  renderRoute('/recovery?flow=recovery-flow');

  const rendered = readCardProps();
  expect(rendered).toBeDefined();
  expect(rendered?.signUpHref).toBe(expected);
});
