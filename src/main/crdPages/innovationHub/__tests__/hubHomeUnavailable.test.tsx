import { ApolloError } from '@apollo/client';
import { render, screen } from '@testing-library/react';
import { beforeEach, describe, expect, it, vi } from 'vitest';
import { NOT_AVAILABLE_YET_KEY } from '@/core/apollo/hooks/nativeErrorWording';
import CrdInnovationHubHomePage from '../CrdInnovationHubHomePage';

const state = vi.hoisted(() => ({
  resolver: { innovationHubId: undefined as string | undefined, loading: false },
  hubById: { data: undefined as unknown, loading: false, error: undefined as unknown },
  hubByIdCalls: [] as { skip?: boolean }[],
}));

vi.mock('react-i18next', async importOriginal => ({
  ...(await importOriginal<typeof import('react-i18next')>()),
  useTranslation: () => ({ t: (key: string) => key, i18n: { language: 'en' } }),
}));
vi.mock('@/main/routing/urlResolver/useUrlResolver', () => ({ default: () => state.resolver }));
vi.mock('@/core/apollo/generated/apollo-hooks', () => ({
  useInnovationHubByIdQuery: (options: { skip?: boolean }) => {
    state.hubByIdCalls.push(options);
    return options.skip ? { data: undefined, loading: false, error: undefined } : state.hubById;
  },
  useDashboardSpacesQuery: () => ({ data: undefined, loading: false }),
}));
vi.mock('@/core/routing/usePageTitle', () => ({ usePageTitle: () => {} }));
vi.mock('@/core/ui/loading/Loading', () => ({ default: () => <div>Loading</div> }));
vi.mock('@/main/ui/breadcrumbs/BreadcrumbsContext', () => ({ useSetBreadcrumbs: () => {} }));
vi.mock('@/main/ui/layout/BannerOverlayContext', () => ({ useEnableBannerOverlay: () => {} }));
vi.mock('@/main/ui/layout/LayoutWidthContext', () => ({ useEnableSpaceFullWidth: () => {} }));
vi.mock('@/main/ui/layout/useDownNoticeBanner', () => ({ useDownNoticeBanner: () => ({ visible: false }) }));
vi.mock('@/main/ui/layout/useLayoutWidthPreference', () => ({
  useLayoutWidthPreference: () => ({ wide: false, toggle: () => {} }),
}));
vi.mock('@/domain/community/userCurrent/useCurrentUserContext', () => ({
  useCurrentUserContext: () => ({ isAuthenticated: false }),
}));
vi.mock('@/domain/platform/config/useConfig', () => ({ useConfig: () => ({ locations: { domain: 'example.test' } }) }));

// The native server's schema refusal of an operation it does not serve (422 VALIDATION on no field path).
const notServed = new ApolloError({
  graphQLErrors: [{ message: 'not served', extensions: { code: 'VALIDATION' }, locations: [{ line: 1, column: 1 }] }],
});

describe('the /hub/<slug> entry on the native server (round-3 finding 4)', () => {
  beforeEach(() => {
    state.resolver = { innovationHubId: undefined, loading: false };
    state.hubById = { data: undefined, loading: false, error: undefined };
    state.hubByIdCalls.length = 0;
  });

  it('shows that the hub is not available when the resolver settles without a hub, and asks nothing with an empty id', () => {
    render(<CrdInnovationHubHomePage />);
    expect(screen.getByRole('alert')).toHaveTextContent(NOT_AVAILABLE_YET_KEY);
    expect(screen.queryByText('Loading')).not.toBeInTheDocument();
    expect(state.hubByIdCalls.every(options => options.skip)).toBe(true);
  });

  it("shows the hub read's refusal instead of an endless loading state", () => {
    state.resolver = { innovationHubId: 'hub-1', loading: false };
    state.hubById = { data: undefined, loading: false, error: notServed };
    render(<CrdInnovationHubHomePage />);
    expect(screen.getByRole('alert')).toHaveTextContent(NOT_AVAILABLE_YET_KEY);
  });

  it('keeps loading while the resolver settles', () => {
    state.resolver = { innovationHubId: undefined, loading: true };
    render(<CrdInnovationHubHomePage />);
    expect(screen.getByText('Loading')).toBeInTheDocument();
    expect(screen.queryByRole('alert')).not.toBeInTheDocument();
  });
});
