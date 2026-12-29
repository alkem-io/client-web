import { fireEvent, render, screen } from '@testing-library/react';
import { expect, test, vi } from 'vitest';
import { Button } from '@/crd/primitives/button';
import { EventForm } from './EventForm';
import { TimelineDialog } from './TimelineDialog';

vi.mock('react-i18next', () => ({
  useTranslation: () => ({ t: (key: string) => key }),
}));

test('the submit shortcut saves the event from inside the timeline dialog', () => {
  const onSubmit = vi.fn();
  const onDelete = vi.fn();
  render(
    <TimelineDialog open={true} onOpenChange={vi.fn()} title="Edit event">
      <EventForm
        values={{
          displayName: 'Demo day',
          type: 'EVENT',
          startDate: new Date(2026, 0, 1),
          endDate: new Date(2026, 0, 1),
          wholeDay: true,
          durationMinutes: undefined,
          description: '',
          locationCity: '',
          tags: [],
          visibleOnParentCalendar: false,
        }}
        errors={{}}
        onChange={vi.fn()}
        onSubmit={onSubmit}
        isSubmitting={false}
        isSubspace={false}
        typeOptions={[{ value: 'EVENT', label: 'Event' }]}
        footerActionsLeft={<Button onClick={onDelete}>Delete</Button>}
      />
    </TimelineDialog>
  );

  fireEvent.keyDown(screen.getByRole('textbox', { name: 'calendar.fields.location' }), { key: 'Enter', ctrlKey: true });

  expect(onSubmit).toHaveBeenCalledTimes(1);
  expect(onDelete).not.toHaveBeenCalled();
});
