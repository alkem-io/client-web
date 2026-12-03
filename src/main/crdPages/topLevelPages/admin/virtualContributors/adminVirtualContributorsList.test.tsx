import { render, screen, waitFor } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { beforeEach, expect, test, vi } from 'vitest';
import { SearchVisibility } from '@/core/apollo/generated-v2/graphql-schema';
import CrdAdminVirtualContributorsPage from './CrdAdminVirtualContributorsPage';

const { query, fetchMore, promote, notify } = vi.hoisted(() => ({
  query: vi.fn(),
  fetchMore: vi.fn(),
  promote: vi.fn(),
  notify: vi.fn(),
}));

vi.mock('react-i18next', () => ({
  useTranslation: () => ({ t: (key: string) => key }),
}));
vi.mock('@/core/ui/notifications/useNotification', () => ({ useNotification: () => notify }));
vi.mock('@/core/apollo/generated-v2/apollo-hooks', () => ({
  useNativeAdminVirtualContributorsQuery: query,
  useSetPromotionMutation: () => [promote],
}));

const unavailable = 'apollo.errors.userMessages.operations.notAvailableYet';
const page = {
  pageInfo: { hasNextPage: true, endCursor: 'first-page' },
  edges: [
    {
      node: {
        __typename: 'Agent',
        id: 'vc',
        url: '/vc',
        about: { displayName: 'VC' },
        promote: false,
        listed: true,
        searchVisibility: SearchVisibility.Public,
        account: { host: { about: { displayName: 'Hosting account owner' } } },
      },
    },
  ],
};

beforeEach(() => {
  vi.resetAllMocks();
  query.mockReturnValue({ data: { actors: page }, loading: false, fetchMore });
  fetchMore.mockResolvedValue({ data: { actors: { pageInfo: { hasNextPage: false } } } });
});

test('follows the native continuation, preserves the columns and submits promotion', async () => {
  promote.mockRejectedValue(new Error('refused'));
  render(<CrdAdminVirtualContributorsPage />);

  expect(screen.getByRole('link', { name: 'VC' })).toHaveAttribute('href', '/vc');
  expect(screen.getByRole('columnheader', { name: 'columns.listedHeader' })).toBeVisible();
  expect(screen.getByRole('columnheader', { name: 'columns.visibilityHeader' })).toBeVisible();
  expect(screen.getByText('columns.listed')).toBeVisible();
  expect(screen.getByText('columns.public')).toBeVisible();
  expect(screen.getByText('Hosting account owner')).toBeVisible();
  await waitFor(() => expect(fetchMore).toHaveBeenCalledWith({ variables: { after: 'first-page' } }));

  await userEvent.click(screen.getByRole('checkbox'));
  expect(promote).toHaveBeenCalledWith(expect.objectContaining({ variables: { id: 'vc', promote: true } }));
  await waitFor(() => expect(notify).toHaveBeenCalledWith(unavailable, 'error'));
});

test('displays an unlisted internal contributor with no readable account host', () => {
  const node = { ...page.edges[0].node, listed: false, searchVisibility: SearchVisibility.Account, account: null };
  query.mockReturnValue({ data: { actors: { pageInfo: { hasNextPage: false }, edges: [{ node }] } }, loading: false });
  render(<CrdAdminVirtualContributorsPage />);

  expect(screen.getByText('columns.notListed')).toBeVisible();
  expect(screen.getByText('columns.internal')).toBeVisible();
  expect(screen.getByText(unavailable)).toBeVisible();
});

test('shows a stalled continuation as unavailable without retrying the same cursor', async () => {
  fetchMore.mockResolvedValue({ data: { actors: { pageInfo: page.pageInfo } } });
  render(<CrdAdminVirtualContributorsPage />);

  expect(await screen.findByRole('alert')).toHaveTextContent(unavailable);
  expect(fetchMore).toHaveBeenCalledTimes(1);
});
