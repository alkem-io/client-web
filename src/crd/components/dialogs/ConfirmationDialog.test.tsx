import { fireEvent, render, screen } from '@testing-library/react';
import { describe, expect, test, vi } from 'vitest';
import { ConfirmationDialog } from './ConfirmationDialog';

vi.mock('react-i18next', () => ({
  useTranslation: () => ({ t: (key: string) => key }),
}));

const pressCtrlEnter = (element: Element) => fireEvent.keyDown(element, { key: 'Enter', ctrlKey: true });

const texts = { open: true, title: 'Title', description: 'Description', cancelLabel: 'Cancel' };

describe('ConfirmationDialog — submit shortcut', () => {
  test('confirms once and closes, even with the focus on Cancel', () => {
    const onConfirm = vi.fn();
    const onCancel = vi.fn();
    const onOpenChange = vi.fn();
    render(
      <ConfirmationDialog
        {...texts}
        variant="destructive"
        confirmLabel="Delete"
        onConfirm={onConfirm}
        onCancel={onCancel}
        onOpenChange={onOpenChange}
      />
    );

    pressCtrlEnter(screen.getByRole('button', { name: 'Cancel' }));

    expect(onConfirm).toHaveBeenCalledTimes(1);
    expect(onCancel).not.toHaveBeenCalled();
    expect(onOpenChange).toHaveBeenCalledExactlyOnceWith(false);
  });

  test.each([{ confirmDisabled: true }, { loading: true }])('does nothing with %o', state => {
    const onConfirm = vi.fn();
    render(
      <ConfirmationDialog {...texts} {...state} confirmLabel="Delete" onConfirm={onConfirm} onOpenChange={vi.fn()} />
    );

    pressCtrlEnter(screen.getByRole('alertdialog'));

    expect(onConfirm).not.toHaveBeenCalled();
  });

  test.each([
    { saveDisabled: false, saves: 1 },
    { saveDisabled: true, saves: 0 },
  ])('in the discard form saves and never discards (saveDisabled: $saveDisabled)', ({ saveDisabled, saves }) => {
    const onSave = vi.fn();
    const onDiscard = vi.fn();
    render(
      <ConfirmationDialog
        {...texts}
        variant="discard"
        saveLabel="Save"
        discardLabel="Discard"
        saveDisabled={saveDisabled}
        onSave={onSave}
        onDiscard={onDiscard}
        onOpenChange={vi.fn()}
      />
    );

    pressCtrlEnter(screen.getByRole('button', { name: 'Discard' }));

    expect(onSave).toHaveBeenCalledTimes(saves);
    expect(onDiscard).not.toHaveBeenCalled();
  });
});
