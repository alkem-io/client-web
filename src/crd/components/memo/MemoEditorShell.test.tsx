import { render, screen } from '@testing-library/react';
import { describe, expect, it, vi } from 'vitest';
import { MemoEditorShell } from './MemoEditorShell';

vi.mock('react-i18next', () => ({ useTranslation: () => ({ t: (key: string) => key }) }));

describe('MemoEditorShell', () => {
  it('labels the dialog with its title through the dialog primitive, with no error or warning logged', () => {
    const consoleError = vi.spyOn(console, 'error');
    const consoleWarn = vi.spyOn(console, 'warn');
    render(
      <MemoEditorShell open={true} onClose={vi.fn()} title={<span>Board decision</span>}>
        <p>editor</p>
      </MemoEditorShell>
    );
    expect(screen.getByRole('dialog', { name: 'Board decision' })).toBeInTheDocument();
    expect(consoleError).not.toHaveBeenCalled();
    expect(consoleWarn).not.toHaveBeenCalled();
    consoleError.mockRestore();
    consoleWarn.mockRestore();
  });
});
