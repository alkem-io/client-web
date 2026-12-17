import { act, renderHook } from '@testing-library/react';
import { describe, expect, it, vi } from 'vitest';

const { notify, refresh, persona, handleError } = vi.hoisted(() => ({
  notify: vi.fn(),
  refresh: vi.fn(async (_options: unknown) => ({})),
  persona: { can: { privileges: ['UPDATE'] } },
  handleError: vi.fn(),
}));

vi.mock('react-i18next', () => ({ useTranslation: () => ({ t: (key: string) => key }) }));
vi.mock('@/core/ui/notifications/useNotification', () => ({ useNotification: () => notify }));
vi.mock('@/core/apollo/generated-v2/apollo-hooks', () => ({
  useV2VcOwnedKnowledgeQuery: () => ({ data: { node: persona }, loading: false }),
  useV2RefreshAgentKnowledgeMutation: () => [refresh, { loading: false }],
}));

vi.mock('@/core/apollo/hooks/useApolloErrorHandler', () => ({ useApolloErrorHandler: () => handleError }));

import useKnowledgeBase from './useKnowledgeBase';

describe('useKnowledgeBase', () => {
  it('admits a manager refresh and confirms queuing, not completion', async () => {
    const { result } = renderHook(() => useKnowledgeBase({ id: 'vc-1' }));
    await act(async () => {
      await result.current.ingestKnowledge();
    });
    expect(refresh).toHaveBeenCalledWith({ variables: { id: 'vc-1' } });
    expect(notify).toHaveBeenCalledWith('vc.bodyOfKnowledge.refreshQueued', 'success');
  });

  it('keeps the description edit open and reports the unavailable write', async () => {
    const { result } = renderHook(() => useKnowledgeBase({ id: 'vc-1' }));
    expect(await result.current.updateDescription()).toBe(false);
    expect(notify).toHaveBeenCalledWith('tabs.unavailable');
  });
});

it('does not expose refresh to a reader without agent management access', async () => {
  persona.can.privileges = ['READ'];
  refresh.mockClear();
  try {
    const { result } = renderHook(() => useKnowledgeBase({ id: 'vc-1' }));
    expect(result.current.canRefresh).toBe(false);
    await act(async () => {
      await result.current.ingestKnowledge();
    });
    expect(refresh).not.toHaveBeenCalled();
  } finally {
    persona.can.privileges = ['UPDATE'];
  }
});

it('reports refresh rejection without a queued notification', async () => {
  notify.mockClear();
  const error = new Error('Queue unavailable');
  refresh.mockRejectedValueOnce(error);
  const { result } = renderHook(() => useKnowledgeBase({ id: 'vc-1' }));
  await act(async () => {
    await result.current.ingestKnowledge();
  });
  expect(handleError).toHaveBeenCalledWith(error);
  expect(notify).not.toHaveBeenCalled();
});
