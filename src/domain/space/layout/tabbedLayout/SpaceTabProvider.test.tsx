import { renderHook } from '@testing-library/react';
import { describe, expect, it, vi } from 'vitest';
import { useSpacePageData } from '@/domain/space/hooks/useSpacePage';
import useSpaceTabProvider from './SpaceTabProvider';

vi.mock('@/domain/space/context/useSpace', () => ({ useSpace: () => ({ space: { id: 'space' } }) }));
vi.mock('@/main/routing/urlResolver/useUrlResolver', () => ({ default: () => ({}) }));
vi.mock('@/domain/space/hooks/useSpacePage', async importOriginal => ({
  ...(await importOriginal<typeof import('@/domain/space/hooks/useSpacePage')>()),
  useSpacePageData: vi.fn(),
}));

const stage = (id: string, sortOrder: number, defaultTemplate: unknown) => ({
  __typename: 'Stage' as const,
  id,
  name: id,
  description: null,
  sortOrder,
  settings: null,
  defaultTemplate,
});

describe('useSpaceTabProvider', () => {
  it("carries each phase's default post template, which Add Post on that tab opens with", () => {
    vi.mocked(useSpacePageData).mockReturnValue({
      node: {
        __typename: 'Space',
        id: 'space',
        stages: [
          stage('second', 2, { __typename: 'Template', id: 'template-1', about: { displayName: 'Retro post' } }),
          stage('first', 1, null),
        ],
      },
    } as ReturnType<typeof useSpacePageData>);

    const first = renderHook(() => useSpaceTabProvider({ tabPosition: 0 })).result.current;
    expect(first.flowStateForNewCallouts?.defaultCalloutTemplate).toBeNull();

    const second = renderHook(() => useSpaceTabProvider({ tabPosition: 1 })).result.current;
    expect(second.flowStateForNewCallouts?.defaultCalloutTemplate).toEqual({
      id: 'template-1',
      profile: { displayName: 'Retro post' },
    });
  });
});
