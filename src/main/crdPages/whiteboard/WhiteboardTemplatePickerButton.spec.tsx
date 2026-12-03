import { act, fireEvent, render, screen, waitFor } from '@testing-library/react';
import { beforeEach, describe, expect, it, vi } from 'vitest';

const h = vi.hoisted(() => ({
  selectedTemplateId: null as string | null,
  selectedTemplateContent: null as { type: 'whiteboard'; sourceWhiteboardId: string } | null,
  clearSelection: vi.fn(),
  onImport: vi.fn(async () => {}),
  // The space the button sits in (undefined: outside a space, e.g. the public whiteboard route).
  levelZeroSpaceId: undefined as string | undefined,
  openPicker: vi.fn(),
  loadSpaceTemplates: vi.fn((_spaceId?: string) => ({ data: undefined })),
}));

vi.mock('react-i18next', () => ({ useTranslation: () => ({ t: (key: string) => key }) }));
vi.mock('@/domain/space/context/useSpace', () => ({
  useSpace: () => ({ space: { accountId: undefined, levelZeroSpaceId: h.levelZeroSpaceId } }),
}));
vi.mock('@/main/crdPages/templates/useTemplatePicker', () => ({
  useTemplatePicker: ({
    onOpenChange,
    rootSpaceId,
  }: {
    onOpenChange: (open: boolean) => void;
    rootSpaceId?: string;
  }) => ({
    selectedTemplateId: h.selectedTemplateId,
    selectedTemplateContent: h.selectedTemplateContent,
    clearSelection: h.clearSelection,
    openPicker: () => {
      h.openPicker();
      h.loadSpaceTemplates(rootSpaceId);
      onOpenChange(true);
    },
    pickerProps: {},
  }),
}));
vi.mock('@/crd/components/templates/TemplatePicker', () => ({ TemplatePicker: () => null }));
vi.mock('@/crd/primitives/button', () => ({
  Button: ({ children, ...props }: React.ButtonHTMLAttributes<HTMLButtonElement>) => (
    <button type="button" {...props}>
      {children}
    </button>
  ),
}));
vi.mock('@/crd/primitives/skeleton', () => ({ Skeleton: () => null }));

import { WhiteboardTemplatePickerButton } from './WhiteboardTemplatePickerButton';

describe('WhiteboardTemplatePickerButton', () => {
  beforeEach(() => {
    vi.clearAllMocks();
    h.selectedTemplateId = null;
    h.selectedTemplateContent = null;
    h.levelZeroSpaceId = 'space';
  });

  it('consumes each selection independently, including selecting the same template twice', async () => {
    const view = render(<WhiteboardTemplatePickerButton onImport={h.onImport} />);

    h.selectedTemplateId = 'template-1';
    h.selectedTemplateContent = { type: 'whiteboard', sourceWhiteboardId: 'source-whiteboard' };
    view.rerender(<WhiteboardTemplatePickerButton onImport={h.onImport} />);
    await waitFor(() => expect(h.onImport).toHaveBeenCalledTimes(1));
    expect(h.clearSelection).toHaveBeenCalledTimes(1);

    await act(async () => {});
    h.selectedTemplateId = null;
    h.selectedTemplateContent = null;
    view.rerender(<WhiteboardTemplatePickerButton onImport={h.onImport} />);

    h.selectedTemplateId = 'template-1';
    h.selectedTemplateContent = { type: 'whiteboard', sourceWhiteboardId: 'source-whiteboard' };
    view.rerender(<WhiteboardTemplatePickerButton onImport={h.onImport} />);

    await waitFor(() => expect(h.onImport).toHaveBeenCalledTimes(2));
    expect(h.clearSelection).toHaveBeenCalledTimes(2);
  });

  it('in a space the button opens the picker with the space templates as a source', () => {
    render(<WhiteboardTemplatePickerButton onImport={h.onImport} />);
    fireEvent.click(screen.getByRole('button', { name: 'buttons.find-template' }));
    expect(h.openPicker).toHaveBeenCalledTimes(1);
    expect(h.loadSpaceTemplates).toHaveBeenLastCalledWith('space');
    expect(screen.queryByText('tabs.unavailable')).not.toBeInTheDocument();
  });

  it('outside a space the picker opens with its other sources', () => {
    h.levelZeroSpaceId = undefined;
    render(<WhiteboardTemplatePickerButton onImport={h.onImport} />);
    fireEvent.click(screen.getByRole('button', { name: 'buttons.find-template' }));
    expect(h.openPicker).toHaveBeenCalledTimes(1);
    expect(screen.queryByText('tabs.unavailable')).not.toBeInTheDocument();
  });
});
