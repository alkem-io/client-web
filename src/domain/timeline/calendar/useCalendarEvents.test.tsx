import { InMemoryCache } from '@apollo/client';
import { MockedProvider, type MockedResponse } from '@apollo/client/testing';
import { act, renderHook, waitFor } from '@testing-library/react';
import type { ReactNode } from 'react';
import { describe, expect, it, vi } from 'vitest';
import { CalendarEventType } from '@/core/apollo/generated/graphql-schema';
import {
  CalendarCreateEventDocument,
  CalendarDeleteEventDocument,
  CalendarSetEventDocument,
  CalendarSpaceCanFragmentDoc,
  CalendarUpdateEventAboutDocument,
  NativeCalendarEventDetailDocument,
  NativeSpaceEventsDocument,
} from '@/core/apollo/generated-v2/apollo-hooks';
import { v2TypePolicies } from '@/core/apollo/v2/v2TypePolicies';
import useCalendarEvents, { type CalendarEventFormData, eventBlueprint, nativeEventInput } from './useCalendarEvents';

vi.mock('react-i18next', () => ({ useTranslation: () => ({ t: (key: string) => key, i18n: { language: 'en' } }) }));

const spaceId = '5b0f0bf7-0000-4000-8000-000000000001';
const eventId = '5b0f0bf7-0000-4000-8000-000000000002';
const zone = Intl.DateTimeFormat().resolvedOptions().timeZone;

const formData = (over: Partial<CalendarEventFormData> = {}): CalendarEventFormData => ({
  displayName: 'Office Hours',
  description: 'Weekly **sync**',
  type: CalendarEventType.Meeting,
  startDate: new Date('2026-12-10T09:00:00.000Z'),
  endDate: new Date('2026-12-10T10:30:00.000Z'),
  wholeDay: false,
  durationMinutes: 90,
  durationDays: 0,
  multipleDays: false,
  visibleOnParentCalendar: true,
  tags: ['sync'],
  references: [],
  location: { id: '', city: 'Utrecht' },
  ...over,
});

const timedInput = {
  startsAt: '2026-12-10T09:00:00.000Z',
  endsAt: '2026-12-10T10:30:00.000Z',
  timezone: zone,
  allDay: false,
  type: 'meeting',
  location: 'Utrecht',
  rollUp: true,
};

const eventPost = () => ({
  __typename: 'Post',
  id: eventId,
  handle: 'office-hours',
  about: {
    __typename: 'About',
    displayName: 'Office Hours',
    description: 'Weekly **sync**',
    location: { city: 'Utrecht' },
  },
  tags: ['sync'],
  content: {
    __typename: 'EventContent',
    allDay: false,
    startsAt: timedInput.startsAt,
    endsAt: timedInput.endsAt,
    startsOn: null,
    endsOn: null,
    type: 'meeting',
    rollUp: true,
  },
  room: null,
  can: { __typename: 'PostCan', comment: true },
});

const spaceEvents = (
  createEvent: boolean,
  can = { update: false, delete: false },
  withCalendarSpace = true
): MockedResponse => ({
  request: {
    query: NativeSpaceEventsDocument,
    variables: { space: spaceId, includeSubspaces: true, withCalendarSpace },
  },
  result: {
    data: {
      ...(withCalendarSpace
        ? {
            calendarSpace: {
              __typename: 'Space',
              id: spaceId,
              entityType: 'space',
              can: { __typename: 'SpaceCan', createEvent, ...can },
            },
          }
        : {}),
      spaceEvents: {
        __typename: 'PostConnection',
        edges: [
          {
            __typename: 'PostEdge',
            cursor: 'only',
            node: {
              ...eventPost(),
              space: {
                __typename: 'Space',
                id: spaceId,
                url: '/example',
                about: { __typename: 'About', displayName: 'Example' },
              },
            },
          },
        ],
        pageInfo: { __typename: 'PageInfo', hasNextPage: false, endCursor: 'only' },
      },
    },
  },
});

const setEventResult = {
  data: { setEvent: { ...eventPost(), space: { __typename: 'Space', id: spaceId, url: '/example' } } },
};

const detail: MockedResponse = {
  request: { query: NativeCalendarEventDetailDocument, variables: { id: eventId } },
  result: {
    data: {
      post: {
        ...eventPost(),
        author: null,
        createdAt: '2026-11-30T08:00:00Z',
        links: [],
        content: { ...eventPost().content, calendarLinks: [] },
      },
    },
  },
};

function render(mocks: MockedResponse[], parentSpaceId?: string) {
  const wrapper = ({ children }: { children: ReactNode }) => (
    <MockedProvider mocks={mocks} cache={new InMemoryCache({ typePolicies: v2TypePolicies })}>
      {children}
    </MockedProvider>
  );
  return renderHook(() => useCalendarEvents({ spaceId, parentSpaceId }), { wrapper });
}

