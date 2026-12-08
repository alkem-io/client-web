import { render, screen } from '@testing-library/react';
import { describe, expect, test, vi } from 'vitest';
import type { FlowStateSearchStatus } from '@/crd/components/search/FlowStateSearchResults';
import { FlowStateSearchResultsConnector } from './FlowStateSearchResultsConnector';

vi.mock('react-i18next', () => ({ useTranslation: () => ({ t: (key: string) => key }) }));
vi.mock('./LazyCalloutItem', () => ({
  LazyCalloutItem: ({ calloutId, calloutsSetId }: { calloutId: string; calloutsSetId?: string }) => (
    <div data-testid="callout">{`${calloutId}@${calloutsSetId}`}</div>
  ),
}));

const search = (status: FlowStateSearchStatus, calloutIds: string[] = []) => ({
  isSearching: true,
  status,
  calloutIds,
  appending: false,
  hasMore: false,
  sentinelRef: () => {},
  retry: vi.fn(),
});

describe('FlowStateSearchResultsConnector', () => {
  test('a served search renders one callout card per matched callout, in rank order', () => {
    render(<FlowStateSearchResultsConnector search={search('results', ['b', 'a'])} calloutsSetId="set-1" />);
    expect(screen.getAllByTestId('callout').map(card => card.textContent)).toEqual(['b@set-1', 'a@set-1']);
  });

  test('a refused search shows the not-available notice and no callout', () => {
    render(<FlowStateSearchResultsConnector search={search('notAvailable')} calloutsSetId="set-1" />);
    expect(screen.getByText('knowledge.search.notAvailable')).toBeTruthy();
    expect(screen.queryAllByTestId('callout')).toEqual([]);
  });
});
