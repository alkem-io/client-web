import { InMemoryCache } from '@apollo/client';
import { MockedProvider, type MockedResponse } from '@apollo/client/testing';
import { fireEvent, render, screen } from '@testing-library/react';
import { GraphQLError } from 'graphql';
import type { ReactNode } from 'react';
import { MemoryRouter, Route, Routes } from 'react-router-dom';
import { expect, it, vi } from 'vitest';
import { AuthorizationPrivilege } from '@/core/apollo/generated/graphql-schema';
import { NativeCalendarEventDetailDocument, NativeSpaceEventsDocument } from '@/core/apollo/generated-v2/apollo-hooks';
import { v2TypePolicies } from '@/core/apollo/v2/v2TypePolicies';
import type { CommentsWithMessagesModel } from '@/domain/communication/room/models/CommentsWithMessagesModel';
import { CrdCalendarDialogConnector } from './CrdCalendarDialogConnector';

const { showRoom } = vi.hoisted(() => ({ showRoom: vi.fn() }));
const spaceId = '34f0ddec-d2ea-4e69-a876-5d7bc956c141';
const eventId = '34f0ddec-d2ea-4e69-a876-5d7bc956c142';
const roomId = '34f0ddec-d2ea-4e69-a876-5d7bc956c143';

vi.mock('@/main/routing/urlResolver/useUrlResolver', () => ({
  default: () => ({ spaceId }),
}));
vi.mock('react-i18next', () => ({ useTranslation: () => ({ t: (key: string) => key, i18n: { language: 'en' } }) }));
vi.mock('@/crd/components/space/timeline/TimelineDialog', () => ({
  TimelineDialog: ({ children, headerActions }: { children: ReactNode; headerActions: ReactNode }) => (
    <>
      {headerActions}
      {children}
    </>
  ),
}));
vi.mock('./CalendarCommentsConnector', () => ({
  CalendarCommentsConnector: ({
    roomId,
    room,
    children,
  }: {
    roomId: string;
    room: CommentsWithMessagesModel;
    children: (slots: { thread: ReactNode; commentInput: ReactNode; commentCount: number }) => ReactNode;
  }) => {
    showRoom(roomId, room.authorization?.myPrivileges);
    return children({ thread: 'Matrix history', commentInput: null, commentCount: room.messagesCount });
  },
}));

const room = {
  __typename: 'Room',
  id: roomId,
  messageCount: 2,
  can: { __typename: 'RoomCan', react: false, deleteAny: false },
};
const content = {
  __typename: 'EventContent',
  allDay: true,
  startsOn: '2099-09-01',
  endsOn: '2099-09-02',
  startsAt: null,
  endsAt: null,
  type: 'meeting',
  rollUp: false,
};

type CalendarReadFailure = {
  page: 'first' | 'continuation' | 'detail';
  response: Pick<MockedResponse, 'error' | 'result'>;
};

type CalendarVerdicts = { createEvent: boolean; update: boolean; delete: boolean };
const NO_VERDICTS: CalendarVerdicts = { createEvent: false, update: false, delete: false };

function renderCalendar(
  path: string,
  admitted: boolean,
  failure?: CalendarReadFailure,
  verdicts: CalendarVerdicts = NO_VERDICTS
) {
  const visible = {
    __typename: 'Post',
    id: eventId,
    handle: 'office-hours',
    about: { __typename: 'About', displayName: 'Office Hours', description: null, location: null },
    tags: [],
    can: { __typename: 'PostCan', comment: admitted },
    content,
    room: admitted ? room : null,
  };
  const result = (edges: unknown[], hasNextPage: boolean, endCursor: string) => ({
    data: {
      calendarSpace: {
        __typename: 'Space',
        id: spaceId,
        entityType: 'space',
        can: {
          __typename: 'SpaceCan',
          createEvent: verdicts.createEvent,
          update: verdicts.update,
          delete: verdicts.delete,
        },
      },
      spaceEvents: {
        __typename: 'PostConnection',
        edges,
        pageInfo: { __typename: 'PageInfo', hasNextPage, endCursor },
      },
    },
  });
  const variables = { space: spaceId, includeSubspaces: true };
  const mocks: MockedResponse[] = [
    { request: { query: NativeSpaceEventsDocument, variables }, result: result([], true, 'first') },
    {
      request: {
        query: NativeSpaceEventsDocument,
        variables: { ...variables, after: 'first', withCalendarSpace: false },
      },
      result: result(
        [
          {
            __typename: 'PostEdge',
            cursor: 'second',
            node: {
              ...visible,
              space: {
                __typename: 'Space',
                id: spaceId,
                url: '/example',
                about: { __typename: 'About', displayName: 'Example' },
              },
            },
          },
        ],
        false,
        'second'
      ),
    },
    {
      request: { query: NativeCalendarEventDetailDocument, variables: { id: eventId } },
      result: {
        data: {
          post: {
            ...visible,
            author: null,
            createdAt: '2026-11-30T08:00:00Z',
            content: { ...content, calendarLinks: [] },
            links: [],
          },
        },
      },
    },
  ];

  if (failure) {
    const index = { first: 0, continuation: 1, detail: 2 }[failure.page];
    mocks[index] = { request: mocks[index].request, ...failure.response };
  }

  return render(
    <MockedProvider mocks={mocks} cache={new InMemoryCache({ typePolicies: v2TypePolicies })}>
      <MemoryRouter initialEntries={[path]}>
        <Routes>
          <Route
            path="/example/calendar/:calendarEventNameId?"
            element={<CrdCalendarDialogConnector open={true} onOpenChange={vi.fn()} />}
          />
        </Routes>
      </MemoryRouter>
    </MockedProvider>
  );
}

