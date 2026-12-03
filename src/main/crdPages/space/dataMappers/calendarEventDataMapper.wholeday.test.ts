import { describe, expect, it } from 'vitest';
import { type CalendarEventInfoFragment, CalendarEventType } from '@/core/apollo/generated/graphql-schema';
import {
  mapCalendarEventInfoToListItem,
  mapCalendarEventInfoToSidebarItem,
  mapCalendarEventLinks,
} from './calendarEventDataMapper';

// Run under a west-of-UTC viewer (TZ=America/Los_Angeles) to prove the whole-day
// date does not slip a day: `new Date('…T00:00:00Z')` renders as the previous
// local day there, so the mapper must anchor whole-day dates as floating dates.
const infoFragment = (over: Record<string, unknown>): CalendarEventInfoFragment =>
  ({
    id: 'e1',
    startDate: '2026-12-03T00:00:00.000Z',
    wholeDay: true,
    durationMinutes: 1440,
    durationDays: 1,
    type: CalendarEventType.Event,
    profile: { id: 'p1', displayName: 'Hackathon', description: '', url: '/x', tagset: { id: 't', tags: [] } },
    subspace: undefined,
    ...over,
  }) as unknown as CalendarEventInfoFragment;

const ymd = (d: Date | undefined) => d && [d.getFullYear(), d.getMonth(), d.getDate()];

describe('calendarEventDataMapper — whole-day dates are viewer-timezone-independent', () => {
  it('maps a whole-day list-item start to the picked calendar day', () => {
    expect(ymd(mapCalendarEventInfoToListItem(infoFragment({})).startDate)).toEqual([2026, 11, 3]);
  });

  it('maps a whole-day sidebar-item start to the picked calendar day', () => {
    expect(ymd(mapCalendarEventInfoToSidebarItem(infoFragment({})).startDate)).toEqual([2026, 11, 3]);
  });

  it('leaves a timed event start as the real instant', () => {
    const item = mapCalendarEventInfoToListItem(
      infoFragment({ wholeDay: false, startDate: '2026-12-03T14:00:00.000Z' })
    );
    expect(item.startDate?.getTime()).toBe(new Date('2026-12-03T14:00:00.000Z').getTime());
  });
});

const eventId = '5b0f0bf7-0000-4000-8000-000000000002';

describe('mapCalendarEventLinks', () => {
  it('keeps the served Google and Outlook links and serves the ICS file from the platform origin', () => {
    const links = mapCalendarEventLinks('Office Hours', [
      { provider: 'google', url: 'https://calendar.google.com/calendar/render?action=TEMPLATE&text=Office+Hours' },
      { provider: 'outlook', url: 'https://outlook.live.com/calendar/0/deeplink/compose?subject=Office+Hours' },
      { provider: 'ics', url: `/calendar/event/${eventId}/ics` },
    ]);

    expect(links).toEqual({
      googleUrl: 'https://calendar.google.com/calendar/render?action=TEMPLATE&text=Office+Hours',
      outlookUrl: 'https://outlook.live.com/calendar/0/deeplink/compose?subject=Office+Hours',
      icsUrl: `${window.location.origin}/calendar/event/${eventId}/ics`,
      icsFilename: 'Office_Hours.ics',
    });
  });

  it('leaves a link the server did not serve empty', () => {
    expect(mapCalendarEventLinks('', [])).toEqual({
      googleUrl: '',
      outlookUrl: '',
      icsUrl: '',
      icsFilename: 'event.ics',
    });
  });
});
