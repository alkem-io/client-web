import { render, screen, waitFor } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { beforeEach, describe, expect, test, vi } from 'vitest';
import { CustomizeSidebarConnector } from './CustomizeSidebarConnector';

vi.mock('react-i18next', () => ({
  useTranslation: () => ({
    t: (key: string, opts?: Record<string, unknown>) => (opts?.widget ? `${key}:${String(opts.widget)}` : key),
  }),
}));

const saveSidebar = vi.fn(async (_sidebar: readonly string[]) => {});
const widgetCheckbox = (widget: string) =>
  screen.queryByRole('checkbox', {
    name: `layout.column.sidebarDialog.toggleAriaLabel:layout.column.sidebarDialog.widgets.${widget}`,
  });
const renderConnector = (sidebar: readonly string[], level: 'L1' | 'L2' = 'L1') =>
  render(<CustomizeSidebarConnector sidebar={sidebar} onSaveSidebar={saveSidebar} level={level} />);
const openDialog = () => userEvent.click(screen.getByRole('button', { name: 'layout.customizeSidebar.button' }));
const save = () => userEvent.click(screen.getByRole('button', { name: 'layout.column.phaseLayout.save' }));

describe('CustomizeSidebarConnector', () => {
  beforeEach(() => saveSidebar.mockClear());

  test('pre-fills from the stored subspace plan and saves the edited list', async () => {
    renderConnector(['intent']);
    await openDialog();
    expect(widgetCheckbox('intent')).toBeChecked();
    await userEvent.click(widgetCheckbox('search')!);
    await save();
    await waitFor(() => expect(saveSidebar).toHaveBeenCalledExactlyOnceWith(['intent', 'search']));
  });

  test('keeps unavailable widgets in their original positions on L2', async () => {
    renderConnector(['intent', 'createSubspace', 'subspaceLinks', 'index'], 'L2');
    await openDialog();
    expect(widgetCheckbox('createSubspace')).not.toBeInTheDocument();
    expect(widgetCheckbox('subspaceLinks')).not.toBeInTheDocument();
    await userEvent.click(widgetCheckbox('search')!);
    await save();
    await waitFor(() =>
      expect(saveSidebar).toHaveBeenCalledExactlyOnceWith([
        'intent',
        'createSubspace',
        'subspaceLinks',
        'index',
        'search',
      ])
    );
  });

  test('carries top-level-only and unknown values through an L1 save', async () => {
    renderConnector(['intent', 'applicationButton', 'ZZZ']);
    await openDialog();
    expect(widgetCheckbox('applicationButton')).not.toBeInTheDocument();
    await save();
    await waitFor(() => expect(saveSidebar).toHaveBeenCalledExactlyOnceWith(['intent', 'applicationButton', 'ZZZ']));
  });

  test('offers the thirteen L1 widgets even for an empty plan', async () => {
    renderConnector([]);
    await openDialog();
    expect(screen.getAllByRole('checkbox')).toHaveLength(13);
  });

  test('uses the latest save action if the stage order changes while the dialog is open', async () => {
    const { rerender } = renderConnector(['intent']);
    await openDialog();
    const latestSave = vi.fn(async (_sidebar: readonly string[]) => {});
    rerender(<CustomizeSidebarConnector sidebar={['intent']} onSaveSidebar={latestSave} level="L1" />);
    await save();
    await waitFor(() => expect(latestSave).toHaveBeenCalledExactlyOnceWith(['intent']));
    expect(saveSidebar).not.toHaveBeenCalled();
  });

  test('is disabled while a structural change is in flight', () => {
    render(<CustomizeSidebarConnector sidebar={[]} onSaveSidebar={saveSidebar} level="L1" busy={true} />);
    expect(screen.getByRole('button', { name: 'layout.customizeSidebar.button' })).toBeDisabled();
  });
});
