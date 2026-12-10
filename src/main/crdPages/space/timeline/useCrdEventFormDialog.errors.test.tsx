import { ApolloError } from '@apollo/client';
import { act, renderHook } from '@testing-library/react';
import { GraphQLError } from 'graphql';
import { beforeEach, describe, expect, it, vi } from 'vitest';
import { type CalendarEventInfoFragment, CalendarEventType } from '@/core/apollo/generated/graphql-schema';
import type { CrdCalendarUrlState } from './useCrdCalendarUrlState';
import { type UseCrdEventFormDialogParams, useCrdEventFormDialog } from './useCrdEventFormDialog';

const { handleError } = vi.hoisted(() => ({ handleError: vi.fn() }));

vi.mock('react-i18next', () => ({ useTranslation: () => ({ t: (key: string) => key }) }));
vi.mock('@/core/apollo/hooks/useApolloErrorHandler', () => ({ useApolloErrorHandler: () => handleError }));

// What the server answers when the event is written but one field of the response is refused.
const refusal = new ApolloError({
  graphQLErrors: [
    new GraphQLError('unavailable', { path: ['createPost', 'node', 'space'], extensions: { code: 'UNAVAILABLE' } }),
  ],
});

const event = {
  id: 'event-1',
  startDate: new Date('2099-09-01T10:00:00Z'),
  durationMinutes: 30,
  durationDays: 0,
  wholeDay: false,
  multipleDays: false,
  visibleOnParentCalendar: false,
  type: CalendarEventType.Meeting,
  profile: {
    id: 'event-1',
    displayName: 'Kick-off',
    description: 'Agenda',
    url: '/space/calendar/kick-off',
    tagset: { id: 'event-1', name: 'default', tags: [] },
  },
} as unknown as CalendarEventInfoFragment;

const setup = (mode: 'create' | 'edit') => {
  const actions = {
    createEvent: vi.fn().mockRejectedValue(refusal),
    updateEvent: vi.fn().mockRejectedValue(refusal),
    deleteEvent: vi.fn().mockRejectedValue(refusal),
  };
  const urlState = {
    navigateToList: vi.fn(),
    navigateToEvent: vi.fn(),
  } as unknown as CrdCalendarUrlState;
  const onExitEdit = vi.fn();
  const params: UseCrdEventFormDialogParams = {
    mode,
    editingEventId: mode === 'edit' ? event.id : undefined,
    events: [event],
    actions,
    urlState,
    parentSpaceId: undefined,
    isCreating: false,
    isUpdating: false,
    onExitEdit,
  };
  const { result } = renderHook(() => useCrdEventFormDialog(params));
  return { result, actions, urlState, onExitEdit };
};

describe('useCrdEventFormDialog: a refused save or delete', () => {
  beforeEach(() => {
    handleError.mockClear();
  });

  it('reports a refused create once and keeps the form as the user filled it', async () => {
    const { result, actions, urlState } = setup('create');
    act(() => {
      result.current.setField('displayName', 'Kick-off');
      result.current.setField('type', CalendarEventType.Meeting);
      result.current.setField('description', 'Agenda');
    });

    await act(() => result.current.handleSubmit());

    expect(actions.createEvent).toHaveBeenCalledTimes(1);
    expect(handleError).toHaveBeenCalledTimes(1);
    expect(handleError).toHaveBeenCalledWith(refusal);
    expect(result.current.values.displayName).toBe('Kick-off');
    expect(urlState.navigateToList).not.toHaveBeenCalled();
    expect(urlState.navigateToEvent).not.toHaveBeenCalled();
  });

  it('reports a refused update once and stays in the edit view', async () => {
    const { result, actions, urlState, onExitEdit } = setup('edit');

    await act(() => result.current.handleSubmit());

    expect(actions.updateEvent).toHaveBeenCalledTimes(1);
    expect(handleError).toHaveBeenCalledTimes(1);
    expect(handleError).toHaveBeenCalledWith(refusal);
    expect(onExitEdit).not.toHaveBeenCalled();
    expect(urlState.navigateToEvent).not.toHaveBeenCalled();
  });

  it('reports a refused delete once and leaves the confirmation open', async () => {
    const { result, actions, urlState, onExitEdit } = setup('edit');
    act(() => result.current.openDelete());

    await act(() => result.current.handleConfirmDelete());

    expect(actions.deleteEvent).toHaveBeenCalledTimes(1);
    expect(handleError).toHaveBeenCalledTimes(1);
    expect(handleError).toHaveBeenCalledWith(refusal);
    expect(result.current.isDeleteOpen).toBe(true);
    expect(result.current.isDeleting).toBe(false);
    expect(onExitEdit).not.toHaveBeenCalled();
    expect(urlState.navigateToList).not.toHaveBeenCalled();
  });
});
