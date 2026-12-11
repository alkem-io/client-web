/** @vitest-environment jsdom */
import { fireEvent, render, screen, waitFor } from '@testing-library/react';
import { beforeEach, describe, expect, it, vi } from 'vitest';
import type { ClassificationTemplateFormProps, ClassificationTemplateValueRow } from '@/crd/components/templates/types';

// The keys a classification template's values are created under.
const harness = vi.hoisted(() => ({ createTemplate: vi.fn(), onSaved: vi.fn() }));

vi.mock('react-i18next', () => ({ useTranslation: () => ({ t: (key: string) => key }) }));
vi.mock('@/core/ui/notifications/useNotification', () => ({ useNotification: () => vi.fn() }));
vi.mock('@/core/logging/sentry/log', () => ({ error: vi.fn() }));
vi.mock('@apollo/client', async importOriginal => ({
  ...(await importOriginal<typeof import('@apollo/client')>()),
  useApolloClient: () => ({
    query: vi.fn(async () => ({ data: { node: null } })),
    cache: { evict: vi.fn(), gc: vi.fn() },
  }),
}));
vi.mock('@/core/apollo/generated-v2/apollo-hooks', async importOriginal => ({
  ...(await importOriginal<typeof import('@/core/apollo/generated-v2/apollo-hooks')>()),
  useCalloutCopyDocumentDraftMutation: () => [vi.fn()],
  useRequestVisualUploadMutation: () => [vi.fn()],
  useWhiteboardCreateDraftMutation: () => [vi.fn()],
  useWhiteboardDeleteDocumentMutation: () => [vi.fn()],
  useWhiteboardDraftSourceDefaultLazyQuery: () => [vi.fn()],
  useNativeDeleteManagedTemplateMutation: () => [vi.fn()],
  useNativeCreateManagedTemplateMutation: () => [harness.createTemplate],
  useNativeUpdateManagedTemplateMutation: () => [vi.fn()],
  useSettingsSaveAsResolveSourceLazyQuery: () => [vi.fn(), {}],
  useSettingsCaptureTemplateMutation: () => [vi.fn()],
  useSettingsUpdateTemplatePostMutation: () => [vi.fn()],
}));
vi.mock('@/crd/forms/markdown/MarkdownEditor', () => ({ MarkdownEditor: () => null }));

// The value editor stand-in fills the rows as a user would.
const typed: { rows: ClassificationTemplateValueRow[] } = { rows: [] };
vi.mock('@/crd/components/templates/forms/ClassificationTemplateForm', () => ({
  ClassificationTemplateForm: ({ value, onChange }: ClassificationTemplateFormProps) => (
    <button type="button" onClick={() => onChange({ ...value, values: typed.rows })}>
      Fill values
    </button>
  ),
}));

import { useTemplateForms } from '../useTemplateForms';

function Harness() {
  const forms = useTemplateForms({ templatesSetId: 'unused', scopeId: 'library-1', onSaved: harness.onSaved });
  return (
    <>
      <button type="button" onClick={() => forms.openCreate('classification')}>
        Create new
      </button>
      <button
        type="button"
        onClick={() => forms.onCommonChange({ name: 'Sector', description: 'A vocabulary', tags: [] })}
      >
        Fill template
      </button>
      {forms.perTypeFormSlot}
      <button type="button" onClick={forms.onSubmit}>
        Save
      </button>
    </>
  );
}

const sentValues = async (rows: ClassificationTemplateValueRow[]) => {
  typed.rows = rows;
  render(<Harness />);
  fireEvent.click(screen.getByRole('button', { name: 'Create new' }));
  fireEvent.click(screen.getByRole('button', { name: 'Fill template' }));
  fireEvent.click(screen.getByRole('button', { name: 'Fill values' }));
  fireEvent.click(screen.getByRole('button', { name: 'Save' }));
  await waitFor(() => expect(harness.createTemplate).toHaveBeenCalled());
  return harness.createTemplate.mock.calls[0][0].variables.init.choiceSet.values;
};

describe('useTemplateForms: keys of new classification values', () => {
  beforeEach(() => {
    vi.clearAllMocks();
    harness.createTemplate.mockResolvedValue({ data: { createTemplate: { node: { id: 'template-1' } } } });
  });

  it('derives a clean key from the label of a value without a custom id, and keeps the label as typed', async () => {
    expect(
      await sentValues([
        { label: 'Climate Action' },
        { label: 'Énergie & Été' },
        { label: '  SDG 13 · Climate!  ' },
        { label: 'Kept', id: ' My Own Id ' },
        { label: '   ' },
      ])
    ).toEqual([
      { key: 'climate-action', value: 'Climate Action' },
      { key: 'energie-ete', value: 'Énergie & Été' },
      { key: 'sdg-13-climate', value: 'SDG 13 · Climate!' },
      { key: 'My Own Id', value: 'Kept' },
    ]);
  });

  it('gives a derived key a number when another value of the set already has it', async () => {
    expect(
      await sentValues([
        { label: 'Energy' },
        { label: 'energy' },
        { label: 'Énergy' },
        { label: 'Water' },
        { label: 'Rivers', id: 'water' },
      ])
    ).toEqual([
      { key: 'energy', value: 'Energy' },
      { key: 'energy-2', value: 'energy' },
      { key: 'energy-3', value: 'Énergy' },
      { key: 'water-2', value: 'Water' },
      { key: 'water', value: 'Rivers' },
    ]);
  });

  it('keeps a derived key within the length the server stores, and keeps a label without Latin characters', async () => {
    const long = `Long label ${'abcdefghij '.repeat(12)}end`;
    const [first, second, third] = await sentValues([{ label: long }, { label: `${long} too` }, { label: '日本' }]);
    expect(first.value).toBe(long);
    expect(first.key).toHaveLength(120);
    expect(second.key).toBe(`${first.key}-2`);
    expect(third).toEqual({ key: '日本', value: '日本' });
  });
});
