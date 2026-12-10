import { MockedProvider, type MockedResponse } from '@apollo/client/testing';
import { fireEvent, render, screen, waitFor } from '@testing-library/react';
import { afterEach, describe, expect, test, vi } from 'vitest';
import { V2MyTasksDocument } from '@/core/apollo/generated-v2/apollo-hooks';
import { createV2Cache } from '@/core/apollo/v2/createV2ApolloClient';
import { MyTasksBlock } from '@/crd/components/dashboard/MyTasksBlock';
import { useMyTasks } from './useMyTasks';

// Spec 033 US2: "show more" continues myTasks from endCursor with the same page size and appends in server order;
// the server refuses first > 100, so a growing prefix must never be requested.

vi.mock('react-i18next', () => ({ useTranslation: () => ({ t: (key: string) => key }) }));

// The dashboard's shared error report (useReportedQueryError and the continuation both use it).
const handleError = vi.hoisted(() => vi.fn());
vi.mock('@/core/apollo/hooks/useApolloErrorHandler', () => ({ useApolloErrorHandler: () => handleError }));

afterEach(() => handleError.mockClear());

const TOTAL = 105;
const PAGE = 7;

const task = (n: number) => ({
  __typename: 'PostEdge' as const,
  cursor: `c${n}`,
  node: {
    __typename: 'Post' as const,
    id: `task-${n}`,
    url: `/tasks/${n}`,
    about: { __typename: 'About' as const, displayName: n % 10 === 0 ? null : `Task ${n}` },
    space:
      n % 3 === 0
        ? null
        : {
            __typename: 'Space' as const,
            id: `space-${n % 2}`,
            about: { __typename: 'About' as const, displayName: `Space ${n % 2}` },
          },
  },
});

// Page p (0-based) holds tasks p*7+1 … p*7+7 and is requested after the previous page's last cursor.
const pages: MockedResponse[] = Array.from({ length: TOTAL / PAGE }, (_, p) => {
  const numbers = Array.from({ length: PAGE }, (_, i) => p * PAGE + i + 1);
  return {
    request: { query: V2MyTasksDocument, variables: { first: PAGE, ...(p > 0 && { after: `c${p * PAGE}` }) } },
    result: {
      data: {
        myTasks: {
          __typename: 'PostConnection',
          edges: numbers.map(task),
          pageInfo: { __typename: 'PageInfo', hasNextPage: p < TOTAL / PAGE - 1, endCursor: `c${numbers[PAGE - 1]}` },
        },
      },
    },
  };
});

function MyTasks() {
  return <MyTasksBlock {...useMyTasks()} />;
}

describe('useMyTasks', () => {
  test('pages past 100 tasks with a fixed page size, keeping every earlier row in server order', async () => {
    render(
      <MockedProvider mocks={pages} cache={createV2Cache()}>
        <MyTasks />
      </MockedProvider>
    );
    await waitFor(() => expect(screen.getAllByRole('link')).toHaveLength(PAGE));
    for (let shown = PAGE; shown < TOTAL; shown += PAGE) {
      const button = await screen.findByRole('button', { name: 'activity.showMore' });
      await waitFor(() => expect((button as HTMLButtonElement).disabled).toBe(false));
      fireEvent.click(button);
      await waitFor(() => expect(screen.getAllByRole('link')).toHaveLength(shown + PAGE));
    }
    const hrefs = screen.getAllByRole('link').map(link => link.getAttribute('href'));
    expect(hrefs).toEqual(Array.from({ length: TOTAL }, (_, i) => `/tasks/${i + 1}`));
    expect(screen.getAllByText('myTasks.untitled')).toHaveLength(Math.floor(TOTAL / 10));
    expect(screen.queryByRole('button', { name: 'activity.showMore' })).toBeNull();
  });

  test('an empty answer hides the block', async () => {
    const empty: MockedResponse = {
      request: { query: V2MyTasksDocument, variables: { first: PAGE } },
      result: {
        data: {
          myTasks: {
            __typename: 'PostConnection',
            edges: [],
            pageInfo: { __typename: 'PageInfo', hasNextPage: false, endCursor: null },
          },
        },
      },
    };
    const { container } = render(
      <MockedProvider mocks={[empty]} cache={createV2Cache()}>
        <MyTasks />
      </MockedProvider>
    );
    await waitFor(() => expect(container.innerHTML).toBe(''));
  });
  test('a failed first read is reported once through the shared handler and the block stays hidden', async () => {
    const refused: MockedResponse = {
      request: { query: V2MyTasksDocument, variables: { first: PAGE } },
      error: new Error('myTasks unavailable'),
    };
    const { container } = render(
      <MockedProvider mocks={[refused]} cache={createV2Cache()}>
        <MyTasks />
      </MockedProvider>
    );
    await waitFor(() => expect(handleError).toHaveBeenCalledTimes(1));
    expect(String(handleError.mock.calls[0][0])).toContain('myTasks unavailable');
    expect(container.innerHTML).toBe('');
  });

  test('a refused next page is reported, keeps the rows already shown and show more retries it', async () => {
    const refusedNext: MockedResponse = {
      request: { query: V2MyTasksDocument, variables: { first: PAGE, after: `c${PAGE}` } },
      error: new Error('continuation refused'),
    };
    render(
      <MockedProvider mocks={[pages[0], refusedNext, pages[1]]} cache={createV2Cache()}>
        <MyTasks />
      </MockedProvider>
    );
    await waitFor(() => expect(screen.getAllByRole('link')).toHaveLength(PAGE));
    fireEvent.click(screen.getByRole('button', { name: 'activity.showMore' }));
    await waitFor(() => expect(handleError).toHaveBeenCalledTimes(1));
    expect(String(handleError.mock.calls[0][0])).toContain('continuation refused');
    const hrefs = screen.getAllByRole('link').map(link => link.getAttribute('href'));
    expect(hrefs).toEqual(Array.from({ length: PAGE }, (_, i) => `/tasks/${i + 1}`));
    const retry = screen.getByRole('button', { name: 'activity.showMore' }) as HTMLButtonElement;
    await waitFor(() => expect(retry.disabled).toBe(false));
    fireEvent.click(retry);
    await waitFor(() => expect(screen.getAllByRole('link')).toHaveLength(2 * PAGE));
    expect(handleError).toHaveBeenCalledTimes(1);
  });
});
