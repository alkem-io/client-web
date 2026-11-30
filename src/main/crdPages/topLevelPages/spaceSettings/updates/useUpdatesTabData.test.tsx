import { act, render, renderHook, screen } from '@testing-library/react';
import { beforeEach, expect, it, vi } from 'vitest';
import { SpaceSettingsUpdatesView } from '@/crd/components/space/settings/SpaceSettingsUpdatesView';
import { useUpdatesTabData } from './useUpdatesTabData';

const ROOM = '34f0ddec-d2ea-4e69-a876-5d7bc956c141';
const MATRIX_ROOM = `!${ROOM}:matrix.example.test`;
const { acceptSentEvent, client, notify, session } = vi.hoisted(() => ({
  acceptSentEvent: vi.fn(),
  client: {
    getUserId: () => '@a9137463-ed95-45c5-a759-eaa9bb250d10:matrix.example.test',
    makeTxnId: () => 'txn',
    http: { authedRequest: vi.fn<() => Promise<{ event_id: string }>>() },
    redactEvent: vi.fn<() => Promise<void>>(),
  },
  notify: vi.fn(),
  session: { prepared: true, loading: false, empty: false },
}));
vi.mock('@/core/matrix/activeClient', () => ({ useMatrixClient: () => (session.prepared ? client : null) }));
vi.mock('@/core/ui/notifications/useNotification', () => ({ useNotification: () => notify }));
vi.mock('react-i18next', () => ({ useTranslation: () => ({ t: (key: string) => key }) }));
vi.mock('@/main/crdPages/space/hooks/useCrdCommunityUpdates', () => ({
  useCrdCommunityUpdates: () => ({
    roomId: ROOM,
    updates: session.empty ? [] : [{ id: '$event', body: 'Update' }],
    loading: session.loading,
    acceptSentEvent,
  }),
}));

beforeEach(() => {
  vi.clearAllMocks();
  client.http.authedRequest.mockResolvedValue({ event_id: '$published' });
  client.redactEvent.mockResolvedValue();
  Object.assign(session, { prepared: true, loading: false, empty: false });
});

function UpdatesTab({ canUpdate }: { canUpdate: boolean }) {
  const updates = useUpdatesTabData('space');
  return (
    <SpaceSettingsUpdatesView {...updates} canEdit={canUpdate} canRemove={canUpdate && updates.ready} locale="en" />
  );
}

it.each([
  { label: 'while connecting', prepared: false, loading: true, canUpdate: true, notice: 'updates.loading' },
  { label: 'when unavailable', prepared: false, loading: false, canUpdate: true, notice: 'updates.unavailable' },
  {
    label: 'while a prepared session reads history',
    prepared: true,
    loading: true,
    canUpdate: true,
    notice: 'updates.loading',
  },
  { label: 'after an empty read as admin', prepared: true, loading: false, canUpdate: true, notice: null },
  { label: 'after an empty read as member', prepared: true, loading: false, canUpdate: false, notice: null },
])('renders the Updates tab $label', ({ prepared, loading, canUpdate, notice }) => {
  const consoleError = vi.spyOn(console, 'error');
  try {
    Object.assign(session, { prepared, loading, empty: true });
    render(<UpdatesTab canUpdate={canUpdate} />);

    if (notice) {
      const notices = screen.getAllByText(notice);
      expect(notices).toHaveLength(prepared ? 1 : 2);
      for (const element of notices) expect(element).toBeVisible();
    }
    expect(screen.queryByText('updates.empty') !== null).toBe(prepared && !loading);
    expect(screen.queryByRole('button', { name: 'updates.composer.new' }) !== null).toBe(prepared && canUpdate);
    expect(consoleError).not.toHaveBeenCalled();
  } finally {
    consoleError.mockRestore();
  }
});

it('publishes the draft and removes an update through its Matrix room', async () => {
  const { result } = renderHook(() => useUpdatesTabData('space'));
  expect(result.current.ready).toBe(true);
  act(() => result.current.onDraftChange('  **News**  '));
  await act(async () => expect(await result.current.onSubmit()).toBe(true));
  expect(client.http.authedRequest).toHaveBeenCalledWith(
    'PUT',
    `/rooms/${encodeURIComponent(MATRIX_ROOM)}/send/m.room.message/txn`,
    undefined,
    { msgtype: 'm.text', body: '**News**' }
  );
  expect(acceptSentEvent).toHaveBeenCalledExactlyOnceWith({
    eventId: '$published',
    type: 'm.room.message',
    sender: client.getUserId(),
    timestamp: expect.any(Number),
    content: { msgtype: 'm.text', body: '**News**' },
  });
  expect(result.current.draft).toBe('');

  act(() => result.current.onRequestRemove('$event'));
  expect(result.current.pendingRemoveMessage?.id).toBe('$event');
  await act(async () => result.current.onConfirmRemove());
  expect(client.redactEvent).toHaveBeenCalledWith(MATRIX_ROOM, '$event');
  expect(result.current.pendingRemoveMessage).toBeNull();
});

// Upstream #10654 (useUpdatesTabData.test.ts): a failed send is reported exactly once. The native send has no Apollo
// context to pass, so the tab reports it and tells the settings page through its result, which then reports nothing.
it('keeps the draft and reports failed publishing to the settings guard', async () => {
  client.http.authedRequest.mockRejectedValueOnce(new Error('Matrix write refused'));
  const { result } = renderHook(() => useUpdatesTabData('space'));
  act(() => result.current.onDraftChange('Pending update'));
  await act(async () => expect(await result.current.onSubmit()).toBe(false));
  expect(result.current.draft).toBe('Pending update');
  expect(notify).toHaveBeenCalledOnce();
  expect(acceptSentEvent).not.toHaveBeenCalled();
});

it('shows a permission error and keeps the draft when the room refuses a send', async () => {
  client.http.authedRequest.mockRejectedValueOnce(Object.assign(new Error('Forbidden'), { errcode: 'M_FORBIDDEN' }));
  const { result } = renderHook(() => useUpdatesTabData('space'));
  act(() => result.current.onDraftChange('Pending update'));
  await act(async () => expect(await result.current.onSubmit()).toBe(false));
  expect(result.current.draft).toBe('Pending update');
  expect(notify).toHaveBeenCalledWith('apollo.errors.userMessages.authorization.forbiddenPolicy', 'error');
});
