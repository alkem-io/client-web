import { render, screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { useEffect, useState } from 'react';
import { MemoryRouter, Route, Routes } from 'react-router-dom';
import { expect, test, vi } from 'vitest';
import { CrdCalendarDialogConnector } from './CrdCalendarDialogConnector';

const eventsPost = {
  room: { id: 'room-1', messageCount: 0, can: { react: false, deleteAny: false } },
  can: { comment: true },
};
const event = {
  id: 'event-1',
  startDate: new Date('2099-09-01'),
  durationMinutes: 60,
  wholeDay: false,
  profile: { id: 'event-1', displayName: 'Office Hours', url: '/example/calendar/office-hours', references: [] },
};

vi.mock('react-i18next', () => ({ useTranslation: () => ({ t: (key: string) => key, i18n: { language: 'en' } }) }));
vi.mock('@/main/routing/urlResolver/useUrlResolver', () => ({ default: () => ({ postId: 'event-1' }) }));
vi.mock('@/domain/timeline/calendar/useCalendarEvents', () => ({
  default: () => ({ entities: { events: [], privileges: {} }, actions: {}, state: { loading: false } }),
}));
vi.mock('@/domain/timeline/calendar/useCalendarEventDetail', () => ({
  default: (id?: string) => (id ? { event, commentsPost: eventsPost, tags: [], loading: false } : { loading: false }),
}));
vi.mock('./AddToCalendarMenuConnector', () => ({ AddToCalendarMenuConnector: () => null }));
vi.mock('@/crd/components/space/timeline/EventsCalendarView', () => ({ EventsCalendarView: () => 'event list' }));
vi.mock('@/main/crdPages/topLevelPages/common/useSendMessageHandler', () => ({
  useMessageContributor: () => vi.fn(),
}));
// What counts as typed text is covered by the hook's own tests; here one box reports it.
vi.mock('../hooks/useCrdRoomComments', () => ({
  useCrdRoomComments: ({ onUnsavedTextChange }: { onUnsavedTextChange?: (unsaved: boolean) => void }) => {
    const [text, setText] = useState('');
    const unsaved = text !== '';
    useEffect(() => {
      onUnsavedTextChange?.(unsaved);
      return () => onUnsavedTextChange?.(false);
    }, [unsaved, onUnsavedTextChange]);
    return {
      thread: null,
      commentInput: <textarea aria-label="comment" value={text} onChange={e => setText(e.target.value)} />,
      commentCount: 0,
    };
  },
}));

function setup() {
  render(
    <MemoryRouter initialEntries={['/example/calendar/office-hours']}>
      <Routes>
        <Route
          path="/example/calendar/:calendarEventNameId?"
          element={<CrdCalendarDialogConnector open={false} onOpenChange={vi.fn()} />}
        />
        <Route path="/example" element="space page" />
      </Routes>
    </MemoryRouter>
  );
  return userEvent.setup({ pointerEventsCheck: 0 });
}

type User = ReturnType<typeof userEvent.setup>;
const box = () => screen.getByRole('textbox', { name: 'comment', hidden: true });
const waysToLeave: [string, string, (user: User) => Promise<void>][] = [
  ['X', 'space page', user => user.click(screen.getByRole('button', { name: 'calendar.cancel' }))],
  ['Escape', 'space page', user => user.keyboard('{Escape}')],
  [
    'an outside click',
    'space page',
    user => user.click(document.querySelector('[data-slot$="-overlay"]') as HTMLElement),
  ],
  ['Back', 'event list', user => user.click(screen.getByRole('button', { name: 'calendar.back' }))],
];

test.each(waysToLeave)('leaving an event by %s with typed text asks first', async (_, destination, leave) => {
  const user = setup();
  await user.type(box(), 'Half a thought');
  await leave(user);
  await user.click(screen.getByRole('button', { name: 'dialogs.discardChanges.cancel' }));

  expect(screen.queryByRole('alertdialog')).not.toBeInTheDocument();
  expect(box()).toHaveValue('Half a thought');

  await leave(user);
  await user.click(screen.getByRole('button', { name: 'dialogs.discardChanges.confirm' }));

  expect(await screen.findByText(destination)).toBeInTheDocument();
  expect(screen.queryByRole('textbox', { name: 'comment', hidden: true })).not.toBeInTheDocument();
  expect(screen.queryByRole('alertdialog')).not.toBeInTheDocument();
});

test.each(waysToLeave)('leaving an event by %s with nothing typed leaves at once', async (_, destination, leave) => {
  const user = setup();
  await leave(user);

  expect(await screen.findByText(destination)).toBeInTheDocument();
  expect(screen.queryByRole('alertdialog')).not.toBeInTheDocument();
});
