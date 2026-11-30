import { isAfter, startOfDay } from 'date-fns';
import { sortBy } from 'lodash-es';
import useCalendarEvents from '@/domain/timeline/calendar/useCalendarEvents';
import useUrlResolver from '@/main/routing/urlResolver/useUrlResolver';
import { mapCalendarEventInfoToSidebarItem, type SidebarEventItem } from '../dataMappers/calendarEventDataMapper';

const SIDEBAR_EVENT_LIMIT = 3;

export type CrdCalendarSidebar = {
  /** Top N future events for the current space, ascending by start date. */
  events: SidebarEventItem[];
  /** Drives visibility of the sidebar `+` button. */
  canCreateEvents: boolean;
  /** Loading state — the sidebar may render skeleton rows while true. */
  loading: boolean;
  readError?: string;
};

/**
 * Sidebar-specific view of the calendar. Shares the underlying
 * `useNativeSpaceEventsQuery` with CrdCalendarDialogConnector via Apollo's
 * normalised cache (no extra network request).
 *
 * `skip: true` suppresses the query — the sidebar connector passes this when
 * the `events` widget is not configured on the active tab (FR-019). Forwarded
 * as an absent `spaceId` since `useCalendarEvents` skips on `!spaceId`.
 */
export function useCrdCalendarSidebar(skip?: boolean): CrdCalendarSidebar {
  const { spaceId, parentSpaceId } = useUrlResolver();
  // useCalendarEvents internally sets includeSubspace=!parentSpaceId, so at L0
  // we receive parent events PLUS subspace events flagged visibleOnParentCalendar
  // (FR-033/035). Apollo dedupes against the dialog connector's identical call.
  const { entities, state } = useCalendarEvents({ spaceId: skip ? undefined : spaceId, parentSpaceId });

  const startOfToday = startOfDay(new Date());
  const futureSorted = sortBy(
    entities.events.filter(event => event.startDate && isAfter(new Date(event.startDate), startOfToday)),
    event => (event.startDate ? new Date(event.startDate).getTime() : 0)
  );

  return {
    events: futureSorted.slice(0, SIDEBAR_EVENT_LIMIT).map(mapCalendarEventInfoToSidebarItem),
    canCreateEvents: entities.privileges.canCreateEvents,
    loading: state.loading,
    readError: state.readError,
  };
}
