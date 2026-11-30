import { fireEvent, render, screen } from '@testing-library/react';
import { MemoryRouter } from 'react-router-dom';
import { describe, expect, it, vi } from 'vitest';
import DashboardUnauthenticated from './DashboardUnauthenticated';

const explorer = vi.hoisted(() => ({ setSearchTerms: vi.fn(), setTypeFilter: vi.fn(), setMembershipFilter: vi.fn() }));

vi.mock('react-i18next', async importOriginal => ({
  ...(await importOriginal<typeof import('react-i18next')>()),
  useTranslation: () => ({ t: (key: string) => key, i18n: { language: 'en' } }),
}));
vi.mock('@/main/crdPages/spaces/useSpaceExplorer', () => ({
  default: () => ({
    spaces: [],
    loading: false,
    hasMore: false,
    fetchMore: vi.fn(async () => {}),
    notServed: false,
    authenticated: false,
    membershipFilter: 'all',
    searchTerms: [],
    loadingSearchResults: false,
    searchTotal: undefined,
    searchTotalType: 'all',
    ...explorer,
  }),
}));

describe('DashboardUnauthenticated', () => {
  it("keeps upstream's guest explorer search: the field is enabled and a term reaches the explorer's search", () => {
    render(
      <MemoryRouter>
        <DashboardUnauthenticated />
      </MemoryRouter>
    );
    const search = screen.getByPlaceholderText('spaces.searchPlaceholder');
    expect(search).toBeEnabled();
    fireEvent.change(search, { target: { value: 'water' } });
    fireEvent.keyDown(search, { key: 'Enter' });
    expect(explorer.setSearchTerms).toHaveBeenCalledWith(['water']);
  });
});
