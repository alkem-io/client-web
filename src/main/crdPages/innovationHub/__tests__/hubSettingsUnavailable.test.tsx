import { ApolloError } from '@apollo/client';
import { render, screen } from '@testing-library/react';
import { beforeEach, describe, expect, it, vi } from 'vitest';
import { NOT_AVAILABLE_YET_KEY } from '@/core/apollo/hooks/nativeErrorWording';

const state = vi.hoisted(() => ({
  resolver: { innovationHubId: 'hub-1' as string | undefined, loading: false },
  guard: { state: 'loading' } as Record<string, unknown>,
  settings: {
    hub: undefined as unknown,
    loading: false,
    error: undefined as unknown,
    refetch: () => Promise.resolve(),
  },
}));

vi.mock('react-i18next', async importOriginal => ({
  ...(await importOriginal<typeof import('react-i18next')>()),
  useTranslation: () => ({ t: (key: string) => key, i18n: { language: 'en' } }),
}));
vi.mock('react-router-dom', async importOriginal => ({
  ...(await importOriginal<typeof import('react-router-dom')>()),
  Navigate: ({ to }: { to: string }) => <div>redirect {to}</div>,
}));
vi.mock('@/main/routing/urlResolver/useUrlResolver', () => ({ default: () => state.resolver }));
vi.mock('../hooks/useHubAccessGuard', () => ({ useHubAccessGuard: () => state.guard }));
vi.mock('../hooks/useInnovationHubSettingsData', () => ({ useInnovationHubSettingsData: () => state.settings }));
vi.mock('../hooks/useHubAboutTabData', () => ({ useHubAboutTabData: () => ({ values: {} }) }));
vi.mock('../hooks/useHubSpacesTabData', () => ({ useHubSpacesTabData: () => ({}) }));
vi.mock('../hooks/useHubPacksTabData', () => ({ useHubPacksTabData: () => ({}) }));
vi.mock('../hooks/useHubVirtualContributorsTabData', () => ({ useHubVirtualContributorsTabData: () => ({}) }));
vi.mock('@/main/crdPages/markdown/useMarkdownEditorIntegration', () => ({ useMarkdownEditorIntegration: () => ({}) }));
vi.mock('@/main/ui/breadcrumbs/BreadcrumbsContext', () => ({ useSetBreadcrumbs: () => {} }));
vi.mock('@/main/ui/layout/LayoutWidthContext', () => ({ useEnableSpaceFullWidth: () => {} }));
vi.mock('@/main/ui/layout/useLayoutWidthPreference', () => ({
  useLayoutWidthPreference: () => ({ wide: false, toggle: () => {} }),
}));
vi.mock('@/core/ui/loading/Loading', () => ({ default: () => <div>Loading</div> }));

import CrdInnovationHubSettingsPage from '../CrdInnovationHubSettingsPage';

// The native server's schema refusal of an operation it does not serve (422 VALIDATION on no field path).
const notServed = new ApolloError({
  graphQLErrors: [{ message: 'not served', extensions: { code: 'VALIDATION' }, locations: [{ line: 1, column: 1 }] }],
});

describe('hub settings on reads the server refuses (round 3)', () => {
  beforeEach(() => {
    state.resolver = { innovationHubId: 'hub-1', loading: false };
    state.guard = { state: 'loading' };
    state.settings = { hub: undefined, loading: false, error: undefined, refetch: () => Promise.resolve() };
  });

  it('shows the refused privilege read instead of redirecting to Home', () => {
    state.guard = { state: 'refused', error: notServed };
    render(<CrdInnovationHubSettingsPage tab="about" />);
    expect(screen.getByRole('alert')).toHaveTextContent(NOT_AVAILABLE_YET_KEY);
    expect(screen.queryByText(/^redirect/)).not.toBeInTheDocument();
  });

  it('leaves loading for the refused settings read', () => {
    state.guard = { state: 'allowed' };
    state.settings = { ...state.settings, error: notServed };
    render(<CrdInnovationHubSettingsPage tab="about" />);
    expect(screen.getByRole('alert')).toHaveTextContent(NOT_AVAILABLE_YET_KEY);
    expect(screen.queryByText('Loading')).not.toBeInTheDocument();
  });

  it('keeps the redirect for a served privilege decision', () => {
    state.guard = { state: 'denied', redirectTo: '/hub/demo' };
    render(<CrdInnovationHubSettingsPage tab="about" />);
    expect(screen.getByText('redirect /hub/demo')).toBeInTheDocument();
  });

  it('applies a served denial before a refused settings-details read (FR-009)', () => {
    state.guard = { state: 'denied', redirectTo: '/hub/demo' };
    state.settings = { ...state.settings, error: notServed };
    render(<CrdInnovationHubSettingsPage tab="about" />);
    expect(screen.getByText('redirect /hub/demo')).toBeInTheDocument();
    expect(screen.queryByRole('alert')).not.toBeInTheDocument();
  });
});
