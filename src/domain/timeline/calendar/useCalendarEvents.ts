import { useFragment } from '@apollo/client';
import { useContext, useEffect, useRef, useState } from 'react';
import {
  type CalendarEvent,
  type CalendarEventInfoFragment,
  CalendarEventType,
  TagsetType,
} from '@/core/apollo/generated/graphql-schema';
import {
  CalendarSpaceCanFragmentDoc,
  refetchNativeCalendarEventDetailQuery,
  refetchNativeSpaceEventsQuery,
  useCalendarCreateEventMutation,
  useCalendarDeleteEventMutation,
  useCalendarSetEventMutation,
  useCalendarUpdateEventAboutMutation,
  useNativeSpaceEventsQuery,
} from '@/core/apollo/generated-v2/apollo-hooks';
import type {
  CalendarSpaceCanFragment,
  EventInput,
  NativeCalendarEventFragment,
} from '@/core/apollo/generated-v2/graphql-schema';
import { isSameDay } from '@/core/utils/time/utils';
import { toWholeDayWire, wholeDaySpanMinutes } from '@/core/utils/time/wholeDayDate';
import type { LocationModel } from '@/domain/common/location/LocationModel';
import type { ReferenceModel } from '@/domain/common/reference/ReferenceModel';
import type { TagsetModel } from '@/domain/common/tagset/TagsetModel';
import { SpaceStageWidgets } from '@/domain/space/hooks/useSpacePage';
import { useCalendarReadError } from './useCalendarReadError';

export interface CalendarEventFormData
  extends Pick<
    CalendarEvent,
    'durationDays' | 'durationMinutes' | 'multipleDays' | 'startDate' | 'type' | 'wholeDay' | 'visibleOnParentCalendar'
  > {
  endDate: number | Date;
  displayName: string;
  description: string;
  location: LocationModel;
  references: ReferenceModel[];
  tags: string[];
}

/**
 * Finalizes the calendar-event wire fields at the single mutation boundary, so
 * every caller of create/updateEvent is consistent regardless of how the payload
 * was built:
 *   - whole-day start/end are anchored to UTC-midnight (bare, timezone-independent
 *     calendar dates); timed events keep their real instant;
 *   - a **whole-day** event's span is defined purely by its date range, so
 *     `durationMinutes` is ALWAYS derived from the (anchored) start/end — a stale
 *     sub-day duration from before "whole day" was toggled never survives, and a
 *     single-day whole-day event is zero-length;
 *   - a **timed** event's `durationMinutes` is the full span, recomputed from
 *     start/end when they differ and kept as the user's value when they are the
 *     same day (that is its sub-day duration).
 */
export function deriveEventWireFields(input: {
  startDate: Date | number | null | undefined;
  endDate: Date | number | null | undefined;
  wholeDay: boolean;
  durationMinutes: number;
}): { startDate: Date; durationMinutes: number; durationDays: number; multipleDays: boolean } {
  const rawStart = input.startDate != null ? new Date(input.startDate) : new Date();
  const rawEnd = input.endDate != null ? new Date(input.endDate) : new Date();
  const startDate = input.wholeDay ? toWholeDayWire(rawStart) : rawStart;
  const endDate = input.wholeDay ? toWholeDayWire(rawEnd) : rawEnd;

  let durationMinutes = input.durationMinutes ?? 0;
  if (input.wholeDay) {
    // A whole-day event's span is its date range: durationMinutes is the offset
    // between the pickers (End − Start), NOT the event's length. A single-day
    // whole-day event is therefore 0 — a correct, genuine all-day day, because the
    // export appends the RFC 5545 exclusive +1 day (0 covers one day; 1440 would
    // cover two). Any carried-over sub-day duration is discarded.
    durationMinutes = wholeDaySpanMinutes(startDate, endDate);
  } else if (!isSameDay(startDate, endDate)) {
    // A multi-day timed event's span is the start→end difference. A same-day timed
    // event keeps its provided sub-day duration.
    durationMinutes = Math.floor((endDate.getTime() - startDate.getTime()) / 60000);
  }
  const durationDays = Math.floor(durationMinutes / (24 * 60));
  const multipleDays = durationDays > 0;
  return { startDate, durationMinutes, durationDays, multipleDays };
}

