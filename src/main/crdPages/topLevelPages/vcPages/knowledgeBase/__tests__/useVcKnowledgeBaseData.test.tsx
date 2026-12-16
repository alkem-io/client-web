import { act, fireEvent, render, renderHook, screen } from '@testing-library/react';
import { format } from 'date-fns';
import { beforeEach, describe, expect, it, vi } from 'vitest';
import { VCKnowledgeBaseView } from '@/crd/components/virtualContributor/knowledgeBase/VCKnowledgeBaseView';

const { source, refresh, refetchStatus, statusQuery } = vi.hoisted(() => ({
  source: {
    agentPrivileges: ['UPDATE'],
    status: { lastCompletedAt: '2026-12-01T10:15:00Z' as string | null, inProgress: false },
  },
  refresh: vi.fn(async (_options: unknown) => ({})),
  refetchStatus: vi.fn(async () => ({})),
  statusQuery: vi.fn(),
}));

vi.mock('react-i18next', () => ({
  useTranslation: () => ({ t: (key: string) => key, i18n: { language: 'en' } }),
}));
vi.mock('@/core/ui/notifications/useNotification', () => ({ useNotification: () => vi.fn() }));
vi.mock('@/core/apollo/hooks/useApolloErrorHandler', () => ({ useApolloErrorHandler: () => vi.fn() }));
vi.mock('@/main/routing/urlResolver/useUrlResolver', () => ({ default: () => ({ vcId: 'vc-1' }) }));
vi.mock('@/main/crdPages/space/hooks/useCrdCalloutList', () => ({
  useSpaceFeed: () => ({ posts: [], loading: false }),
}));
vi.mock('@/core/apollo/generated-v2/apollo-hooks', () => ({
  useV2VcOwnedKnowledgeQuery: () => ({
    loading: false,
    data: {
      node: { id: 'vc-1', can: { privileges: source.agentPrivileges } },
      subtree: {
        edges: [{ node: { id: 'kb-1', entityType: 'knowledge_base', privileges: ['READ'], about: {} } }],
      },
    },
  }),
  useV2RefreshAgentKnowledgeMutation: () => [refresh, { loading: false }],
  useV2AgentKnowledgeRefreshQuery: (options: { skip: boolean }) => {
    statusQuery(options);
    return {
      loading: false,
      error: undefined,
      data: options.skip ? undefined : { agentKnowledgeRefresh: source.status },
      refetch: refetchStatus,
    };
  },
  useV2VcIdentityQuery: () => ({ data: undefined }),
}));

import { useVcKnowledgeBaseData } from '../useVcKnowledgeBaseData';

const renderData = () => renderHook(() => useVcKnowledgeBaseData());

const renderView = (viewProps: ReturnType<typeof useVcKnowledgeBaseData>['viewProps']) =>
  render(<VCKnowledgeBaseView {...viewProps} calloutsSlot={null} />);

describe('useVcKnowledgeBaseData — refresh status', () => {
  beforeEach(() => {
    vi.clearAllMocks();
    source.agentPrivileges = ['UPDATE'];
    source.status = { lastCompletedAt: '2026-12-01T10:15:00Z', inProgress: false };
  });

  it('shows a manager the last successful refresh from the status read', () => {
    const { result } = renderData();
    expect(statusQuery).toHaveBeenCalledWith(expect.objectContaining({ variables: { id: 'vc-1' }, skip: false }));
    expect(result.current.viewProps.refresh).toMatchObject({
      canRefresh: true,
      lastUpdatedValue: format(new Date('2026-12-01T10:15:00Z'), 'PPpp'),
      refreshInProgress: false,
    });
    renderView(result.current.viewProps);
    expect(screen.getByText(format(new Date('2026-12-01T10:15:00Z'), 'PPpp'), { exact: false })).toBeInTheDocument();
    expect(screen.queryByText('tabs.unavailable', { exact: false })).not.toBeInTheDocument();
  });

  it('keeps the last success on screen while a refresh runs, and blocks another', () => {
    source.status = { lastCompletedAt: '2026-12-01T10:15:00Z', inProgress: true };
    const { result } = renderData();
    expect(result.current.viewProps.refresh).toMatchObject({
      lastUpdatedValue: format(new Date('2026-12-01T10:15:00Z'), 'PPpp'),
      refreshInProgress: true,
    });
    renderView(result.current.viewProps);
    expect(screen.getByRole('status')).toHaveTextContent('knowledgeBase.refreshInProgress');
    expect(screen.getByRole('button', { name: 'knowledgeBase.refresh' })).toBeDisabled();
  });

  it('reads the status again on request while a refresh runs, so a job that outlasts the polling can be seen to finish', () => {
    source.status = { lastCompletedAt: '2026-12-01T10:15:00Z', inProgress: true };
    const { result } = renderData();
    renderView(result.current.viewProps);
    fireEvent.click(screen.getByRole('button', { name: 'knowledgeBase.checkStatus' }));
    expect(refetchStatus).toHaveBeenCalledTimes(1);
    expect(refresh).not.toHaveBeenCalled();
  });

  it('offers no status check when no refresh is running', () => {
    const { result } = renderData();
    renderView(result.current.viewProps);
    expect(screen.queryByRole('button', { name: 'knowledgeBase.checkStatus' })).not.toBeInTheDocument();
  });

  it('says never for a manager whose knowledge was never refreshed', () => {
    source.status = { lastCompletedAt: null, inProgress: false };
    const { result } = renderData();
    expect(result.current.viewProps.refresh.lastUpdatedValue).toBeUndefined();
    renderView(result.current.viewProps);
    expect(screen.getByText('knowledgeBase.never', { exact: false })).toBeInTheDocument();
  });

  it('rechecks the status after its own refresh is queued', async () => {
    const { result } = renderData();
    await act(async () => {
      result.current.viewProps.refresh.onRefresh();
    });
    expect(refresh).toHaveBeenCalledWith({ variables: { id: 'vc-1' } });
    expect(refetchStatus).toHaveBeenCalledTimes(1);
  });

  it('shows a viewer who is not a manager no status and reads none', () => {
    source.agentPrivileges = ['READ'];
    const { result } = renderData();
    expect(statusQuery).toHaveBeenCalledWith(expect.objectContaining({ skip: true }));
    expect(result.current.viewProps.refresh.canRefresh).toBe(false);
    renderView(result.current.viewProps);
    expect(screen.queryByText('knowledgeBase.lastUpdated', { exact: false })).not.toBeInTheDocument();
    expect(screen.queryByText('tabs.unavailable', { exact: false })).not.toBeInTheDocument();
    expect(screen.queryByRole('status')).not.toBeInTheDocument();
  });
});
