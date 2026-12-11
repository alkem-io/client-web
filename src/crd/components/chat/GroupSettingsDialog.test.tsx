import { render, screen, within } from '@testing-library/react';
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