export interface CalendarEventsActions {
  createEvent: (event: CalendarEventFormData) => Promise<string | undefined>;
  updateEvent: (eventId: string, event: CalendarEventFormData, tagset: TagsetModel) => Promise<string | undefined>;
  deleteEvent: (eventId: string) => Promise<void>;
}

export interface CalendarEventsState {
  loading: boolean;
  readError?: string;
  creatingCalendarEvent: boolean;
  updatingCalendarEvent: boolean;
}

type CalendarEventCard = CalendarEventInfoFragment & {
  handle: string;
  spaceId: string;
  commentsPost: Pick<NativeCalendarEventFragment, 'room' | 'can'>;
};

export interface CalendarEventsEntities {
  events: CalendarEventCard[];
  privileges: {
    canCreateEvents: boolean;
    canEditEvents: boolean;
    canDeleteEvents: boolean;
  };
}

type UseCalendarEventsParams = {
  spaceId: string | undefined;
  parentSpaceId: string | undefined;
};

type UseCalendarEventsResult = {
  entities: CalendarEventsEntities;
  actions: CalendarEventsActions;
  state: CalendarEventsState;
};

export function nativeEventSchedule(content: NativeCalendarEventFragment['content']) {
  if (!content || !('allDay' in content)) return undefined;
  const { allDay: wholeDay, type, rollUp: visibleOnParentCalendar } = content;
  const start = wholeDay ? content.startsOn : content.startsAt;
  const end = wholeDay ? content.endsOn : content.endsAt;
  const startDate = start ? new Date(start) : undefined;
  const durationMinutes = startDate && end ? (new Date(end).getTime() - startDate.getTime()) / 60_000 : 0;
  const durationDays = Math.floor(durationMinutes / 1440);
  return {
    startDate,
    durationMinutes,
    durationDays,
    wholeDay,
    multipleDays: durationDays > 0,
    visibleOnParentCalendar,
    type: Object.values(CalendarEventType).find(value => value === type?.toUpperCase()) ?? CalendarEventType.Event,
  };
}

/**
 * The legacy event wire (deriveEventWireFields) as the native EventInput (server app.EventWrite.validate): a whole-day
 * event is its first and last UTC calendar dates, a timed one its start and end instants in the viewer's IANA zone. The
 * type is the platform core.event_type value, the location the About location's city.
 */
export function nativeEventInput(event: CalendarEventFormData): EventInput {
  const { startDate, endDate, wholeDay, durationMinutes, type, location, visibleOnParentCalendar } = event;
  const wire = deriveEventWireFields({ startDate, endDate, wholeDay, durationMinutes });
  const end = new Date(wire.startDate.getTime() + wire.durationMinutes * 60_000);
  const schedule = wholeDay
    ? { startsOn: wire.startDate.toISOString().slice(0, 10), endsOn: end.toISOString().slice(0, 10) }
    : {
        startsAt: wire.startDate.toISOString(),
        endsAt: end.toISOString(),
        timezone: Intl.DateTimeFormat().resolvedOptions().timeZone,
      };
  return {
    ...schedule,
    allDay: wholeDay,
    type: type.toLowerCase(),
    location: location?.city ?? '',
    rollUp: visibleOnParentCalendar,
  };
}

/**
 * An `event` post of the calendar's space (the forum's text-post envelope, ForumDiscussionFormConnector): its title and
 * markdown description are its profile; its schedule and roll-up the event columns createPost writes (server
 * app.EventWrite json names). The type, location and tags are written after it by setEvent and updatePost.
 */
