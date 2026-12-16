import { act, fireEvent, render, screen } from '@testing-library/react';
import { afterEach, beforeEach, describe, expect, test, vi } from 'vitest';
import { GroupSettingsDialog } from '@/crd/components/chat/GroupSettingsDialog';
import { groupNameIssue } from './groupName';
import { useGroupSettings } from './useGroupSettings';

const room = '11111111-1111-4111-8111-111111111111';
const mxid = `!${room}:hs.example`;
const client = {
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
    ['', false, undefined],
    ['   ', false, undefined],
    ['', true, 'photoNeedsName'],
    ['   ', true, 'photoNeedsName'],
    ['ab', false, 'length'],
    ['  ab  ', false, 'length'],
    ['ab', true, 'length'],
    ['abc', false, undefined],
    ['abc', true, undefined],
    ['  abc  ', false, undefined],
    ['a'.repeat(128), false, undefined],
    ['a'.repeat(129), false, 'length'],
    // Counted in characters, as the server counts them, not in UTF-16 units.
    ['😀😀', false, 'length'],
    ['😀😀😀', false, undefined],
    ['😀'.repeat(128), false, undefined],
  ] as const)('the name %j of a group with a photo: %s gives %s', (name, hasPhoto, issue) => {
    expect(groupNameIssue(name, hasPhoto)).toBe(issue);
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
          members={[]}
          searchQuery={settings.searchQuery}
          onSearchChange={settings.onSearchChange}
          searchResults={[]}
          onAddMember={vi.fn()}
          onRemoveMember={vi.fn()}
          onLeaveGroup={vi.fn()}
          onSave={name => void settings.onSave(name)}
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

  test('clearing the name of a group with a photo is refused, because the photo needs a name', async () => {
    const { field, save, type, clickSave } = await renderName({ avatarUrl: 'https://example.org/photo.png' });
    type('   ');
    const error = screen.getByText('group.namePhotoError');
    expect(field).toHaveAttribute('aria-invalid', 'true');
    expect(field.getAttribute('aria-describedby')).toBe(error.id);
    expect(save).toBeDisabled();
    await clickSave();
    expect(client.setRoomName).not.toHaveBeenCalled();
  });

  test('an unnamed group cannot be given a photo until it has a name', async () => {
    const { save, type, clickSave } = await renderName({ displayName: '' });
    expect(screen.getByText('group.nameHint')).toBeInTheDocument();
    await press('stage photo');
    expect(screen.getByText('group.namePhotoError')).toBeInTheDocument();
    expect(save).toBeDisabled();
    await clickSave();
    expect(client.setRoomName).not.toHaveBeenCalled();
    expect(client.sendStateEvent).not.toHaveBeenCalled();
    type('Team');
    expect(screen.queryByText('group.namePhotoError')).not.toBeInTheDocument();
    expect(save).toBeEnabled();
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
