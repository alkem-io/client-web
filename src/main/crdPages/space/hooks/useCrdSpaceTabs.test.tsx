import { renderHook } from '@testing-library/react';
import { describe, expect, it, vi } from 'vitest';
import { useSpacePageData } from '@/domain/space/hooks/useSpacePage';
import { useCrdSpaceTabs } from './useCrdSpaceTabs';

vi.mock('react-i18next', () => ({ useTranslation: () => ({ t: (key: string) => key }) }));
vi.mock('@/domain/space/context/useSpace', () => ({ useSpace: () => ({ permissions: { canUpdate: true } }) }));
vi.mock('@/domain/space/hooks/useSpacePage', async importOriginal => ({
  ...(await importOriginal<typeof import('@/domain/space/hooks/useSpacePage')>()),
  useSpacePageData: vi.fn(),
}));

const stage = (id: string, name: string, sortOrder: number, settings: unknown) => ({
  __typename: 'Stage' as const,
  id,
  name,
  description: id,
  sortOrder,
  settings,
});
const stages = [
  stage('latest', 'Custom', 3, { visible: true, sidebar: ['search', 'about'] }),
  stage('first', 'Dashboard', 1, { visible: false, sidebar: ['intent'] }),
  stage('next', 'Community', 2, null),
];
const showStages = (currentId: string) => {
  // The hook consumes only the stage fields of the cached document.
  vi.mocked(useSpacePageData).mockReturnValue({
    node: { __typename: 'Space', id: 'space', stages, currentStage: { __typename: 'Stage', id: currentId } },
  } as ReturnType<typeof useSpacePageData>);
};

describe('L0 tabs from the space stage document', () => {
  it('keeps original positions and sidebars, and selects the current visible stage', () => {
    showStages('latest');
    const { result } = renderHook(() => useCrdSpaceTabs({ spaceId: 'space' }));
    expect(result.current.tabs.map(({ index, label }) => [index, label])).toEqual([
      [1, 'tabs.community'],
      [2, 'Custom'],
    ]);
    expect(result.current.sectionCount).toBe(3);
    expect(result.current.defaultTabIndex).toBe(2);
    expect(result.current.stateSidebars).toEqual([['INTENT'], [], ['SEARCH', 'ABOUT']]);
  });

  it('selects the first visible stage when the current stage is hidden', () => {
    showStages('first');
    const { result } = renderHook(() => useCrdSpaceTabs({ spaceId: 'space' }));
    expect(result.current.defaultTabIndex).toBe(1);
  });
});
