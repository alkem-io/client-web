import { ApolloError } from '@apollo/client';
import { render, screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import i18next from 'i18next';
import { I18nextProvider } from 'react-i18next';
import { beforeEach, expect, it, vi } from 'vitest';
import common from '@/crd/i18n/common/common.en.json';
import settings from '@/crd/i18n/contributorSettings/contributorSettings.en.json';
import space from '@/crd/i18n/space/space.en.json';
import CrdVCSettingsTab from '../CrdVCSettingsTab';

const { source, refresh, notify } = vi.hoisted(() => ({
  source: { engine: 'expert', knowledgeKind: 'space', privileges: ['UPDATE'] },
  refresh: vi.fn(async (_input: unknown) => ({})),
  notify: vi.fn(),
}));
vi.mock('@/main/routing/urlResolver/useUrlResolver', () => ({ default: () => ({ vcId: 'vc-1' }) }));
vi.mock('@/main/crdPages/markdown/useNativeMarkdownUpload', () => ({ useNativeMarkdownUpload: () => ({}) }));
vi.mock('@/crd/forms/markdown/MarkdownEditor', () => ({ MarkdownEditor: () => null }));
vi.mock('@/domain/community/userCurrent/useCurrentUserContext', () => ({
  useCurrentUserContext: () => ({ platformPrivilegeWrapper: undefined }),
}));
vi.mock('@/core/ui/notifications/useNotification', () => ({ useNotification: () => notify }));
vi.mock('@/domain/community/virtualContributor/knowledgeBase/useAgentKnowledgeRefreshStatus', () => ({
  useAgentKnowledgeRefreshStatus: () => ({
    lastUpdatedUnavailable: false,
    refreshInProgress: false,
    checkingStatus: false,
    checkStatus: vi.fn(),
  }),
}));
vi.mock('@/core/apollo/generated-v2/apollo-hooks', () => ({
  useV2RefreshAgentKnowledgeMutation: () => [refresh, { loading: false }],
  useV2VcUpdateAgentMutation: () => [vi.fn()],
  useV2VcSetKnowledgeVisibilityMutation: () => [vi.fn()],
  useV2VcSavePromptGraphPolicyMutation: () => [vi.fn(), { loading: false }],
  useV2VcKnowledgeVisibilityQuery: () => ({
    data: { node: { id: 'vc-1', knowledgeContentsVisible: true } },
  }),
  useV2VcDiscoverySettingsQuery: () => ({
    loading: false,
    data: {
      node: {
        id: 'vc-1',
        entityType: 'virtual_contributor',
        listed: false,
        searchVisibility: 'HIDDEN',
        can: { privileges: source.privileges },
        engine: { name: source.engine },
        knowledgeKind: source.knowledgeKind,
        config: {},
        settings: {},
      },
    },
  }),
}));

const linkedHelp =
  'After editing the linked Space or changing who can read it, confirm that it is public, select Refresh Knowledge, and wait for the Last updated time to change before trying again. Refresh runs in the background.';
const i18n = i18next.createInstance();
beforeEach(async () => {
  vi.clearAllMocks();
  Object.assign(source, { engine: 'expert', knowledgeKind: 'space', privileges: ['UPDATE'] });
  await i18n.init({
    lng: 'en',
    defaultNS: 'crd-common',
    resources: { en: { 'crd-common': common, 'crd-contributorSettings': settings, 'crd-space': space } },
    interpolation: { escapeValue: false },
  });
});
const renderPage = () =>
  render(
    <I18nextProvider i18n={i18n}>
      <CrdVCSettingsTab />
    </I18nextProvider>
  );

it('guides linked-space managers through public access, refresh and asynchronous completion', async () => {
  renderPage();
  expect(screen.getByText(linkedHelp)).toBeInTheDocument();
  const lastUpdated = screen.getByText(settings.vc.bodyOfKnowledge.lastUpdated, { exact: false });
  const before = lastUpdated.textContent;
  await userEvent.click(screen.getByRole('button', { name: settings.vc.bodyOfKnowledge.refreshLabel }));
  expect(refresh).toHaveBeenCalledExactlyOnceWith({ variables: { id: 'vc-1' } });
  expect(notify.mock.calls).toEqual([[settings.vc.bodyOfKnowledge.refreshQueued, 'success']]);
  expect(lastUpdated.textContent).toBe(before);
  expect(screen.getByText(linkedHelp)).toBeInTheDocument();
});

it('preserves the specific public-space refusal as a single notification', async () => {
  refresh.mockRejectedValueOnce(
    new ApolloError({
      graphQLErrors: [{ message: 'restricted', extensions: { code: 'KNOWLEDGE_REFRESH_PUBLIC_SPACE_REQUIRED' } }],
    })
  );
  renderPage();
  await userEvent.click(screen.getByRole('button', { name: settings.vc.bodyOfKnowledge.refreshLabel }));
  expect(notify.mock.calls).toEqual([
    [common.apollo.errors.KNOWLEDGE_REFRESH_PUBLIC_SPACE_REQUIRED, 'error', undefined],
  ]);
  expect(screen.getByText(linkedHelp)).toBeInTheDocument();
});

it.each([
  ['expert', 'knowledge_base'],
  ['guidance', 'space'],
  ['guidance', 'none'],
])('preserves refresh without linked-space instructions for %s / %s', (engine, knowledgeKind) => {
  Object.assign(source, { engine, knowledgeKind });
  renderPage();
  expect(screen.queryByText(linkedHelp)).not.toBeInTheDocument();
  expect(screen.getByRole('button', { name: settings.vc.bodyOfKnowledge.refreshLabel })).toBeEnabled();
  expect(screen.getByRole('switch', { name: settings.vc.bodyOfKnowledge.privacyToggleLabel })).toBeInTheDocument();
});

it('keeps the existing disabled refresh UI without instructions when refresh is unavailable', () => {
  source.privileges = [];
  renderPage();
  expect(screen.queryByText(linkedHelp)).not.toBeInTheDocument();
  expect(screen.getByRole('button', { name: settings.vc.bodyOfKnowledge.refreshLabel })).toBeDisabled();
});

it('keeps external contributors without a knowledge card', () => {
  Object.assign(source, { engine: 'generic', knowledgeKind: 'none' });
  renderPage();
  expect(screen.queryByText(linkedHelp)).not.toBeInTheDocument();
  expect(screen.queryByText(settings.vc.bodyOfKnowledge.title)).not.toBeInTheDocument();
  expect(screen.getByText(settings.vc.externalConfig.title)).toBeInTheDocument();
});

it('shows Never for a manager with no successful refresh', () => {
  renderPage();
  expect(screen.getByText(settings.vc.bodyOfKnowledge.never)).toBeInTheDocument();
});
