import { act, renderHook } from '@testing-library/react';
import { describe, expect, it, vi } from 'vitest';

const notify = vi.hoisted(() => vi.fn());

vi.mock('react-i18next', () => ({ useTranslation: () => ({ t: (key: string) => key }) }));
vi.mock('@/core/ui/notifications/useNotification', () => ({ useNotification: () => notify }));
vi.mock('@/core/apollo/generated-v2/apollo-hooks', () => ({
  useV2VcOwnedKnowledgeQuery: () => ({ data: undefined, loading: false }),
}));

import useKnowledgeBase from './useKnowledgeBase';

describe('useKnowledgeBase', () => {
  it('keeps refresh visible and reports it as unavailable for now', () => {
    const { result } = renderHook(() => useKnowledgeBase({ id: 'vc-1' }));
    act(() => result.current.ingestKnowledge());
    expect(notify).toHaveBeenCalledWith('tabs.unavailable');
  });

  it('keeps the description edit open and reports the unavailable write', async () => {
    const { result } = renderHook(() => useKnowledgeBase({ id: 'vc-1' }));
    expect(await result.current.updateDescription()).toBe(false);
    expect(notify).toHaveBeenCalledWith('tabs.unavailable');
  });
});
