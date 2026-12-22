import { render, screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { expect, it, vi } from 'vitest';
import { VCPromptGraphCard } from './VCPromptGraphCard';
import type { VcPromptGraphCardProps } from './VCPromptGraphCard.types';

vi.mock('react-i18next', () => ({ useTranslation: () => ({ t: (key: string) => key }) }));
vi.mock('@/crd/forms/markdown/MarkdownEditor', () => ({
  MarkdownEditor: ({ value, onChange }: { value: string; onChange: (value: string) => void }) => (
    <textarea aria-label="prompt" value={value} onChange={event => onChange(event.target.value)} />
  ),
}));

const props = {
  nodes: [
    {
      name: 'check_input',
      system: false,
      prompt: 'Saved instructions',
      outputProperties: [{ name: 'complete', type: 'boolean', optional: false, description: '' }],
    },
  ],
  onChangeNodePrompt: vi.fn(),
  onSave: vi.fn(),
  onReset: vi.fn(),
  dirty: false,
  status: { kind: 'idle' },
  editingEnabled: true,
  canTogglePlatformSetting: false,
  labels: { save: 'Save', saving: 'Saving', saved: 'Saved', retry: 'Retry' },
} satisfies VcPromptGraphCardProps;

it('keeps prompts editable and renders output properties read-only without a schema editing callback', async () => {
  render(<VCPromptGraphCard {...props} />);
  await userEvent.click(screen.getByRole('button', { name: 'Check Input' }));
  expect(screen.getByText('complete')).toBeInTheDocument();
  expect(screen.queryByRole('textbox', { name: 'vc.promptGraph.properties.name' })).not.toBeInTheDocument();
  expect(screen.queryByRole('button', { name: 'vc.promptGraph.properties.add' })).not.toBeInTheDocument();
  await userEvent.type(screen.getByRole('textbox', { name: 'prompt' }), '!');
  expect(props.onChangeNodePrompt).toHaveBeenLastCalledWith('check_input', 'Saved instructions!');
});

it('retains the legacy output editor when supplied a schema editing callback', async () => {
  render(<VCPromptGraphCard {...props} onChangeNodeProperties={vi.fn()} />);
  await userEvent.click(screen.getByRole('button', { name: 'Check Input' }));
  expect(screen.getByRole('textbox', { name: 'vc.promptGraph.properties.name' })).toHaveValue('complete');
  expect(screen.getByRole('button', { name: 'vc.promptGraph.properties.add' })).toBeInTheDocument();
});
