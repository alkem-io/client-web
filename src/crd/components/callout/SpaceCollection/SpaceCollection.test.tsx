import { render, screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { describe, expect, test, vi } from 'vitest';
import type { SpaceCardData } from '@/crd/components/space/SpaceCard';
import { SpaceCollection } from './SpaceCollection';

// The reused SpaceSubspacesList (+ its children) resolve strings via
// useTranslation('crd-space'); echo the key so search/empty-state UI is testable.
vi.mock('react-i18next', () => ({
  useTranslation: () => ({
    t: (key: string, opts?: Record<string, unknown>) => (opts ? `${key}:${JSON.stringify(opts)}` : key),
  }),
}));

function card(id: string, name: string): SpaceCardData {
  return {
    id,
    name,
    description: '',
    initials: name.slice(0, 2),
    avatarColor: '#000000',
    isPrivate: false,
    tags: [],
    leads: [],
    href: `/s/${id}`,
  };
}

describe('SpaceCollection', () => {
  test('renders each subspace as a card (reuses SpaceCard, unchanged)', () => {
    render(<SpaceCollection subspaces={[card('a', 'Alpha'), card('b', 'Beta')]} />);

    expect(screen.getByText('Alpha')).toBeInTheDocument();
    expect(screen.getByText('Beta')).toBeInTheDocument();
  });

  test('filters cards on name search (client-side, over the fetched set)', async () => {
    const user = userEvent.setup();
    render(<SpaceCollection subspaces={[card('a', 'Alpha'), card('b', 'Beta')]} />);

    const search = screen.getByRole('searchbox');
    await user.type(search, 'Alph');

    expect(screen.getByText('Alpha')).toBeInTheDocument();
    expect(screen.queryByText('Beta')).not.toBeInTheDocument();
  });

  test('shows an empty state (not an error) when there are no subspaces', () => {
    render(<SpaceCollection subspaces={[]} />);

    // No filter is active, so the list says there are none yet (`subspaces.empty.none*`).
    expect(screen.getByText('subspaces.empty.noneTitle')).toBeInTheDocument();
  });

  test('invokes onSubspaceClick when a card is activated', async () => {
    const user = userEvent.setup();
    const onSubspaceClick = vi.fn();
    render(<SpaceCollection subspaces={[card('a', 'Alpha')]} onSubspaceClick={onSubspaceClick} />);

    await user.click(screen.getByText('Alpha'));

    expect(onSubspaceClick).toHaveBeenCalledWith(expect.objectContaining({ id: 'a' }));
  });

  // ─── AC6 — the hidden-spaces notice (feature 084) ───────────────────────
  test('hasHiddenSpaces renders the notice alongside the cards', () => {
    render(<SpaceCollection subspaces={[card('a', 'Alpha')]} hasHiddenSpaces={true} />);

    expect(screen.getByText('callout.spacesHidden')).toBeInTheDocument();
    expect(screen.getByText('Alpha')).toBeInTheDocument();
  });

  test('hasHiddenSpaces renders the notice alongside the empty state (US2-AS3)', () => {
    render(<SpaceCollection subspaces={[]} hasHiddenSpaces={true} />);

    expect(screen.getByText('subspaces.empty.noneTitle')).toBeInTheDocument();
    expect(screen.getByText('callout.spacesHidden')).toBeInTheDocument();
  });

  test('no notice when the flag is false — AUTO mode and the unwithheld case', () => {
    render(<SpaceCollection subspaces={[card('a', 'Alpha')]} />);

    expect(screen.queryByText('callout.spacesHidden')).not.toBeInTheDocument();
  });

  test('no notice while loading', () => {
    render(<SpaceCollection subspaces={[]} loading={true} hasHiddenSpaces={true} />);

    expect(screen.queryByText('callout.spacesHidden')).not.toBeInTheDocument();
  });

  test('default renders compact (3-up grid, SpaceCard) — regression net for existing consumers', () => {
    const { container } = render(<SpaceCollection subspaces={[card('a', 'Alpha')]} />);
    expect(container.querySelector('.md\\:grid-cols-2.lg\\:grid-cols-3')).not.toBeNull();
  });

  test('variant="expanded" reaches the reused SpaceSubspacesList and renders the rich card, not the compact grid', () => {
    const { container } = render(
      <SpaceCollection subspaces={[{ ...card('a', 'Alpha'), what: 'Why this subspace exists' }]} variant="expanded" />
    );
    expect(container.querySelector('.md\\:grid-cols-2.lg\\:grid-cols-3')).toBeNull();
    expect(screen.getByText('Why this subspace exists')).toBeInTheDocument();
    expect(screen.getByText('crd-space:subspaces.expandedCard.open')).toBeInTheDocument();
  });
});
