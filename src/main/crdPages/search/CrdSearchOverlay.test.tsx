import { act, render } from '@testing-library/react';
import { beforeEach, expect, it, vi } from 'vitest';
import { NOT_AVAILABLE_YET_KEY } from '@/core/apollo/hooks/nativeErrorWording';
import type { SearchOverlayProps } from '@/crd/components/search/SearchOverlay';
import { CrdSearchOverlay } from './CrdSearchOverlay';

const { overlay, searchContext, resolver, spaceShell, legacySearch } = vi.hoisted(() => ({
  overlay: vi.fn(),
  searchContext: vi.fn(),
  resolver: vi.fn(),
  spaceShell: vi.fn(),
  legacySearch: vi.fn(),
}));

vi.mock('react-i18next', () => ({ useTranslation: () => ({ t: (key: string) => key }) }));
vi.mock('../../search/SearchContext', () => ({ useSearch: searchContext }));
vi.mock('@/main/routing/urlResolver/useUrlResolver', () => ({ default: resolver }));
vi.mock('@/core/apollo/generated-v2/apollo-hooks', () => ({ useSpacePageShellQuery: spaceShell }));
vi.mock('@/core/apollo/generated/apollo-hooks', () => ({ useSearchQuery: legacySearch }));
vi.mock('@/crd/components/search/SearchOverlay', () => ({
  SearchOverlay: (props: SearchOverlayProps) => {
    overlay(props);
    return null;
  },
}));

const closeSearch = vi.fn();
const clearInitialQuery = vi.fn();
const props = () => overlay.mock.lastCall?.[0] as SearchOverlayProps;

beforeEach(() => {
  vi.clearAllMocks();
  resolver.mockReturnValue({});
  spaceShell.mockReturnValue({ loading: false });
  searchContext.mockReturnValue({ isOpen: true, closeSearch, clearInitialQuery });
});

it('keeps the overlay and its term input available to open, with the full search visibly unavailable', () => {
  render(<CrdSearchOverlay />);
  expect(props()).toMatchObject({
    isOpen: true,
    onClose: closeSearch,
    state: 'unavailable',
    unavailableMessage: NOT_AVAILABLE_YET_KEY,
    categories: [],
  });

  act(() => props().onTagAdd('climate'));
  expect(props()).toMatchObject({ state: 'unavailable', tags: ['climate'] });
  expect(legacySearch).not.toHaveBeenCalled();
  expect(spaceShell).toHaveBeenLastCalledWith({ variables: { id: '' }, skip: true });
});

it('preserves the opened term and the native Space scope selector', () => {
  searchContext.mockReturnValue({ isOpen: true, initialQuery: 'climate', closeSearch, clearInitialQuery });
  resolver.mockReturnValue({ levelZeroSpaceId: 'space' });
  spaceShell.mockReturnValue({
    data: { node: { id: 'space', entityType: 'space', about: { displayName: 'Climate' } } },
  });

  render(<CrdSearchOverlay />);
  expect(clearInitialQuery).toHaveBeenCalledOnce();
  expect(props()).toMatchObject({ tags: ['climate'], scope: { currentSpaceName: 'Climate', activeScope: 'Climate' } });
  act(() => props().onScopeChange?.('all'));
  expect(props().scope?.activeScope).toBe('all');
});