describe('nativeEventInput', () => {
  it('sends a timed event as its instants in the viewer zone, with its type, city and roll-up', () => {
    expect(nativeEventInput(formData())).toEqual(timedInput);
  });

  it('sends a whole-day event as its first and last calendar dates', () => {
    const input = nativeEventInput(
      formData({ wholeDay: true, startDate: new Date(2026, 11, 3, 15), endDate: new Date(2026, 11, 5, 9) })
    );
    expect(input).toEqual({
      startsOn: '2026-12-03',
      endsOn: '2026-12-05',
      allDay: true,
      type: 'meeting',
      location: 'Utrecht',
      rollUp: true,
    });
  });

  it('sends a single-day whole-day event with the same first and last date', () => {
    const input = nativeEventInput(
      formData({ wholeDay: true, startDate: new Date(2026, 11, 3), endDate: new Date(2026, 11, 3) })
    );
    expect(input).toMatchObject({ startsOn: '2026-12-03', endsOn: '2026-12-03', allDay: true });
  });
});

describe('useCalendarEvents', () => {
  it('uses the Space route verdicts while reading the event window', async () => {
    const cache = new InMemoryCache({ typePolicies: v2TypePolicies });
    cache.writeFragment({
      id: cache.identify({ __typename: 'Space', id: spaceId }),
      fragment: CalendarSpaceCanFragmentDoc,
      data: { __typename: 'Space', can: { __typename: 'SpaceCan', createEvent: true, update: false, delete: true } },
    });
    const mock = spaceEvents(false, undefined, false);
    const { result } = renderHook(() => useCalendarEvents({ spaceId, parentSpaceId: undefined }), {
      wrapper: ({ children }) => (
        <MockedProvider cache={cache} mocks={[mock]}>
          {children}
        </MockedProvider>
      ),
    });
    await waitFor(() => expect(result.current.entities.events).toHaveLength(1));
    expect(result.current.entities.privileges).toEqual({
      canCreateEvents: true,
      canEditEvents: false,
      canDeleteEvents: true,
    });
  });

  it.each([
    { update: true, delete: false },
    { update: false, delete: true },
  ])('maps the space verdicts (update $update, delete $delete), its tags and its city', async can => {
    const { result } = render([spaceEvents(true, can)]);
    await waitFor(() => expect(result.current.entities.events).toHaveLength(1));
    const [event] = result.current.entities.events;
    expect(result.current.entities.privileges).toEqual({
      canCreateEvents: true,
      canEditEvents: can.update,
      canDeleteEvents: can.delete,
    });
    expect(event.profile.tagset?.tags).toEqual(['sync']);
    expect(event.profile.location).toEqual({ id: eventId, city: 'Utrecht' });
    expect(event.profile.url).toBe('/example/calendar/office-hours');
  });

  it('withholds creating, editing and deleting when the space grants none of them', async () => {
    const { result } = render([spaceEvents(false)]);
    await waitFor(() => expect(result.current.entities.events).toHaveLength(1));
    expect(result.current.entities.privileges).toEqual({
      canCreateEvents: false,
      canEditEvents: false,
      canDeleteEvents: false,
    });
  });

  it('creates an event post of the space, tags it, sets its schedule and refetches the calendar', async () => {
    const input = nativeEventInput(formData());
    const created = vi.fn(() => ({
      data: {
        createPost: {
          __typename: 'BlueprintResult',
          node: {
            __typename: 'Post',
            id: eventId,
            entityType: 'post',
            handle: 'office-hours',
            space: { __typename: 'Space', id: spaceId, url: '/example' },
          },
        },
      },
    }));
    const tagged = vi.fn(() => ({
      data: {
        updatePost: {
          __typename: 'BlueprintResult',
          node: {
            __typename: 'Post',
            id: eventId,
            entityType: 'post',
            about: { __typename: 'About', displayName: 'Office Hours', description: 'Weekly **sync**' },
            tags: ['sync'],
          },
        },
      },
    }));
    const scheduled = vi.fn(() => setEventResult);
    const refetched = vi.fn(() => spaceEvents(true, undefined, false).result as { data: Record<string, unknown> });
    const { result } = render([
      spaceEvents(true),
      {
        request: {
          query: CalendarCreateEventDocument,
          variables: {
            input: {
              parent: spaceId,
              blueprint: eventBlueprint('Office Hours', 'Weekly **sync**', input),
              publish: true,
              notify: true,
            },
          },
        },
        result: created,
      },
      {
        request: { query: CalendarUpdateEventAboutDocument, variables: { id: eventId, tags: ['sync'] } },
        result: tagged,
      },
      { request: { query: CalendarSetEventDocument, variables: { post: eventId, input } }, result: scheduled },
      { ...spaceEvents(true, undefined, false), result: refetched },
    ]);
    await waitFor(() => expect(result.current.entities.events).toHaveLength(1));

    let url: string | undefined;
    await act(async () => {
      url = await result.current.actions.createEvent(formData());
    });

    expect(url).toBe('/example/calendar/office-hours');
    expect(created).toHaveBeenCalledTimes(1);
    expect(tagged).toHaveBeenCalledTimes(1);
    expect(scheduled).toHaveBeenCalledTimes(1);
    expect(refetched).toHaveBeenCalledTimes(1);
    expect(result.current.state.creatingCalendarEvent).toBe(false);
  });

  it('builds the event blueprint from the schedule createPost stores', () => {
    const blueprint = eventBlueprint('Office Hours', 'Weekly **sync**', timedInput);
    expect(blueprint.root).toBe('post');
    expect(blueprint.nodes[0]).toEqual({
      key: 'post',
      parent: null,
      type: 'post',
      data: {
        content_kind: 'event',
        settings: {},
        response_policy: {},
        starts_at: timedInput.startsAt,
        ends_at: timedInput.endsAt,
        starts_on: undefined,
        ends_on: undefined,
        timezone: zone,
        all_day: false,
        roll_up: true,
      },
      profile: { display_name: 'Office Hours', description: 'Weekly **sync**' },
      attributes: [],
    });
  });

  it('updates the title, description and tags, then the schedule, and refetches the calendar links', async () => {
    const about = vi.fn(() => ({
      data: {
        updatePost: {
          __typename: 'BlueprintResult',
          node: {
            __typename: 'Post',
            id: eventId,
            entityType: 'post',
            about: { __typename: 'About', displayName: 'Office Hours', description: 'Weekly **sync**' },
            tags: ['sync'],
          },
        },
      },
    }));
    const scheduled = vi.fn(() => setEventResult);
    const links = vi.fn(() => detail.result as { data: Record<string, unknown> });
    const { result } = render([
      spaceEvents(true),
      {
        request: {
          query: CalendarUpdateEventAboutDocument,
          variables: {
            id: eventId,
            about: { displayName: 'Office Hours', description: 'Weekly **sync**' },
            tags: ['sync'],
          },
        },
        result: about,
      },
      {
        request: { query: CalendarSetEventDocument, variables: { post: eventId, input: nativeEventInput(formData()) } },
        result: scheduled,
      },
      spaceEvents(true, undefined, false),
      { ...detail, result: links },
    ]);
    await waitFor(() => expect(result.current.entities.events).toHaveLength(1));
    const tagset = result.current.entities.events[0].profile.tagset;
    if (!tagset) throw new Error('The edited event carries its tagset');

    let url: string | undefined;
    await act(async () => {
      url = await result.current.actions.updateEvent(eventId, formData(), tagset);
    });

    expect(url).toBe('/example/calendar/office-hours');
    expect(about).toHaveBeenCalledTimes(1);
    expect(scheduled).toHaveBeenCalledTimes(1);
    expect(links).toHaveBeenCalledTimes(1);
    expect(result.current.state.updatingCalendarEvent).toBe(false);
  });

  it('refetches the same subspace window and its parent after deleting an event', async () => {
    const deleted = vi.fn(() => ({
      data: { deletePost: { __typename: 'DeleteResult', deletedId: eventId } },
    }));
    const refetched = vi.fn(() => spaceEvents(true, undefined, false).result as { data: Record<string, unknown> });
    const parentSpaceId = 'parent-space';
    const parent = spaceEvents(true);
    const parentRefetched = vi.fn(() => parent.result as { data: Record<string, unknown> });
    const { result } = render(
      [
        spaceEvents(true),
        { request: { query: CalendarDeleteEventDocument, variables: { id: eventId } }, result: deleted },
        { ...spaceEvents(true, undefined, false), result: refetched },
        {
          ...parent,
          request: {
            ...parent.request,
            variables: { space: parentSpaceId, includeSubspaces: true, withCalendarSpace: true },
          },
          result: parentRefetched,
        },
      ],
      parentSpaceId
    );
    await waitFor(() => expect(result.current.entities.events).toHaveLength(1));

    await act(async () => {
      await result.current.actions.deleteEvent(eventId);
    });

    expect(deleted).toHaveBeenCalledTimes(1);
    expect(refetched).toHaveBeenCalledTimes(1);
    expect(parentRefetched).toHaveBeenCalledTimes(1);
  });

  it('refuses to create before the calendar space is known', async () => {
    const wrapper = ({ children }: { children: ReactNode }) => <MockedProvider mocks={[]}>{children}</MockedProvider>;
    const { result } = renderHook(() => useCalendarEvents({ spaceId: undefined, parentSpaceId: undefined }), {
      wrapper,
    });
    await expect(result.current.actions.createEvent(formData())).rejects.toThrow('Calendar is not loaded yet');
  });
});
