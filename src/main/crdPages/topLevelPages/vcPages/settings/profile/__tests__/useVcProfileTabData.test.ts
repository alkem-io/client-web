import { act, renderHook } from '@testing-library/react';
import { beforeEach, describe, expect, it, vi } from 'vitest';

const setLabels = vi.fn();
const refetch = vi.fn();
const original = {
  node: {
    entityType: 'virtual_contributor',
    id: 'vc-1',
    about: { displayName: 'Helper', tagline: 'Answers questions' },
    knowledgeDescription: null,
    keywords: [],
    links: [],
  },
  config: { storage: {}, visualConstraints: [] },
};

vi.mock('@/core/apollo/generated-v2/apollo-hooks', () => ({
  useV2VcProfileQuery: () => ({ data: original, loading: false, refetch }),
  useV2UpdateUserProfileMutation: () => [vi.fn()],
  useV2UserProfileUpsertLinkMutation: () => [vi.fn()],
  useV2UserProfileDeleteLinkMutation: () => [vi.fn()],
  useV2UserProfileSetLabelsMutation: () => [setLabels],
  useRequestVisualUploadMutation: () => [vi.fn()],
}));

vi.mock('@/core/ui/notifications/useNotification', () => ({ useNotification: () => vi.fn() }));

import { useVcProfileTabData } from '../useVcProfileTabData';

describe('useVcProfileTabData', () => {
  beforeEach(() => {
    setLabels.mockReset();
    refetch.mockReset();
  });

  it('saves the complete keywords label set on the VC and refreshes the form', async () => {
    refetch.mockResolvedValue({ data: { ...original, node: { ...original.node, keywords: ['research'] } } });
    const { result } = renderHook(() => useVcProfileTabData('vc-1'));
    act(() => result.current.onChange({ keywords: { tags: ['research'] } }));
    await act(async () => {
      expect(await result.current.unsaved.saveAll()).toBe(true);
    });
    expect(setLabels).toHaveBeenCalledWith({ variables: { entity: 'vc-1', name: 'keywords', values: ['research'] } });
    expect(result.current.values?.keywords.tags).toEqual(['research']);
  });

  it('puts the buffer back to the saved values and increments resetGeneration', () => {
    const { result } = renderHook(() => useVcProfileTabData('vc-1'));
    const before = result.current.resetGeneration;
    act(() => result.current.onChange({ tagline: 'Changed' }));
    act(() => result.current.unsaved.reset());
    expect(result.current.values?.tagline).toBe('Answers questions');
    expect(result.current.resetGeneration).toBe(before + 1);
  });
});
