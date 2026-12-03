import { render } from '@testing-library/react';
import { expect, it, vi } from 'vitest';

const picker = vi.hoisted(() => vi.fn((_options: unknown) => ({ selectedTemplateId: undefined })));
vi.mock('@/main/crdPages/templates/loadCalloutTemplateFormValues', () => ({
  useLoadCalloutTemplateFormValues: () => async () => null,
}));
vi.mock('react-i18next', () => ({ useTranslation: () => ({ t: (key: string) => key }) }));
vi.mock('@/domain/space/context/useSpace', () => ({
  useSpace: () => ({ space: { accountId: 'account', levelZeroSpaceId: 'space' } }),
}));
vi.mock('@/main/crdPages/templates/useTemplatePicker', () => ({ useTemplatePicker: picker }));
vi.mock('@/crd/components/templates/TemplatePicker', () => ({ TemplatePicker: () => null }));
vi.mock('@/crd/components/dialogs/ConfirmationDialog', () => ({ ConfirmationDialog: () => null }));

import { TemplateImportConnector } from './TemplateImportConnector';

it('picks callout templates from the top-level space library, read by the picker only once it opens', () => {
  const props = { onOpenChange: vi.fn(), isFormDirty: false, onTemplateSelected: vi.fn() };
  const { rerender } = render(<TemplateImportConnector open={false} {...props} />);
  expect(picker).toHaveBeenLastCalledWith(
    expect.objectContaining({ allowedTypes: ['callout'], rootSpaceId: 'space', accountId: 'account', open: false })
  );

  rerender(<TemplateImportConnector open={true} {...props} />);
  expect(picker).toHaveBeenLastCalledWith(expect.objectContaining({ rootSpaceId: 'space', open: true }));
});
