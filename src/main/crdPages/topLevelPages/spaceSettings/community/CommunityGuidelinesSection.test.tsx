import { fireEvent, render, screen } from '@testing-library/react';
import { describe, expect, it, vi } from 'vitest';
import { CommunityGuidelinesSection } from './CommunityGuidelinesSection';
import type { UseCommunityGuidelinesDataResult } from './useCommunityGuidelinesData';

// Upstream CommunityGuidelinesSection.test.tsx, ported to the native section: the native template actions open the
// native template picker and the save-as dialog.

vi.mock('react-i18next', () => {
  const t = (key: string) => key;
  return { useTranslation: () => ({ t }) };
});

const editorProps = vi.hoisted(() => ({ referencesKey: undefined as unknown }));
vi.mock('@/crd/components/space/settings/CommunityGuidelinesEditor', () => ({
  CommunityGuidelinesEditor: ({ referencesKey }: { referencesKey?: unknown }) => {
    editorProps.referencesKey = referencesKey;
    return null;
  },
}));
vi.mock('@/crd/components/space/settings/CommunityGuidelinesPreview', () => ({
  CommunityGuidelinesPreview: ({ onEdit }: { onEdit: () => void }) => (
    <button type="button" onClick={onEdit}>
      edit guidelines
    </button>
  ),
}));
vi.mock('@/crd/components/space/settings/SettingsEditorDialog', () => ({
  SettingsEditorDialog: ({
    open,
    children,
    headerActions,
  }: {
    open: boolean;
    children: React.ReactNode;
    headerActions?: React.ReactNode;
  }) =>
    open ? (
      <div>
        {headerActions}
        {children}
      </div>
    ) : null,
}));
vi.mock('@/crd/components/templates/TemplateFormDialog', () => ({ TemplateFormDialog: () => null }));
const picker = vi.hoisted(() => ({ open: false }));
vi.mock('@/crd/components/templates/TemplatePicker', () => ({
  TemplatePicker: ({ open }: { open: boolean }) => {
    picker.open = open;
    return null;
  },
}));
vi.mock('@/core/apollo/generated-v2/apollo-hooks', () => ({
  useSpaceSettingsCreateGuidelinesTemplateMutation: () => [vi.fn()],
  useSpaceSettingsGuidelinesTemplateLazyQuery: () => [vi.fn()],
  useSpaceSettingsUpdateGuidelinesTemplateMutation: () => [vi.fn()],
}));
vi.mock('@/main/crdPages/markdown/useMarkdownEditorIntegration', () => ({
  useMarkdownEditorIntegration: () => ({}),
}));
vi.mock('@/main/crdPages/templates/settingsTemplates/useReportTemplateFailure', () => ({
  useReportTemplateFailure: () => vi.fn(),
}));
vi.mock('@/main/crdPages/templates/settingsTemplates/useSettingsPostTemplatePicker', () => ({
  useNativeTemplatePickerSources: () => [],
}));
const openSaveAs = vi.hoisted(() => vi.fn());
vi.mock('@/main/crdPages/templates/useSaveAsTemplate', () => ({
  useSaveAsTemplate: () => ({ form: {}, openSaveAs }),
}));

const guidelines = (resetGeneration: number): UseCommunityGuidelinesDataResult => ({
  value: { title: 'Guidelines', body: '', references: [] },
  loading: false,
  submitting: false,
  isDirty: true,
  canSave: true,
  onChange: vi.fn(),
  onSave: vi.fn(),
  onReset: vi.fn(),
  resetGeneration,
  onApplyTemplate: vi.fn(),
  hasContent: true,
  onReferenceFileUpload: vi.fn(),
  referenceUploading: false,
  referenceUploadAccept: undefined,
});

describe('CommunityGuidelinesSection — Discard', () => {
  it("keys the references editor on the data hook's resetGeneration", () => {
    const { rerender } = render(<CommunityGuidelinesSection guidelines={guidelines(7)} markdown={{}} />);
    fireEvent.click(screen.getByRole('button', { name: 'edit guidelines' }));

    expect(editorProps.referencesKey).toBe(7);
    rerender(<CommunityGuidelinesSection guidelines={guidelines(8)} markdown={{}} />);
    expect(editorProps.referencesKey).toBe(8);
  });
});

describe('CommunityGuidelinesSection — template actions', () => {
  it('disables Apply template and Save as template while an upload runs', () => {
    picker.open = false;
    openSaveAs.mockClear();
    render(
      <CommunityGuidelinesSection
        guidelines={{ ...guidelines(1), hasContent: false, referenceUploading: true }}
        rootSpaceId="space-1"
        markdown={{}}
      />
    );
    fireEvent.click(screen.getByRole('button', { name: 'edit guidelines' }));

    const apply = screen.getByRole('button', { name: 'community.guidelines.applyTemplate' });
    const saveAs = screen.getByRole('button', { name: 'community.guidelines.saveAsTemplate' });
    expect(apply).toBeDisabled();
    expect(saveAs).toBeDisabled();
    fireEvent.click(apply);
    fireEvent.click(saveAs);
    expect(picker.open).toBe(false);
    expect(openSaveAs).not.toHaveBeenCalled();
  });

  it('enables both when no upload runs, and each click opens its native action', () => {
    render(
      <CommunityGuidelinesSection
        guidelines={{ ...guidelines(1), hasContent: false }}
        rootSpaceId="space-1"
        markdown={{}}
      />
    );
    fireEvent.click(screen.getByRole('button', { name: 'edit guidelines' }));

    const apply = screen.getByRole('button', { name: 'community.guidelines.applyTemplate' });
    const saveAs = screen.getByRole('button', { name: 'community.guidelines.saveAsTemplate' });
    expect(apply).toBeEnabled();
    expect(saveAs).toBeEnabled();

    fireEvent.click(apply);
    expect(picker.open).toBe(true);
    fireEvent.click(saveAs);
    expect(openSaveAs).toHaveBeenCalledWith(
      expect.objectContaining({ kind: 'communityGuidelines', title: 'Guidelines' })
    );
  });
});
