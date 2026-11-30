import type { MutationBaseOptions } from '@apollo/client/core/watchQueryOptions';
import { useEffect, useRef, useState } from 'react';
import {
  refetchCalendarEventImportUrlsQuery,
  refetchSpaceCalendarEventsQuery,
  useCreateCalendarEventMutation,
  useDeleteCalendarEventMutation,
  useUpdateCalendarEventMutation,
} from '@/core/apollo/generated/apollo-hooks';
import {
  type CalendarEvent,
  type CalendarEventInfoFragment,
  CalendarEventType,
} from '@/core/apollo/generated/graphql-schema';
import { useNativeSpaceEventsQuery } from '@/core/apollo/generated-v2/apollo-hooks';
import type { NativeCalendarEventFragment } from '@/core/apollo/generated-v2/graphql-schema';
import { isSameDay } from '@/core/utils/time/utils';
import { toWholeDayWire, wholeDaySpanMinutes } from '@/core/utils/time/wholeDayDate';
import type { LocationModel } from '@/domain/common/location/LocationModel';
import {
  mapProfileModelToCreateProfileInput,
  mapProfileModelToUpdateProfileInput,
} from '@/domain/common/profile/ProfileModelUtils';
import type { ReferenceModel } from '@/domain/common/reference/ReferenceModel';
import type { TagsetModel } from '@/domain/common/tagset/TagsetModel';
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

const NO_PRIVILEGES = { canCreateEvents: false, canEditEvents: false, canDeleteEvents: false };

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

const useCalendarEvents = ({ spaceId, parentSpaceId }: UseCalendarEventsParams): UseCalendarEventsResult => {
  const calendarId: string | undefined = undefined;
  const includeSubspaces = !parentSpaceId;
  const { data, loading, error, fetchMore } = useNativeSpaceEventsQuery({
    variables: { space: spaceId ?? '', includeSubspaces },
    skip: !spaceId,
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
          url: `${space.url}/calendar/${encodeURIComponent(handle)}`,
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
  const readError = useCalendarReadError(
    error ??
      (continuationFailure?.scope === scope ? continuationFailure.cause : undefined) ??
      (connection?.pageInfo.hasNextPage && !cursor
        ? new Error('The calendar continuation cursor is missing')
        : undefined)
  );

  const [createCalendarEvent, { loading: creatingCalendarEvent }] = useCreateCalendarEventMutation();

  const [updateCalendarEvent, { loading: updatingCalendarEvent }] = useUpdateCalendarEventMutation();

  const [deleteCalendarEvent] = useDeleteCalendarEventMutation();

  const refetchQueriesList: MutationBaseOptions['refetchQueries'] = (() => {
    const list = [refetchSpaceCalendarEventsQuery({ spaceId: spaceId ?? '' })];
    if (parentSpaceId) {
      list.push(refetchSpaceCalendarEventsQuery({ spaceId: parentSpaceId }));
    }
    return list;
  })();

  const createEvent = (event: CalendarEventFormData) => {
    if (!calendarId) {
      return Promise.reject(new Error('Calendar is not loaded yet'));
    }

    const { startDate, description, tags, references, displayName, endDate, location, wholeDay, ...rest } = event;
    const wire = deriveEventWireFields({ startDate, endDate, wholeDay, durationMinutes: rest.durationMinutes });

    return createCalendarEvent({
      variables: {
        eventData: {
          calendarID: calendarId,
          tags: tags,
          ...rest,
          startDate: wire.startDate,
          durationMinutes: wire.durationMinutes,
          durationDays: wire.durationDays,
          multipleDays: wire.multipleDays,
          wholeDay,
          profileData: mapProfileModelToCreateProfileInput({
            description,
            displayName,
            location: {
              id: '',
              city: location?.city,
            },
          }),
        },
      },
      refetchQueries: refetchQueriesList,
      awaitRefetchQueries: true,
    }).then(result => result.data?.createEventOnCalendar?.profile.url);
  };

  const updateEvent = (eventId: string, event: CalendarEventFormData, tagset: TagsetModel) => {
    const { startDate, description, tags, references, displayName, endDate, location, wholeDay, ...rest } = event;
    const wire = deriveEventWireFields({ startDate, endDate, wholeDay, durationMinutes: rest.durationMinutes });

    const updatedTagset = { ...tagset };
    updatedTagset.tags = [...tags];

    return updateCalendarEvent({
      variables: {
        eventData: {
          ID: eventId,
          startDate: wire.startDate,
          ...rest,
          durationMinutes: wire.durationMinutes,
          durationDays: wire.durationDays,
          multipleDays: wire.multipleDays,
          wholeDay,
          profileData: mapProfileModelToUpdateProfileInput({
            displayName: displayName,
            description: description,
            tagsets: [updatedTagset],
            location: {
              id: location?.id ?? '',
              city: location?.city,
            },
          }),
        },
      },
      refetchQueries: [...refetchQueriesList, refetchCalendarEventImportUrlsQuery({ eventId })],
      awaitRefetchQueries: true,
    }).then(result => result.data?.updateCalendarEvent?.profile.url);
  };

  const deleteEvent = async (eventId: string) => {
    await deleteCalendarEvent({
      variables: {
        deleteData: {
          ID: eventId,
        },
      },
      refetchQueries: refetchQueriesList,
      awaitRefetchQueries: true,
    });
  };

  return {
    entities: { events, privileges: NO_PRIVILEGES },
    actions: { createEvent, updateEvent, deleteEvent },
    state: {
      loading: Boolean(spaceId && !readError && (loading || cursor)),
      readError,
      creatingCalendarEvent,
      updatingCalendarEvent,
    },
  };
};

export default useCalendarEvents;
