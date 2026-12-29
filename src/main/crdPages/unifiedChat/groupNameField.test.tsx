import { act, fireEvent, render, screen } from '@testing-library/react';
import { MatrixError } from 'matrix-js-sdk';
import { afterEach, beforeEach, describe, expect, test, vi } from 'vitest';
import { GroupSettingsDialog } from '@/crd/components/chat/GroupSettingsDialog';
import { groupNameIssue } from './groupName';
import { useGroupSettings } from './useGroupSettings';

const room = '11111111-1111-4111-8111-111111111111';
const mxid = `!${room}:hs.example`;
const getContent = vi.fn();
const on = vi.fn();
const client = {
  on,
  off: vi.fn(),
  getRoom: () => ({ currentState: { getStateEvents: () => ({ getContent }) } }),
  getUserId: () => '@44444444-4444-4444-8444-444444444444:hs.example',
  setRoomName: vi.fn().mockResolvedValue({ event_id: '$name' }),
  sendStateEvent: vi.fn().mockResolvedValue({ event_id: '$avatar' }),
};

vi.mock('react-i18next', () => ({
  useTranslation: () => ({ t: (key: string) => key }),
}));
vi.mock('@/crd/primitives/avatar');
vi.mock('@/core/matrix/activeClient', () => ({ useMatrixClient: () => client }));
vi.mock('@/core/apollo/hooks/useReportedQueryError', () => ({ useReportedQueryError: () => {} }));
vi.mock('@/domain/community/userCurrent/useCurrentUserContext', () => ({ useCurrentUserContext: () => ({}) }));
vi.mock('@/domain/common/visual/v2/useVisualConstraints', () => ({
  useVisualConstraints: () => ({ constraintsFor: () => undefined }),
}));
vi.mock('@/main/userMessaging/matrix/nativeRoomMedia', () => ({
  uploadNativeRoomMedia: () => Promise.resolve('mxc://hs.example/avatar'),
}));
vi.mock('@/main/crdPages/unifiedChat/useChatRecipientDirectory', () => ({
  useChatRecipientDirectory: () => ({ searchResults: [], loading: false }),
}));

beforeEach(() => {
  vi.clearAllMocks();
  getContent.mockReturnValue({ users: { [client.getUserId()]: 100 }, state_default: 50, kick: 50 });
  vi.stubGlobal(
    'URL',
    class extends URL {
      static createObjectURL = () => 'blob:avatar';
      static revokeObjectURL = () => {};
    }
  );
});
afterEach(() => vi.unstubAllGlobals());

describe('groupNameIssue', () => {
  test.each([
    ['', undefined],
    ['   ', undefined],
    ['ab', 'length'],
    ['  ab  ', 'length'],
    ['abc', undefined],
    ['  abc  ', undefined],
    ['a'.repeat(128), undefined],
    ['a'.repeat(129), 'length'],
    ['😀😀', 'length'],
    ['😀😀😀', undefined],
    ['😀'.repeat(128), undefined],
  ] as const)('the group name %j gives %s', (name, issue) => {
    expect(groupNameIssue(name)).toBe(issue);
  });
});

