import { ApolloLink } from '@apollo/client';
import { MockedProvider, type MockedResponse, MockLink } from '@apollo/client/testing';
import { render, screen } from '@testing-library/react';
import { MemoryRouter } from 'react-router-dom';
import { beforeEach, describe, expect, it, vi } from 'vitest';
import { NativeHubByIdDocument } from '@/core/apollo/generated-v2/apollo-hooks';
import type { NativeHubByIdQuery } from '@/core/apollo/generated-v2/graphql-schema';
import { NOT_AVAILABLE_YET_KEY } from '@/core/apollo/hooks/nativeErrorWording';
import { createV2Cache } from '@/core/apollo/v2/createV2ApolloClient';
import { buildInnovationHubUrl } from '@/main/routing/urlBuilders';
import CrdInnovationHubHomePage from '../CrdInnovationHubHomePage';

const state = vi.hoisted(() => ({
  resolver: { innovationHubId: undefined as string | undefined, loading: false },
}));

vi.mock('react-i18next', async importOriginal => ({
  ...(await importOriginal<typeof import('react-i18next')>()),
  useTranslation: () => ({ t: (key: string) => key, i18n: { language: 'en' } }),
}));
vi.mock('@/main/routing/urlResolver/useUrlResolver', () => ({ default: () => state.resolver }));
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
vi.mock('@/domain/platform/config/useConfig', () => ({
  useConfig: () => ({ locations: { domain: 'platform.example.test' }, isFeatureEnabled: () => false }),
}));

const hubRequest = { query: NativeHubByIdDocument, variables: { id: 'hub-1' } };

const renderHub = (mocks: MockedResponse[] = [], hubId?: string) => {
  const operations: string[] = [];
  const link = new ApolloLink((operation, forward) => {
    operations.push(operation.operationName);
    return forward(operation);
  }).concat(new MockLink(mocks));
  render(
    <MockedProvider link={link} cache={createV2Cache()}>
      <MemoryRouter>
        <CrdInnovationHubHomePage innovationHubIdFromSubdomain={hubId} />
      </MemoryRouter>
    </MockedProvider>
  );
  return operations;
};

const data: NativeHubByIdQuery = {
  node: {
    __typename: 'InnovationHub',
    id: 'hub-1',
    url: '/hub/example',
    subdomain: 'example',
    tags: [],
    can: { __typename: 'CatalogCan', update: false },
    about: { __typename: 'About', displayName: 'Example Hub', description: null, tagline: null, banner: [] },
    host: null,
    selection: { __typename: 'HubSelection', mode: 'LIST', statusFilter: null },
    curated: [
      {
        __typename: 'CuratedItem',
        role: 'item',
        sortOrder: 1,
        node: {
          __typename: 'Space',
          id: 'space-1',
          entityType: 'space',
          url: '/spaces/example',
          status: 'ACTIVE',
          isContentPublic: true,
          tags: [],
          host: null,
          leads: [],
          about: { __typename: 'About', displayName: 'Curated Space', tagline: null, card: [], avatar: [] },
        },
      },
      {
        __typename: 'CuratedItem',
        role: 'item',
        sortOrder: 2,
        node: {
          __typename: 'InnovationPack',
          id: 'pack-1',
          entityType: 'innovation_pack',
          url: '/innovation-packs/example',
          tags: [],
          templateCount: 0,
          host: null,
          about: { __typename: 'About', displayName: 'Curated Pack', description: null },
        },
      },
      {
        __typename: 'CuratedItem',
        role: 'item',
        sortOrder: 3,
        node: {
          __typename: 'Agent',
          id: 'agent-1',
          entityType: 'virtual_contributor',
          url: '/vc/example',
          account: null,
          about: { __typename: 'About', displayName: 'Curated Contributor', tagline: null, avatar: [] },
        },
      },
    ],
  },
};

describe('the native hub home', () => {
  beforeEach(() => {
    state.resolver = { innovationHubId: undefined, loading: false };
  });

  it('shows that the hub is not available when the resolver settles without a hub, and asks nothing with an empty id', () => {
    const operations = renderHub();
    expect(screen.getByRole('alert')).toHaveTextContent(NOT_AVAILABLE_YET_KEY);
    expect(screen.queryByText('Loading')).not.toBeInTheDocument();
    expect(operations).toEqual([]);
  });

  it("shows the hub read's refusal instead of an endless loading state", async () => {
    state.resolver = { innovationHubId: 'hub-1', loading: false };
    renderHub([
      {
        request: hubRequest,
        result: {
          errors: [{ message: 'invalid', locations: [{ line: 1, column: 1 }], extensions: { code: 'VALIDATION' } }],
        },
      },
    ]);
    expect(await screen.findByRole('alert')).toHaveTextContent(NOT_AVAILABLE_YET_KEY);
  });

  it('keeps loading while the resolver settles', () => {
    state.resolver = { innovationHubId: undefined, loading: true };
    renderHub();
    expect(screen.getByText('Loading')).toBeInTheDocument();
    expect(screen.queryByRole('alert')).not.toBeInTheDocument();
  });

  it.each(['path', 'subdomain'])('loads curated content through the native request on a %s entry', async entry => {
    const hubId = entry === 'subdomain' ? 'hub-1' : undefined;
    state.resolver = { innovationHubId: hubId ? undefined : 'hub-1', loading: Boolean(hubId) };
    const operations = renderHub([{ request: hubRequest, result: { data } }], hubId);
    expect(await screen.findByRole('heading', { name: 'Example Hub' })).toBeVisible();
    expect(screen.getByText('Curated Space')).toBeVisible();
    expect(screen.getByText('Curated Pack')).toBeVisible();
    expect(screen.getByText('Curated Contributor')).toBeVisible();
    expect(operations).toEqual(['NativeHubById']);
  });

  it('builds a redirect from the full platform origin, keeping all host labels', () => {
    expect(buildInnovationHubUrl('example')).toBeUndefined();
    expect(buildInnovationHubUrl('example', 'https://platform.example.test')).toBe(
      'https://example.platform.example.test'
    );
  });
});
