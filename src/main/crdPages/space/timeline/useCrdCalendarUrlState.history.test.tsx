/**
 * The Events dialog is a set of routes laid over the space page. These tests
 * drive the real router history, so they prove what the browser's Back button
 * does after the dialog is closed, and that no step scrolls the page.
 */
import { act, render } from '@testing-library/react';
import { useEffect } from 'react';
import { type Location, MemoryRouter, type NavigateFunction, useLocation, useNavigate } from 'react-router-dom';
import { afterEach, beforeEach, describe, expect, test, vi } from 'vitest';
import ScrollToTop from '@/core/routing/ScrollToTop';
import { type CrdCalendarUrlState, useCrdCalendarUrlState } from './useCrdCalendarUrlState';

const probe: { calendar?: CrdCalendarUrlState; location?: Location; navigate?: NavigateFunction } = {};

function Probe() {
  const calendar = useCrdCalendarUrlState();
  const location = useLocation();
  const navigate = useNavigate();
  useEffect(() => {
    probe.calendar = calendar;
    probe.location = location;
    probe.navigate = navigate;
  });
  return null;
}

/** History starts as: the page visited before the space, then `entry`. */
const renderAt = (entry: string) =>
  render(
    <MemoryRouter initialEntries={['/previous', entry]} initialIndex={1}>
      <ScrollToTop />
      <Probe />
    </MemoryRouter>
  );

const calendar = () => probe.calendar as CrdCalendarUrlState;
const url = () => `${probe.location?.pathname}${probe.location?.search}`;
const browserBack = () => act(() => void probe.navigate?.(-1));

const openList = () => act(() => calendar().navigateToList());
const openEvent = () => act(() => calendar().navigateToEvent('/space/calendar/event-1'));
const close = () => act(() => calendar().navigateAwayFromCalendar());

describe('useCrdCalendarUrlState — closing the Events dialog', () => {
  let scrollTo: ReturnType<typeof vi.spyOn>;

  beforeEach(() => {
    scrollTo = vi.spyOn(window, 'scrollTo').mockImplementation(() => {});
  });

  afterEach(() => {
    scrollTo.mockRestore();
  });

  test('open, close, Back leaves the space instead of reopening the dialog', () => {
    renderAt('/space');
    openList();
    expect(url()).toBe('/space/calendar');

    close();
    expect(url()).toBe('/space');

    browserBack();
    expect(url()).toBe('/previous');
  });

  test('list, event, back to the list, close, Back leaves the space', () => {
    renderAt('/space?tab=2');
    openList();
    openEvent();
    openList();
    expect(url()).toBe('/space/calendar?tab=2');

    close();
    expect(url()).toBe('/space?tab=2');

    browserBack();
    expect(url()).toBe('/previous');
  });

  test('Back inside the dialog still steps through its views, then closes it', () => {
    renderAt('/space');
    openList();
    openEvent();

    browserBack();
    expect(url()).toBe('/space/calendar');

    browserBack();
    expect(url()).toBe('/space');
  });

  test('picking a day keeps the way back to the space page', () => {
    renderAt('/space');
    openList();
    act(() => calendar().navigateToHighlight(new Date(2026, 11, 24)));
    expect(url()).toBe('/space/calendar?highlight=2026-12-24');

    close();
    expect(url()).toBe('/space');

    browserBack();
    expect(url()).toBe('/previous');
  });

  test('opened by a direct link: close lands on the space page and Back leaves it', () => {
    renderAt('/space/calendar/event-1');

    close();
    expect(url()).toBe('/space');

    browserBack();
    expect(url()).toBe('/previous');
  });

  test('opened by a direct link, browsed, then closed: Back leaves the space', () => {
    renderAt('/space/calendar');
    openEvent();
    openList();

    close();
    expect(url()).toBe('/space');

    browserBack();
    expect(url()).toBe('/previous');
  });

  test('a second close while the first is under way does not step back further', () => {
    renderAt('/space');
    openList();

    act(() => {
      calendar().navigateAwayFromCalendar();
      calendar().navigateAwayFromCalendar();
    });

    expect(url()).toBe('/space');
  });

  test('Forward back into the dialog after closing it: it can be closed again', () => {
    renderAt('/space');
    openList();
    close();

    act(() => void probe.navigate?.(1));
    expect(url()).toBe('/space/calendar');

    close();
    expect(url()).toBe('/space');
  });

  test('opening, browsing and closing never scroll the page', () => {
    renderAt('/space');
    scrollTo.mockClear();

    openList();
    openEvent();
    openList();
    close();
    expect(url()).toBe('/space');
    expect(scrollTo).not.toHaveBeenCalled();
  });

  test('browser Back out of the open dialog does not scroll the page', () => {
    renderAt('/space');
    scrollTo.mockClear();

    openList();
    browserBack();
    expect(url()).toBe('/space');
    expect(scrollTo).not.toHaveBeenCalled();
  });

  test('closing a dialog opened by a direct link does not scroll the page', () => {
    renderAt('/space/calendar');
    scrollTo.mockClear();

    close();
    expect(url()).toBe('/space');
    expect(scrollTo).not.toHaveBeenCalled();
  });

  test('Back to an ordinary page still scrolls it to the top', () => {
    renderAt('/space');
    openList();
    close();
    scrollTo.mockClear();

    browserBack();
    expect(url()).toBe('/previous');
    expect(scrollTo).toHaveBeenCalledWith(0, 0);
  });
});