/** The dialog as the chat panel wires it: the hook holds the name and decides whether it can be saved. */
describe('the group name field, wired to the group settings', () => {
  const Wired = ({ displayName, avatarUrl }: { displayName: string; avatarUrl: string }) => {
    const settings = useGroupSettings(room, [], { displayName, avatarUrl });
    return (
      <>
        <button type="button" onClick={settings.openDialog}>
          open settings
        </button>
        <button type="button" onClick={() => settings.onOpenChange(false)}>
          close settings
        </button>
        <button
          type="button"
          onClick={() => void settings.onCropSave(new File(['image'], 'avatar.png', { type: 'image/png' }))}
        >
          stage photo
        </button>
        <GroupSettingsDialog
          open={settings.open}
          onOpenChange={settings.onOpenChange}
          displayName={displayName}
          name={settings.name}
          onNameChange={settings.onNameChange}
          nameIssue={settings.nameIssue}
          avatarDirty={settings.avatarDirty}
          members={[{ id: 'other', name: 'Other member' }]}
          searchQuery={settings.searchQuery}
          onSearchChange={settings.onSearchChange}
          searchResults={[]}
          onAddMember={settings.onAddMember}
          onRemoveMember={settings.onRemoveMember}
          onLeaveGroup={vi.fn()}
          onSave={settings.onSave}
          onDiscardUnavailableChanges={settings.onDiscardUnavailableChanges}
          updateError={settings.updateError}
          saving={settings.saving}
        />
      </>
    );
  };

  // The dialog is modal, so the harness buttons behind it are hidden from the accessibility tree.
  const press = (name: string) => act(async () => screen.getByRole('button', { name, hidden: true }).click());

  const renderName = async ({ displayName = 'Team', avatarUrl = '' } = {}) => {
    render(<Wired displayName={displayName} avatarUrl={avatarUrl} />);
    await press('open settings');
    const field = screen.getByLabelText('group.nameLabel');
    const save = screen.getByRole('button', { name: 'group.save' });
    const type = (value: string) => fireEvent.change(field, { target: { value } });
    const clickSave = () => act(async () => save.click());
    return { field, save, type, clickSave };
  };

  test.each([
    ['two characters', 'ab'],
    ['two characters between spaces', '  ab  '],
    ['129 characters', 'a'.repeat(129)],
  ])('a name of %s is refused in the dialog and never sent', async (_case, name) => {
    const { field, save, type, clickSave } = await renderName();
    type(name);
    const error = screen.getByText('group.nameLengthError');
    expect(field).toHaveAttribute('aria-invalid', 'true');
    expect(field.getAttribute('aria-describedby')).toBe(error.id);
    expect(save).toBeDisabled();
    await clickSave();
    expect(client.setRoomName).not.toHaveBeenCalled();
    expect(screen.getByLabelText('group.nameLabel')).toBeInTheDocument();
  });

  test.each([
    ['three characters', 'abc'],
    ['128 characters', 'a'.repeat(128)],
    // Length is counted in characters, as the server counts it, not in UTF-16 units.
    ['three emoji', '😀😀😀'],
  ])('a name of %s is saved', async (_case, name) => {
    const { field, save, type, clickSave } = await renderName();
    type(name);
    expect(field).toHaveValue(name);
    expect(field).not.toHaveAttribute('aria-invalid');
    expect(screen.queryByText('group.nameLengthError')).not.toBeInTheDocument();
    expect(save).toBeEnabled();
    await clickSave();
    expect(client.setRoomName).toHaveBeenCalledExactlyOnceWith(mxid, name);
  });

  test('clearing the name of a group without a photo is saved as an empty name', async () => {
    const { save, type, clickSave } = await renderName();
    type('');
    expect(screen.getByText('group.nameHint')).toBeInTheDocument();
    expect(save).toBeEnabled();
    await clickSave();
    expect(client.setRoomName).toHaveBeenCalledExactlyOnceWith(mxid, '');
  });

  test('clearing the name of a group with a photo keeps the photo', async () => {
    const { save, type, clickSave } = await renderName({ avatarUrl: 'https://example.org/photo.png' });
    type('   ');
    expect(save).toBeEnabled();
    await clickSave();
    expect(client.setRoomName).toHaveBeenCalledExactlyOnceWith(mxid, '');
    expect(client.sendStateEvent).not.toHaveBeenCalled();
  });

  test('an unnamed group can be given a photo', async () => {
    const { save, clickSave } = await renderName({ displayName: '' });
    await press('stage photo');
    expect(save).toBeEnabled();
    await clickSave();
    expect(client.setRoomName).not.toHaveBeenCalled();
    expect(client.sendStateEvent).toHaveBeenCalledExactlyOnceWith(mxid, 'm.room.avatar', {
      url: 'mxc://hs.example/avatar',
    });
  });

  test('updates controls when the member loses permission', async () => {
    await renderName();
    expect(screen.getByRole('button', { name: 'group.removeMemberAria' })).toBeVisible();

    getContent.mockReturnValue({ state_default: 50, users_default: 0, kick: 50 });
    await act(async () => on.mock.calls.find(([event]) => event === 'RoomState.update')?.[1]());
    expect(screen.queryByLabelText('group.nameLabel')).not.toBeInTheDocument();
    expect(screen.getByText('Team')).toBeInTheDocument();
    expect(screen.queryByRole('button', { name: 'group.save' })).not.toBeInTheDocument();
    expect(screen.queryByRole('button', { name: 'group.removeMemberAria' })).not.toBeInTheDocument();
  });

  test('shows Add people only when the member reaches the invite level', async () => {
    getContent.mockReturnValue({ users_default: 0, invite: 50 });
    render(<Wired displayName="Team" avatarUrl="" />);
    await press('open settings');
    expect(screen.queryByRole('textbox', { name: 'group.addPlaceholder' })).not.toBeInTheDocument();

    getContent.mockReturnValue({ users: { [client.getUserId()]: 50 }, invite: 50 });
    await act(async () => on.mock.calls.find(([event]) => event === 'RoomState.update')?.[1]());
    expect(screen.getByRole('textbox', { name: 'group.addPlaceholder' })).toBeVisible();
  });

  test('retains the edited name until it is discarded after rename permission is lost', async () => {
    const { save, type } = await renderName({ displayName: ' Team ' });
    type('New team name');
    await press('stage photo');

    getContent.mockReturnValue({ state_default: 50, users_default: 0, events: { 'm.room.avatar': 0 } });
    await act(async () => on.mock.calls.find(([event]) => event === 'RoomState.update')?.[1]());
    expect(screen.getByText('New team name')).toBeInTheDocument();
    expect(screen.queryByLabelText('group.nameLabel')).not.toBeInTheDocument();
    expect(save).toBeDisabled();

    fireEvent.click(screen.getByRole('button', { name: 'crd-common:unsavedChanges.discard' }));
    expect(screen.getByText('Team')).toBeInTheDocument();
    expect(save).toBeEnabled();
    await act(async () => save.click());
    expect(client.setRoomName).not.toHaveBeenCalled();
    expect(client.sendStateEvent).toHaveBeenCalledExactlyOnceWith(mxid, 'm.room.avatar', {
      url: 'mxc://hs.example/avatar',
    });
  });

  test('keeps the name edit when discarding a photo the member can no longer change', async () => {
    const { save, type } = await renderName();
    type('New team name');
    await press('stage photo');

    getContent.mockReturnValue({ state_default: 50, users_default: 0, events: { 'm.room.name': 0 } });
    await act(async () => on.mock.calls.find(([event]) => event === 'RoomState.update')?.[1]());
    expect(save).toBeDisabled();

    fireEvent.click(screen.getByRole('button', { name: 'crd-common:unsavedChanges.discard' }));
    // A crop callback that arrives after permission was lost cannot stage another photo.
    await press('stage photo');
    expect(save).toBeEnabled();
    await act(async () => save.click());
    expect(client.setRoomName).toHaveBeenCalledExactlyOnceWith(mxid, 'New team name');
    expect(client.sendStateEvent).not.toHaveBeenCalled();
  });

  test('shows a server refusal inside the open settings dialog', async () => {
    client.setRoomName.mockRejectedValueOnce(new MatrixError({ errcode: 'M_FORBIDDEN', error: 'Forbidden' }, 403));
    const { type, clickSave } = await renderName();
    type('New team name');
    await clickSave();
    expect(screen.getByRole('alert')).toHaveTextContent('Forbidden');
    expect(screen.getByLabelText('group.nameLabel')).toHaveValue('New team name');
  });

  test('an empty name field says that the group then shows the names of its members', async () => {
    const { field } = await renderName({ displayName: '' });
    const hint = screen.getByText('group.nameHint');
    expect(field.getAttribute('aria-describedby')).toBe(hint.id);
    expect(field).not.toHaveAttribute('aria-invalid');
  });

  test('a named group shows neither the hint nor an error', async () => {
    const { field, save } = await renderName();
    expect(field).toHaveValue('Team');
    expect(screen.queryByText('group.nameHint')).not.toBeInTheDocument();
    expect(field).not.toHaveAttribute('aria-describedby');
    expect(save).toBeEnabled();
  });

  test('reopening the dialog drops a name that was typed and not saved', async () => {
    const { type } = await renderName();
    type('ab');
    await press('close settings');
    await press('open settings');
    expect(screen.getByLabelText('group.nameLabel')).toHaveValue('Team');
    expect(screen.queryByText('group.nameLengthError')).not.toBeInTheDocument();
  });
});
