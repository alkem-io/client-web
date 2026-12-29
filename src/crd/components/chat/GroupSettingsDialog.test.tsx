import { fireEvent, render, screen, within } from '@testing-library/react';
import { describe, expect, test, vi } from 'vitest';
import type { NewTabLinks } from '@/crd/components/common/MarkdownContent';
import { GroupSettingsDialog } from './GroupSettingsDialog';
import { NewChatDialog } from './NewChatDialog';
import type { GroupNameIssue } from './types';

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
      name="Team"
      onNameChange={vi.fn()}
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

  describe('profile links', () => {
    const profileUrl = `${window.location.origin}/user/ann`;
    // Without onRemoveMember: someone who may not manage the group.
    const renderMembers = (newTabLinks?: NewTabLinks, onRemoveMember?: (id: string) => void) =>
      render(
        <GroupSettingsDialog
          open={true}
          onOpenChange={vi.fn()}
          displayName="Team"
          name="Team"
          members={[
            { id: 'me', name: 'Me', isCurrentUser: true, profileUrl: `${window.location.origin}/user/me` },
            { id: 'ann', name: 'Ann', profileUrl },
            { id: 'bob', name: 'Bob' },
          ]}
          newTabLinks={newTabLinks}
          searchQuery=""
          onSearchChange={vi.fn()}
          searchResults={[]}
          onRemoveMember={onRemoveMember}
          onLeaveGroup={vi.fn()}
        />
      );

    test('a name with a profile address links to it in a new tab, and one without stays plain text', () => {
      renderMembers();
      const link = screen.getByRole('link', { name: 'Ann' });
      expect(link).toHaveAttribute('href', profileUrl);
      expect(link).toHaveAttribute('target', '_blank');
      expect(link).toHaveAttribute('rel', 'noopener noreferrer');
      expect(within(rowOf('Bob')).queryByRole('link')).not.toBeInTheDocument();
    });

    test('your own name links too, with the "you" label outside the link', () => {
      renderMembers();
      expect(screen.getByRole('link', { name: 'Me' })).toBeInTheDocument();
      expect(rowOf('Me')).toHaveTextContent('Me (group.you)');
    });

    test("a link to the app's own site stays in the same view when only external links open a new tab", () => {
      renderMembers('external');
      const link = screen.getByRole('link', { name: 'Ann' });
      expect(link).toHaveAttribute('href', profileUrl);
      expect(link).not.toHaveAttribute('target');
      expect(link).not.toHaveAttribute('rel');
    });

    test.each([{ metaKey: true }, { ctrlKey: true }])('%o with Enter on a link does not save the group', chord => {
      const onSave = vi.fn();
      render(
        <GroupSettingsDialog
          open={true}
          onOpenChange={vi.fn()}
          displayName="Team"
          name="Crew"
          onNameChange={vi.fn()}
          members={[{ id: 'ann', name: 'Ann', profileUrl }]}
          searchQuery=""
          onSearchChange={vi.fn()}
          searchResults={[]}
          onLeaveGroup={vi.fn()}
          onSave={onSave}
        />
      );
      // Not cancelled: the browser still opens the link in a new tab.
      expect(fireEvent.keyDown(screen.getByRole('link', { name: 'Ann' }), { key: 'Enter', ...chord })).toBe(true);
      expect(onSave).not.toHaveBeenCalled();
    });

    test('Remove sits outside the link and still asks for confirmation', () => {
      const onRemoveMember = vi.fn();
      renderMembers('all', onRemoveMember);
      const remove = within(rowOf('Ann')).getByRole('button', { name: 'group.removeMemberAria' });
      expect(remove.closest('a')).toBeNull();
      fireEvent.click(remove);
      expect(screen.getByText('group.removeMemberConfirm.title')).toBeInTheDocument();
      expect(onRemoveMember).not.toHaveBeenCalled();
    });
  });
});

// The rules that decide `nameIssue` belong to the consumer; they are tested with the dialog in
// `src/main/crdPages/unifiedChat/groupNameField.test.tsx`. These cover what the dialog renders for each state.
describe('GroupSettingsDialog name', () => {
  const renderName = ({
    displayName = 'Team',
    name = displayName,
    nameIssue,
  }: {
    displayName?: string;
    name?: string;
    nameIssue?: GroupNameIssue;
  } = {}) => {
    const onSave = vi.fn();
    const onNameChange = vi.fn();
    render(
      <GroupSettingsDialog
        open={true}
        onOpenChange={vi.fn()}
        displayName={displayName}
        name={name}
        onNameChange={onNameChange}
        nameIssue={nameIssue}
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
    return { onSave, onNameChange, field, save };
  };

  test('an invalid name shows its error and cannot be saved', () => {
    const { onSave, field, save } = renderName({ name: 'ab', nameIssue: 'length' });
    const error = screen.getByText('group.nameLengthError');
    expect(error).toHaveAttribute('role', 'alert');
    expect(field).toHaveAttribute('aria-invalid', 'true');
    expect(field.getAttribute('aria-describedby')).toBe(error.id);
    expect(screen.queryByText('group.nameHint')).not.toBeInTheDocument();
    expect(save).toBeDisabled();
    save.click();
    expect(onSave).not.toHaveBeenCalled();
  });

  test('a name without an issue is shown in the field and saved as it stands', () => {
    const { onSave, field, save } = renderName({ name: ' New name ' });
    expect(field).toHaveValue(' New name ');
    expect(field).not.toHaveAttribute('aria-invalid');
    expect(field).not.toHaveAttribute('aria-describedby');
    expect(save).toBeEnabled();
    save.click();
    expect(onSave).toHaveBeenCalledExactlyOnceWith(' New name ');
  });

  test('typing reports the new value and leaves the field as the consumer set it', () => {
    const { onNameChange, field } = renderName();
    fireEvent.change(field, { target: { value: 'Crew' } });
    expect(onNameChange).toHaveBeenCalledExactlyOnceWith('Crew');
    expect(field).toHaveValue('Team');
  });

  const renderReadOnly = (name: string) =>
    render(
      <GroupSettingsDialog
        open={true}
        onOpenChange={vi.fn()}
        displayName={name}
        name={name}
        members={[]}
        searchQuery=""
        onSearchChange={vi.fn()}
        searchResults={[]}
        onLeaveGroup={vi.fn()}
      />
    );

  test('someone who may not rename the group sees its name as text, not as a field', () => {
    renderReadOnly('Team');
    expect(screen.getByText('group.nameLabel')).toBeInTheDocument();
    expect(screen.getByText('Team')).toBeInTheDocument();
    expect(screen.queryByRole('textbox')).not.toBeInTheDocument();
    // The dialog itself takes the focus, not its first button, "Leave group".
    expect(screen.getByRole('dialog')).toHaveFocus();
  });

  test('someone who may not rename a group without a name sees no name section', () => {
    renderReadOnly('');
    expect(screen.queryByText('group.nameLabel')).not.toBeInTheDocument();
    expect(screen.queryByRole('textbox')).not.toBeInTheDocument();
  });

  test.each([
    ['empty', ''],
    ['only spaces', '   '],
  ])('a name that is %s and has no issue says that the group then shows the names of its members', (_case, name) => {
    const { field, save } = renderName({ name });
    const hint = screen.getByText('group.nameHint');
    expect(hint).not.toHaveAttribute('role');
    expect(field.getAttribute('aria-describedby')).toBe(hint.id);
    expect(field).not.toHaveAttribute('aria-invalid');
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