export function eventBlueprint(displayName: string, description: string, input: EventInput) {
  return {
    v: 1,
    root: 'post',
    nodes: [
      {
        key: 'post',
        parent: null,
        type: 'post',
        data: {
          content_kind: 'event',
          settings: {},
          response_policy: {},
          starts_at: input.startsAt,
          ends_at: input.endsAt,
          starts_on: input.startsOn,
          ends_on: input.endsOn,
          timezone: input.timezone,
          all_day: input.allDay,
          roll_up: input.rollUp,
        },
        profile: { display_name: displayName, description },
        attributes: [],
      },
    ],
    choiceSets: [],
    labels: [],
    references: [],
    links: [],
    defaults: [],
    files: [],
    assets: {},
    artifacts: {},
    bindings: { assets: {}, documents: {} },
  };
}

const eventUrl = (spaceUrl: string, handle: string) => `${spaceUrl}/calendar/${encodeURIComponent(handle)}`;

const useCalendarEvents = ({ spaceId, parentSpaceId }: UseCalendarEventsParams): UseCalendarEventsResult => {
  const includeSubspaces = !parentSpaceId;
  const sidebar = useContext(SpaceStageWidgets);
  const waiting = includeSubspaces && sidebar?.space === spaceId && sidebar?.calendar;
  const cachedSpace = useFragment<CalendarSpaceCanFragment>({
    fragment: CalendarSpaceCanFragmentDoc,
    from: spaceId ? { __typename: 'Space', id: spaceId } : null,
  });
  const cachedCan = cachedSpace.complete ? cachedSpace.data?.can : undefined;
  const variables = { space: spaceId ?? '', includeSubspaces, ...(cachedCan ? { withCalendarSpace: false } : {}) };
  const { data, loading, error, fetchMore } = useNativeSpaceEventsQuery({
    variables,
    skip: !spaceId,
    fetchPolicy: waiting ? 'cache-only' : 'cache-first',
  });
  const connection = spaceId ? data?.spaceEvents : undefined;
  const cursor = connection?.pageInfo.hasNextPage ? connection.pageInfo.endCursor : undefined;
  const lastRequest = useRef<string | undefined>(undefined);
  const [continuationFailure, setContinuationFailure] = useState<{ scope: string; cause: unknown }>();
  const scope = JSON.stringify([spaceId, includeSubspaces]);

  useEffect(() => {
    if (!spaceId || !cursor) return;
    const key = JSON.stringify([scope, cursor]);
    if (lastRequest.current === key) return;
    lastRequest.current = key;
    void fetchMore({ variables: { after: cursor } })
      .then(({ data }) => {
        const next = data.spaceEvents.pageInfo;
        if (next.hasNextPage && (!next.endCursor || next.endCursor === cursor)) {
          throw new Error('The calendar continuation cursor did not advance');
        }
      })
      .catch(cause => setContinuationFailure({ scope, cause }));
  }, [cursor, fetchMore, scope, spaceId]);

  const events = (connection?.edges ?? []).flatMap(({ node }) => {
    const schedule = nativeEventSchedule(node.content);
    // Post.space is nullable on the served SDL (a forum post has none); a calendar card needs its space's URL.
    const { id, handle, about, space } = node;
    if (!schedule || !space?.url) return [];
    const city = (about.location as { city?: unknown } | null)?.city;
    return [
      {
        ...schedule,
        id,
        handle,
        spaceId: space.id,
        commentsPost: { room: node.room, can: node.can },
        profile: {
          id,
          displayName: about.displayName ?? '',
          description: about.description ?? undefined,
          url: eventUrl(space.url, handle),
          tagset: { id, name: 'default', tags: node.tags, allowedValues: [], type: TagsetType.Freeform },
          location: typeof city === 'string' ? { id, city } : undefined,
        },
        subspace:
          space.id === spaceId
            ? undefined
            : {
                id: space.id,
                about: { id: space.id, profile: { id: space.id, displayName: space.about.displayName ?? '' } },
              },
      },
    ];
  });
  const calendarSpace = spaceId ? data?.calendarSpace : undefined;
  const spaceCan = cachedCan ?? (calendarSpace && 'can' in calendarSpace ? calendarSpace.can : undefined);
  const privileges = {
    canCreateEvents: Boolean(spaceCan?.createEvent),
    canEditEvents: Boolean(spaceCan?.update),
    canDeleteEvents: Boolean(spaceCan?.delete),
  };
  const readError = useCalendarReadError(
    error ??
      (continuationFailure?.scope === scope ? continuationFailure.cause : undefined) ??
      (connection?.pageInfo.hasNextPage && !cursor
        ? new Error('The calendar continuation cursor is missing')
        : undefined)
  );

  const [createPost] = useCalendarCreateEventMutation();
  const [setEvent] = useCalendarSetEventMutation();
  const [updatePost] = useCalendarUpdateEventAboutMutation();
  const [deletePost] = useCalendarDeleteEventMutation();
  // One create or update is several native writes; the form stays busy until the last write and its refetch end.
  const [creatingCalendarEvent, setCreatingCalendarEvent] = useState(false);
  const [updatingCalendarEvent, setUpdatingCalendarEvent] = useState(false);

  // The calendars that show the event: this space's own read and, inside a subspace, its parent's rolled-up read.
  const refetchQueriesList = [refetchNativeSpaceEventsQuery(variables)];
  if (parentSpaceId) {
    refetchQueriesList.push(refetchNativeSpaceEventsQuery({ space: parentSpaceId, includeSubspaces: true }));
  }

  const createEvent = async (event: CalendarEventFormData) => {
    if (!spaceId) {
      throw new Error('Calendar is not loaded yet');
    }
    const input = nativeEventInput(event);
    setCreatingCalendarEvent(true);
    try {
      const { data } = await createPost({
        variables: {
          input: {
            parent: spaceId,
            blueprint: eventBlueprint(event.displayName, event.description, input),
            publish: true,
            notify: true,
          },
        },
      });
      const created = data?.createPost.node;
      if (!created || !('handle' in created)) return undefined;
      if (event.tags.length > 0) {
        await updatePost({ variables: { id: created.id, tags: event.tags } });
      }
      await setEvent({
        variables: { post: created.id, input },
        refetchQueries: refetchQueriesList,
        awaitRefetchQueries: true,
      });
      return created.space?.url ? eventUrl(created.space.url, created.handle) : undefined;
    } finally {
      setCreatingCalendarEvent(false);
    }
  };

  const updateEvent = async (eventId: string, event: CalendarEventFormData) => {
    setUpdatingCalendarEvent(true);
    try {
      await updatePost({
        variables: {
          id: eventId,
          about: { displayName: event.displayName, description: event.description },
          tags: event.tags,
        },
      });
      const { data } = await setEvent({
        variables: { post: eventId, input: nativeEventInput(event) },
        // The detail read carries the event's add-to-calendar links, which follow its title, time and location.
        refetchQueries: [...refetchQueriesList, refetchNativeCalendarEventDetailQuery({ id: eventId })],
        awaitRefetchQueries: true,
      });
      const updated = data?.setEvent;
      return updated?.space?.url ? eventUrl(updated.space.url, updated.handle) : undefined;
    } finally {
      setUpdatingCalendarEvent(false);
    }
  };

  const deleteEvent = async (eventId: string) => {
    await deletePost({
      variables: { id: eventId },
      refetchQueries: refetchQueriesList,
      awaitRefetchQueries: true,
    });
  };

  return {
    entities: { events, privileges },
    actions: { createEvent, updateEvent, deleteEvent },
    state: {
      loading: Boolean(spaceId && !readError && (loading || waiting || cursor)),
      readError,
      creatingCalendarEvent,
      updatingCalendarEvent,
    },
  };
};

export default useCalendarEvents;