it('opens a card from a continuation and gives its admitted room to the Matrix comments connector', async () => {
  const consoleError = vi.spyOn(console, 'error');
  try {
    showRoom.mockClear();
    renderCalendar('/example/calendar', true);
    fireEvent.click(await screen.findByRole('button', { name: /Office Hours/ }));
    expect(await screen.findByText('Matrix history')).toBeVisible();
    expect(await screen.findByText('Office Hours', { selector: 'h3' })).toBeVisible();
    expect(showRoom).toHaveBeenLastCalledWith(roomId, [
      AuthorizationPrivilege.CreateMessage,
      AuthorizationPrivilege.CreateMessageReply,
    ]);
    expect(consoleError).not.toHaveBeenCalled();
  } finally {
    consoleError.mockRestore();
  }
});

it('opens a bookmarked event with a refused room and keeps comments visibly unavailable', async () => {
  const consoleError = vi.spyOn(console, 'error');
  try {
    showRoom.mockClear();
    renderCalendar('/example/calendar/office-hours', false);
    expect(await screen.findByText('comments.unavailable')).toBeVisible();
    expect(showRoom).not.toHaveBeenCalled();
    expect(consoleError).not.toHaveBeenCalled();
  } finally {
    consoleError.mockRestore();
  }
});

it.each([
  {
    page: 'first',
    path: '/example/calendar',
    response: {
      result: { errors: [new GraphQLError('forbidden', { path: ['spaceEvents'], extensions: { code: 'FORBIDDEN' } })] },
    },
    wording: 'apollo.errors.userMessages.authorization.forbiddenPolicy',
  },
  {
    page: 'continuation',
    path: '/example/calendar',
    response: {
      result: { errors: [new GraphQLError('forbidden', { path: ['spaceEvents'], extensions: { code: 'FORBIDDEN' } })] },
    },
    wording: 'apollo.errors.userMessages.authorization.forbiddenPolicy',
  },
  {
    page: 'detail',
    path: '/example/calendar/office-hours',
    response: {
      result: { errors: [new GraphQLError('unavailable', { path: ['post'], extensions: { code: 'UNAVAILABLE' } })] },
    },
    wording: 'apollo.errors.userMessages.operations.notEnabled',
  },
  {
    page: 'first',
    path: '/example/calendar',
    response: {
      error: Object.assign(new Error('HTTP 422'), {
        statusCode: 422,
        result: { errors: [{ message: 'not served', extensions: { code: 'UNAVAILABLE' } }] },
      }),
    },
    wording: 'apollo.errors.userMessages.operations.notAvailableYet',
  },
] satisfies (CalendarReadFailure & {
  path: string;
  wording: string;
})[])('shows $wording for the $page calendar read', async ({ path, page, response, wording }) => {
  const consoleError = vi.spyOn(console, 'error');
  try {
    renderCalendar(path, false, { page, response });
    expect(await screen.findByText(wording)).toBeVisible();
    expect(screen.queryByText('tabs.unavailable')).not.toBeInTheDocument();
    if (page === 'detail') {
      fireEvent.click(screen.getByRole('button', { name: 'calendar.back' }));
      expect(await screen.findByRole('button', { name: /Office Hours/ })).toBeVisible();
    }
    expect(consoleError).not.toHaveBeenCalled();
  } finally {
    consoleError.mockRestore();
  }
});

it.each([
  { verdicts: NO_VERDICTS, shown: false },
  { verdicts: { createEvent: true, update: false, delete: false }, shown: true },
])('offers creating an event when the space grants createEvent: $shown', async ({ verdicts, shown }) => {
  renderCalendar('/example/calendar', true, undefined, verdicts);
  expect(await screen.findByRole('button', { name: /Office Hours/ })).toBeVisible();
  expect(screen.queryByRole('button', { name: 'calendar.addEvent' }) !== null).toBe(shown);
});

it.each([
  { verdicts: NO_VERDICTS, shown: false },
  { verdicts: { createEvent: false, update: true, delete: false }, shown: true },
])('offers editing an opened event when its space grants update: $shown', async ({ verdicts, shown }) => {
  renderCalendar('/example/calendar', true, undefined, verdicts);
  fireEvent.click(await screen.findByRole('button', { name: /Office Hours/ }));
  expect(await screen.findByText('Office Hours', { selector: 'h3' })).toBeVisible();
  expect(screen.queryByRole('button', { name: 'calendar.edit' }) !== null).toBe(shown);
});
