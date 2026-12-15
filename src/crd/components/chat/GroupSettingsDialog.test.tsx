import { fireEvent, render, screen, within } from '@testing-library/react';
import { describe, expect, test, vi } from 'vitest';
import { GroupSettingsDialog } from './GroupSettingsDialog';
import { NewChatDialog } from './NewChatDialog';

vi.mock('react-i18next', () => ({
  useTranslation: () => ({ t: (key: string) => key }),
}));
vi.mock('@/crd/primitives/avatar');

const renderDialog = (searchQuery = '', searchResults: { id: string; displayName: string }[] = []) =>
  render(
    <GroupSettingsDialog
      open={true}
      onOpenChange={vi.fn()}
      displayName="Team"
      members={[
        { id: 'me', name: 'Me', isCurrentUser: true, presence: 'online', statusMessage: 'Focusing' },
        { id: 'ann', name: 'Ann', presence: 'busy', statusMessage: 'Back at 3' },
        { id: 'bob', name: 'Bob', presence: 'unknown' },
      ]}
      searchQuery={searchQuery}
      onSearchChange={vi.fn()}
      searchResults={searchResults}
      onAddMember={vi.fn()}
      onRemoveMember={vi.fn()}
      onLeaveGroup={vi.fn()}
      onSave={vi.fn()}
    />
  );

const rowOf = (name: string) => screen.getByText(name).closest('li') as HTMLElement;

describe('GroupSettingsDialog members', () => {
  test("each member's avatar carries their availability dot, and a set status message sits under the name", () => {
    renderDialog();
    const ann = rowOf('Ann');
    expect(within(ann).getByRole('img', { name: 'presence.busy' })).toBeInTheDocument();
    expect(within(ann).getByText('Back at 3')).toHaveAttribute('title', 'Back at 3');
  });

  test('your own row shows your status too', () => {
    renderDialog();
    const me = rowOf('Me');
    expect(within(me).getByRole('img', { name: 'presence.online' })).toBeInTheDocument();
    expect(within(me).getByText('Focusing')).toBeInTheDocument();
  });

  test('a member with unknown availability and no status message gets neither', () => {
    renderDialog();
    expect(within(rowOf('Bob')).queryByRole('img')).not.toBeInTheDocument();
    // The name column holds the name line alone.
    expect(screen.getByText('Bob').parentElement?.children).toHaveLength(1);
  });

  test('the add-member results expand within the group settings dialog', () => {
    renderDialog('ali', [{ id: 'alice', displayName: 'Alice' }]);
    const results = screen.getByRole('button', { name: /Alice/ }).closest('ul');
    expect(results).toHaveClass('overflow-y-auto');
    expect(results?.parentElement).not.toHaveClass('absolute');
  });
});

describe('GroupSettingsDialog name', () => {
  const renderName = ({ displayName = 'Team', hasPhoto = false, avatarDirty = false } = {}) => {
    const onSave = vi.fn();
    render(
      <GroupSettingsDialog
        open={true}
        onOpenChange={vi.fn()}
        displayName={displayName}
        hasPhoto={hasPhoto}
        avatarDirty={avatarDirty}
        members={[]}
        searchQuery=""
        onSearchChange={vi.fn()}
        searchResults={[]}
        onAddMember={vi.fn()}
        onRemoveMember={vi.fn()}
        onLeaveGroup={vi.fn()}
        onSave={onSave}
      />
    );
    const field = screen.getByLabelText('group.nameLabel');
    const save = screen.getByRole('button', { name: 'group.save' });
    const type = (value: string) => fireEvent.change(field, { target: { value } });
    return { onSave, field, save, type };
  };

  test.each([
    ['two characters', 'ab'],
    ['two characters between spaces', '  ab  '],
    ['129 characters', 'a'.repeat(129)],
  ])('a name of %s is refused in the dialog and never sent', (_case, name) => {
    const { onSave, field, save, type } = renderName();
    type(name);
    const error = screen.getByText('group.nameLengthError');
    expect(field).toHaveAttribute('aria-invalid', 'true');
    expect(field.getAttribute('aria-describedby')).toBe(error.id);
    expect(save).toBeDisabled();
    save.click();
    expect(onSave).not.toHaveBeenCalled();
  });

  test.each([
    ['three characters', 'abc'],
    ['128 characters', 'a'.repeat(128)],
    // Length is counted in characters, as the server counts it, not in UTF-16 units.
    ['three emoji', '😀😀😀'],
  ])('a name of %s is saved', (_case, name) => {
    const { onSave, field, save, type } = renderName();
    type(name);
    expect(field).not.toHaveAttribute('aria-invalid');
    expect(screen.queryByText('group.nameLengthError')).not.toBeInTheDocument();
    expect(save).toBeEnabled();
    save.click();
    expect(onSave).toHaveBeenCalledExactlyOnceWith(name);
  });

  test('clearing the name of a group without a photo is saved as an empty name', () => {
    const { onSave, save, type } = renderName();
    type('');
    expect(screen.getByText('group.nameHint')).toBeInTheDocument();
    expect(save).toBeEnabled();
    save.click();
    expect(onSave).toHaveBeenCalledExactlyOnceWith('');
  });

  test('clearing the name of a group with a photo is refused, because the photo needs a name', () => {
    const { onSave, field, save, type } = renderName({ hasPhoto: true });
    type('   ');
    const error = screen.getByText('group.namePhotoError');
    expect(field).toHaveAttribute('aria-invalid', 'true');
    expect(field.getAttribute('aria-describedby')).toBe(error.id);
    expect(save).toBeDisabled();
    save.click();
    expect(onSave).not.toHaveBeenCalled();
  });

  test('an unnamed group cannot be given a photo until it has a name', () => {
    const { onSave, save, type } = renderName({ displayName: '', hasPhoto: true, avatarDirty: true });
    expect(screen.getByText('group.namePhotoError')).toBeInTheDocument();
    expect(save).toBeDisabled();
    save.click();
    expect(onSave).not.toHaveBeenCalled();
    type('Team');
    expect(screen.queryByText('group.namePhotoError')).not.toBeInTheDocument();
    expect(save).toBeEnabled();
  });

  test('an empty name field says that the group then shows the names of its members', () => {
    const { field } = renderName({ displayName: '' });
    const hint = screen.getByText('group.nameHint');
    expect(field.getAttribute('aria-describedby')).toBe(hint.id);
    expect(field).not.toHaveAttribute('aria-invalid');
  });

  test('a named group shows neither the hint nor an error', () => {
    const { field, save } = renderName();
    expect(screen.queryByText('group.nameHint')).not.toBeInTheDocument();
    expect(field).not.toHaveAttribute('aria-describedby');
    expect(save).toBeEnabled();
  });
});

test('new chat search expands the dialog to show matches and lets the user add a match', () => {
  const onSelect = vi.fn();
  const match = { id: 'alice', displayName: 'Alice' };
  render(
    <NewChatDialog
      open={true}
      onOpenChange={vi.fn()}
      selectedUsers={[]}
      searchResults={[match]}
      searchQuery="ali"
      onSearchChange={vi.fn()}
      onSelect={onSelect}
      onRemove={vi.fn()}
      onCreate={vi.fn()}
    />
  );
  const results = within(screen.getByRole('dialog')).getByRole('list');
  expect(results.parentElement).not.toHaveClass('absolute');
  expect(results).toHaveClass('overflow-y-auto');
  within(results).getByRole('button', { name: /Alice/ }).click();
  expect(onSelect).toHaveBeenCalledWith(match);
});
