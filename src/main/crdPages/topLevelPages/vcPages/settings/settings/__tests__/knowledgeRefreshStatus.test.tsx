import { type ApolloClient, ApolloProvider, type NormalizedCacheObject } from '@apollo/client';
import { act, cleanup, fireEvent, render, renderHook, screen } from '@testing-library/react';
import { format } from 'date-fns';
import { de } from 'date-fns/locale';
import i18next from 'i18next';
import type { PropsWithChildren } from 'react';
import { I18nextProvider } from 'react-i18next';
import { afterEach, beforeEach, expect, it, vi } from 'vitest';
import { createV2ApolloLifetime } from '@/core/apollo/v2/createV2ApolloClient';
import common from '@/crd/i18n/common/common.en.json';
import settingsDe from '@/crd/i18n/contributorSettings/contributorSettings.de.json';
import settings from '@/crd/i18n/contributorSettings/contributorSettings.en.json';
import space from '@/crd/i18n/space/space.en.json';
import { useAgentKnowledgeRefreshStatus } from '@/domain/community/virtualContributor/knowledgeBase/useAgentKnowledgeRefreshStatus';
import CrdVCSettingsTab from '../CrdVCSettingsTab';

const { source, notify } = vi.hoisted(() => ({
  source: {
    routeId: 'vc-1',
    actorId: 'vc-1',
    privileges: ['UPDATE'],
    engine: 'expert',
    knowledgeKind: 'space',
    loading: false,
  },
  notify: vi.fn(),
}));
vi.mock('@/main/routing/urlResolver/useUrlResolver', () => ({ default: () => ({ vcId: source.routeId }) }));
vi.mock('@/main/crdPages/markdown/useNativeMarkdownUpload', () => ({ useNativeMarkdownUpload: () => ({}) }));
vi.mock('@/crd/forms/markdown/MarkdownEditor', () => ({ MarkdownEditor: () => null }));
vi.mock('@/domain/community/userCurrent/useCurrentUserContext', () => ({
  useCurrentUserContext: () => ({ platformPrivilegeWrapper: undefined }),
}));
vi.mock('@/core/ui/notifications/useNotification', () => ({ useNotification: () => notify }));
vi.mock('graphql-ws', async importOriginal => ({
  ...(await importOriginal<typeof import('graphql-ws')>()),
  createClient: () => ({ subscribe: vi.fn(), dispose: vi.fn(), on: vi.fn() }),
}));
vi.mock('@/core/apollo/generated-v2/apollo-hooks', async importOriginal => ({
  ...(await importOriginal<typeof import('@/core/apollo/generated-v2/apollo-hooks')>()),
  useV2VcUpdateAgentMutation: () => [vi.fn()],
  useV2VcSetKnowledgeVisibilityMutation: () => [vi.fn()],
  useV2VcSavePromptGraphPolicyMutation: () => [vi.fn(), { loading: false }],
  useV2VcKnowledgeVisibilityQuery: () => ({ data: { node: { id: source.actorId, knowledgeContentsVisible: true } } }),
  useV2VcDiscoverySettingsQuery: () => ({
    loading: source.loading,
    data: {
      node: {
        id: source.actorId,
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

const previousSuccess = '2026-12-01T10:15:00Z';
const nextSuccess = '2026-12-15T11:30:00Z';
const extensions = { requestContext: { requester: 'manager', effective: 'manager', anonymous: false } };
const respond = (body: Record<string, unknown>) => Response.json({ ...body, extensions });
const statusResponse = (lastCompletedAt: string | null, inProgress: boolean) => ({
  data: { agentKnowledgeRefresh: { lastCompletedAt, inProgress, __typename: 'AgentKnowledgeRefreshResult' } },
});
const denied = {
  errors: [{ message: 'private detail', path: ['agentKnowledgeRefresh'], extensions: { code: 'FORBIDDEN' } }],
};
let client: ApolloClient<NormalizedCacheObject>;
const i18n = i18next.createInstance();
const fetchMock = vi.fn<(input: RequestInfo | URL, options?: RequestInit) => Promise<Response>>();
let status = statusResponse(null, false);
let mutationResponse: Record<string, unknown>;
const statusCalls = () =>
  fetchMock.mock.calls.filter(
    ([, options]) => JSON.parse(String(options?.body)).operationName === 'V2AgentKnowledgeRefresh'
  );
const mutationCalls = () =>
  fetchMock.mock.calls.filter(
    ([, options]) => JSON.parse(String(options?.body)).operationName === 'V2RefreshAgentKnowledge'
  );
const flush = async (ms = 0) => {
  await act(async () => {
    await vi.advanceTimersByTimeAsync(ms);
  });
};
const wrapper = ({ children }: PropsWithChildren) => (
  <I18nextProvider i18n={i18n}>
    <ApolloProvider client={client}>{children}</ApolloProvider>
  </I18nextProvider>
);
const renderPage = () => render(<CrdVCSettingsTab />, { wrapper });
const lastUpdated = () =>
  screen.getByText(i18n.t('vc.bodyOfKnowledge.lastUpdated', { ns: 'crd-contributorSettings' }), { exact: false });
const refreshButton = () => screen.getByRole('button', { name: settings.vc.bodyOfKnowledge.refreshLabel });
const checkButton = () => screen.getByRole('button', { name: settings.vc.bodyOfKnowledge.checkStatus });

beforeEach(async () => {
  vi.useFakeTimers();
  notify.mockReset();
  Object.assign(source, {
    routeId: 'vc-1',
    actorId: 'vc-1',
    privileges: ['UPDATE'],
    engine: 'expert',
    knowledgeKind: 'space',
    loading: false,
  });
  status = statusResponse(null, false);
  mutationResponse = { data: { refreshAgentKnowledge: { id: 'vc-1', __typename: 'Agent' } } };
  fetchMock.mockReset();
  fetchMock.mockImplementation(async (_input, options) => {
    const operation = JSON.parse(String(options?.body));
    if (operation.operationName === 'V2AgentKnowledgeRefresh') return respond(status);
    if (operation.operationName === 'V2RefreshAgentKnowledge') return respond(mutationResponse);
    throw new Error(`Unexpected operation ${operation.operationName}`);
  });
  vi.stubGlobal('fetch', fetchMock);
  client = createV2ApolloLifetime('/api/private/graphql').getSnapshot().client;
  await i18n.init({
    lng: 'en',
    fallbackLng: 'en',
    defaultNS: 'crd-common',
    resources: {
      en: { 'crd-common': common, 'crd-contributorSettings': settings, 'crd-space': space },
      de: { 'crd-contributorSettings': settingsDe },
    },
    interpolation: { escapeValue: false },
  });
});
afterEach(() => {
  cleanup();
  client.stop();
  vi.unstubAllGlobals();
  vi.useRealTimers();
});

it('reads first refresh status, rechecks queue admission, polls to completion, and allows a second refresh', async () => {
  renderPage();
  expect(lastUpdated()).toHaveTextContent(space.tabs.unavailable);
  expect(refreshButton()).toBeDisabled();
  await flush();
  expect(lastUpdated()).toHaveTextContent(settings.vc.bodyOfKnowledge.never);
  expect(statusCalls()).toHaveLength(1);
  expect(mutationCalls()).toHaveLength(0);
  status = statusResponse(null, true);
  const refresh = refreshButton();
  fireEvent.click(refresh);
  fireEvent.click(refresh);
  await flush();
  expect(mutationCalls()).toHaveLength(1);
  expect(statusCalls()).toHaveLength(2);
  expect(screen.getByRole('status')).toHaveTextContent('Refresh in progress');
  expect(lastUpdated()).toHaveTextContent(settings.vc.bodyOfKnowledge.never);
  expect(refreshButton()).toBeDisabled();
  expect(screen.queryByText(settings.shared.saving)).not.toBeInTheDocument();
  expect(notify.mock.calls).toEqual([[settings.vc.bodyOfKnowledge.refreshQueued, 'success']]);
  status = statusResponse(nextSuccess, false);
  await flush(10_000);
  expect(lastUpdated()).toHaveTextContent(format(new Date(nextSuccess), 'PPpp'));
  expect(screen.queryByRole('status')).not.toBeInTheDocument();
  expect(refreshButton()).toBeEnabled();
  await flush(60_000);
  expect(statusCalls()).toHaveLength(3);
  status = statusResponse(nextSuccess, true);
  fireEvent.click(refreshButton());
  await flush();
  expect(mutationCalls()).toHaveLength(2);
  expect(screen.getByRole('status')).toHaveTextContent('Refresh in progress');
  expect(lastUpdated()).toHaveTextContent(format(new Date(nextSuccess), 'PPpp'));
  expect(notify).toHaveBeenCalledTimes(2);
});

it('keeps the previous success after a failed later job, localizes the time, and never toasts on status reads', async () => {
  status = statusResponse(previousSuccess, true);
  await i18n.changeLanguage('de');
  renderPage();
  await flush();
  expect(screen.getByRole('status')).toHaveTextContent(settingsDe.vc.bodyOfKnowledge.refreshInProgress);
  expect(lastUpdated()).toHaveTextContent(format(new Date(previousSuccess), 'PPpp', { locale: de }));
  status = statusResponse(previousSuccess, false);
  await flush(10_000);
  expect(lastUpdated()).toHaveTextContent(format(new Date(previousSuccess), 'PPpp', { locale: de }));
  expect(screen.queryByRole('status')).not.toBeInTheDocument();
  expect(notify).not.toHaveBeenCalled();
});

it.each(['FORBIDDEN', 'network'])('clears private status and stops silently on a %s status error', async error => {
  status = statusResponse(previousSuccess, true);
  renderPage();
  await flush();
  if (error === 'network')
    fetchMock.mockRejectedValueOnce(Object.assign(new Error('Failed to fetch'), { name: 'AbortError' }));
  else fetchMock.mockResolvedValueOnce(respond(denied));
  await flush(10_000);
  expect(lastUpdated()).toHaveTextContent(space.tabs.unavailable);
  expect(screen.queryByRole('status')).not.toBeInTheDocument();
  await flush(120_000);
  expect(statusCalls()).toHaveLength(2);
  expect(notify).not.toHaveBeenCalled();
  status = statusResponse(previousSuccess, false);
  fireEvent.click(checkButton());
  await flush();
  expect(lastUpdated()).toHaveTextContent(format(new Date(previousSuccess), 'PPpp'));
  expect(mutationCalls()).toHaveLength(0);
});

it.each(['KNOWLEDGE_REFRESH_PUBLIC_SPACE_REQUIRED', 'network'])(
  'reports %s mutation failure once without a queue notice or status recheck',
  async code => {
    renderPage();
    await flush();
    if (code === 'network') fetchMock.mockRejectedValueOnce(new Error('Failed to fetch'));
    else
      mutationResponse = {
        errors: [{ message: 'private detail', path: ['refreshAgentKnowledge'], extensions: { code } }],
      };
    fireEvent.click(refreshButton());
    await flush();
    expect(notify.mock.calls).toEqual(
      code === 'network'
        ? [[common.apollo.errors.network.generic, 'error']]
        : [[common.apollo.errors.KNOWLEDGE_REFRESH_PUBLIC_SPACE_REQUIRED, 'error', undefined]]
    );
    expect(statusCalls()).toHaveLength(1);
    expect(refreshButton()).toBeEnabled();
    expect(lastUpdated()).toHaveTextContent(settings.vc.bodyOfKnowledge.never);
  }
);

it('bounds polling to two minutes and lets a manager check again without queueing', async () => {
  status = statusResponse(previousSuccess, true);
  renderPage();
  await flush();
  await flush(120_000);
  expect(statusCalls()).toHaveLength(13);
  await flush(300_000);
  expect(statusCalls()).toHaveLength(13);
  expect(refreshButton()).toBeDisabled();
  expect(checkButton()).toBeEnabled();
  status = statusResponse(nextSuccess, false);
  fireEvent.click(checkButton());
  await flush();
  expect(statusCalls()).toHaveLength(14);
  expect(refreshButton()).toBeEnabled();
  expect(mutationCalls()).toHaveLength(0);
});

it.each(['permission', 'actor', 'card', 'loading'])(
  'does not read private status without a current authorized %s',
  async change => {
    if (change === 'permission') source.privileges = ['READ'];
    if (change === 'actor') source.actorId = 'vc-old';
    if (change === 'card') Object.assign(source, { engine: 'generic', knowledgeKind: 'none' });
    if (change === 'loading') source.loading = true;
    renderPage();
    await flush();
    expect(statusCalls()).toHaveLength(0);
    expect(mutationCalls()).toHaveLength(0);
  }
);

it.each(['permission', 'route', 'card', 'unmount'])(
  'hides private status immediately and stops polling after %s changes',
  async change => {
    status = statusResponse(previousSuccess, true);
    const page = renderPage();
    await flush();
    expect(screen.getByRole('status')).toBeInTheDocument();
    if (change === 'permission') source.privileges = [];
    if (change === 'route') source.routeId = 'vc-2';
    if (change === 'card') Object.assign(source, { engine: 'generic', knowledgeKind: 'none' });
    if (change === 'unmount') page.unmount();
    else page.rerender(<CrdVCSettingsTab />);
    expect(screen.queryByText(format(new Date(previousSuccess), 'PPpp'))).not.toBeInTheDocument();
    expect(screen.queryByRole('status')).not.toBeInTheDocument();
    await flush(120_000);
    expect(statusCalls()).toHaveLength(1);
    expect(notify).not.toHaveBeenCalled();
  }
);

it('ignores a stale status response across an actor switch, and fetches fresh data when returning', async () => {
  let finish!: (response: Response) => void;
  fetchMock.mockImplementationOnce(
    () =>
      new Promise(resolve => {
        finish = resolve;
      })
  );
  const hook = renderHook(({ id }) => useAgentKnowledgeRefreshStatus(id, true), {
    initialProps: { id: 'vc-1' },
    wrapper,
  });
  await flush();
  hook.rerender({ id: 'vc-2' });
  expect(hook.result.current.lastUpdatedUnavailable).toBe(true);
  await flush();
  expect(hook.result.current.lastUpdatedUnavailable).toBe(false);
  expect(hook.result.current.lastUpdatedIso).toBeUndefined();
  await act(async () => {
    finish(respond(statusResponse(previousSuccess, true)));
  });
  await flush(10_000);
  expect(hook.result.current.lastUpdatedIso).toBeUndefined();
  expect(hook.result.current.refreshInProgress).toBe(false);
  expect(statusCalls()).toHaveLength(2);
  hook.rerender({ id: 'vc-1' });
  expect(hook.result.current.lastUpdatedUnavailable).toBe(true);
  await flush();
  expect(statusCalls()).toHaveLength(3);
  expect(hook.result.current.lastUpdatedIso).toBeUndefined();
});

it('does not reuse an in-flight authorized response after permission is lost and regained', async () => {
  let finish!: (response: Response) => void;
  fetchMock.mockImplementationOnce(
    () =>
      new Promise(resolve => {
        finish = resolve;
      })
  );
  const hook = renderHook(({ enabled }) => useAgentKnowledgeRefreshStatus('vc-1', enabled), {
    initialProps: { enabled: true },
    wrapper,
  });
  await flush();
  hook.rerender({ enabled: false });
  expect(hook.result.current.lastUpdatedUnavailable).toBe(true);
  hook.rerender({ enabled: true });
  await flush();
  expect(statusCalls()).toHaveLength(2);
  await act(async () => {
    finish(respond(statusResponse(previousSuccess, true)));
  });
  await flush();
  expect(hook.result.current.lastUpdatedIso).toBeUndefined();
  expect(hook.result.current.refreshInProgress).toBe(false);
  expect(hook.result.current.lastUpdatedUnavailable).toBe(false);
});

it('bounds native network retries without polling or notifications', async () => {
  fetchMock.mockRejectedValue(new Error('Failed to fetch'));
  renderPage();
  await flush(30_000);
  expect(lastUpdated()).toHaveTextContent(space.tabs.unavailable);
  expect(statusCalls()).toHaveLength(5);
  expect(checkButton()).toBeEnabled();
  await flush(120_000);
  expect(statusCalls()).toHaveLength(5);
  expect(notify).not.toHaveBeenCalled();
});

it('shows queue submission separately and ignores its late acceptance after a route change', async () => {
  const page = renderPage();
  await flush();
  let finish!: (response: Response) => void;
  fetchMock.mockImplementationOnce(
    () =>
      new Promise(resolve => {
        finish = resolve;
      })
  );
  fireEvent.click(refreshButton());
  const submitting = screen.getByRole('button', { name: settings.vc.bodyOfKnowledge.refreshSubmitting });
  expect(submitting).toBeDisabled();
  expect(screen.queryByRole('status')).not.toBeInTheDocument();
  expect(lastUpdated()).toHaveTextContent(settings.vc.bodyOfKnowledge.never);
  fireEvent.click(submitting);
  Object.assign(source, { routeId: 'vc-2', actorId: 'vc-2' });
  page.rerender(<CrdVCSettingsTab />);
  await flush();
  expect(refreshButton()).toBeEnabled();
  const before = statusCalls().length;
  await act(async () => {
    finish(respond(mutationResponse));
  });
  await flush(120_000);
  expect(statusCalls()).toHaveLength(before);
  expect(mutationCalls()).toHaveLength(1);
  expect(notify.mock.calls).toEqual([[settings.vc.bodyOfKnowledge.refreshQueued, 'success']]);
  expect(lastUpdated()).toHaveTextContent(settings.vc.bodyOfKnowledge.never);
});

it.each(['permission', 'unmount'])(
  'aborts an in-flight status read on %s and ignores its late result',
  async change => {
    let finish!: (response: Response) => void;
    fetchMock.mockImplementationOnce(
      () =>
        new Promise(resolve => {
          finish = resolve;
        })
    );
    const hook = renderHook(({ enabled }) => useAgentKnowledgeRefreshStatus('vc-1', enabled), {
      initialProps: { enabled: true },
      wrapper,
    });
    await flush();
    const signal = fetchMock.mock.calls[0][1]?.signal;
    expect(signal?.aborted).toBe(false);
    if (change === 'permission') hook.rerender({ enabled: false });
    else hook.unmount();
    expect(signal?.aborted).toBe(true);
    await act(async () => {
      finish(respond(statusResponse(previousSuccess, true)));
    });
    await flush(120_000);
    expect(statusCalls()).toHaveLength(1);
    expect(hook.result.current.lastUpdatedIso).toBeUndefined();
    expect(notify).not.toHaveBeenCalled();
  }
);

it('keeps simultaneous queue requests on their own contributors', async () => {
  const page = renderPage();
  await flush();
  let finishFirst!: (response: Response) => void;
  let finishSecond!: (response: Response) => void;
  fetchMock.mockImplementationOnce(
    () =>
      new Promise(resolve => {
        finishFirst = resolve;
      })
  );
  fireEvent.click(refreshButton());
  Object.assign(source, { routeId: 'vc-2', actorId: 'vc-2' });
  page.rerender(<CrdVCSettingsTab />);
  await flush();
  fetchMock.mockImplementationOnce(
    () =>
      new Promise(resolve => {
        finishSecond = resolve;
      })
  );
  fireEvent.click(refreshButton());
  await act(async () => {
    finishFirst(respond(mutationResponse));
  });
  await flush();
  expect(screen.getByRole('button', { name: settings.vc.bodyOfKnowledge.refreshSubmitting })).toBeDisabled();
  expect(statusCalls()).toHaveLength(2);
  status = statusResponse(null, true);
  await act(async () => {
    finishSecond(respond({ data: { refreshAgentKnowledge: { id: 'vc-2', __typename: 'Agent' } } }));
  });
  await flush();
  expect(screen.getByRole('status')).toHaveTextContent('Refresh in progress');
  expect(JSON.parse(String(statusCalls()[2][1]?.body)).variables).toEqual({ id: 'vc-2' });
  expect(mutationCalls()).toHaveLength(2);
  expect(notify.mock.calls).toEqual([
    [settings.vc.bodyOfKnowledge.refreshQueued, 'success'],
    [settings.vc.bodyOfKnowledge.refreshQueued, 'success'],
  ]);
});

it('keeps global pull-to-refresh from re-reading manager status after permission is lost', async () => {
  status = statusResponse(previousSuccess, false);
  const page = renderPage();
  await flush();
  source.privileges = [];
  page.rerender(<CrdVCSettingsTab />);
  await act(async () => {
    await client.refetchQueries({ include: 'active' });
  });
  await flush();
  expect(statusCalls()).toHaveLength(1);
  expect(lastUpdated()).toHaveTextContent(space.tabs.unavailable);
  expect(notify).not.toHaveBeenCalled();
});

it('requires a fresh status after manager permission is restored', async () => {
  status = statusResponse(previousSuccess, false);
  const page = renderPage();
  await flush();
  expect(lastUpdated()).toHaveTextContent(format(new Date(previousSuccess), 'PPpp'));
  source.privileges = [];
  page.rerender(<CrdVCSettingsTab />);
  expect(lastUpdated()).toHaveTextContent(space.tabs.unavailable);
  let finish!: (response: Response) => void;
  fetchMock.mockImplementationOnce(
    () =>
      new Promise(resolve => {
        finish = resolve;
      })
  );
  source.privileges = ['UPDATE'];
  page.rerender(<CrdVCSettingsTab />);
  expect(lastUpdated()).toHaveTextContent(space.tabs.unavailable);
  expect(refreshButton()).toBeDisabled();
  await act(async () => {
    finish(respond(denied));
  });
  await flush();
  expect(lastUpdated()).toHaveTextContent(space.tabs.unavailable);
  expect(screen.queryByText(format(new Date(previousSuccess), 'PPpp'))).not.toBeInTheDocument();
  expect(statusCalls()).toHaveLength(2);
  expect(notify).not.toHaveBeenCalled();
});

it('keeps the last status on screen while a poll is in flight', async () => {
  status = statusResponse(previousSuccess, true);
  renderPage();
  await flush();
  let finish!: (response: Response) => void;
  fetchMock.mockImplementationOnce(
    () =>
      new Promise(resolve => {
        finish = resolve;
      })
  );
  await flush(10_000);
  expect(statusCalls()).toHaveLength(2);
  expect(screen.getByRole('status')).toHaveTextContent(settings.vc.bodyOfKnowledge.refreshInProgress);
  expect(lastUpdated()).toHaveTextContent(format(new Date(previousSuccess), 'PPpp'));
  await act(async () => {
    finish(respond(statusResponse(nextSuccess, false)));
  });
  await flush();
  expect(lastUpdated()).toHaveTextContent(format(new Date(nextSuccess), 'PPpp'));
  expect(screen.queryByRole('status')).not.toBeInTheDocument();
});

it('keeps a refused status cleared while the manager checks again', async () => {
  status = statusResponse(previousSuccess, true);
  renderPage();
  await flush();
  fetchMock.mockResolvedValueOnce(respond(denied));
  await flush(10_000);
  expect(lastUpdated()).toHaveTextContent(space.tabs.unavailable);
  let finish!: (response: Response) => void;
  fetchMock.mockImplementationOnce(
    () =>
      new Promise(resolve => {
        finish = resolve;
      })
  );
  fireEvent.click(checkButton());
  await flush();
  expect(statusCalls()).toHaveLength(3);
  expect(lastUpdated()).toHaveTextContent(space.tabs.unavailable);
  expect(screen.queryByRole('status')).not.toBeInTheDocument();
  await act(async () => {
    finish(respond(statusResponse(previousSuccess, false)));
  });
  await flush();
  expect(lastUpdated()).toHaveTextContent(format(new Date(previousSuccess), 'PPpp'));
});

it('rechecks the contributor on screen when its queue acceptance arrives after leaving and returning', async () => {
  const page = renderPage();
  await flush();
  let finish!: (response: Response) => void;
  fetchMock.mockImplementationOnce(
    () =>
      new Promise(resolve => {
        finish = resolve;
      })
  );
  fireEvent.click(refreshButton());
  Object.assign(source, { routeId: 'vc-2', actorId: 'vc-2' });
  page.rerender(<CrdVCSettingsTab />);
  await flush();
  Object.assign(source, { routeId: 'vc-1', actorId: 'vc-1' });
  page.rerender(<CrdVCSettingsTab />);
  await flush();
  expect(screen.getByRole('button', { name: settings.vc.bodyOfKnowledge.refreshSubmitting })).toBeDisabled();
  expect(screen.queryByRole('status')).not.toBeInTheDocument();
  const before = statusCalls().length;
  status = statusResponse(null, true);
  await act(async () => {
    finish(respond(mutationResponse));
  });
  await flush();
  expect(statusCalls()).toHaveLength(before + 1);
  expect(JSON.parse(String(statusCalls()[before][1]?.body)).variables).toEqual({ id: 'vc-1' });
  expect(screen.getByRole('status')).toHaveTextContent(settings.vc.bodyOfKnowledge.refreshInProgress);
  expect(refreshButton()).toBeDisabled();
});
