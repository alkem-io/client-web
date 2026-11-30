import { renderHook } from '@testing-library/react';
import { expect, test, vi } from 'vitest';
import { useColumnMenu } from './useColumnMenu';

vi.mock('@/core/ui/notifications/useNotification', () => ({ useNotification: () => vi.fn() }));

function renderMenu(includeSidebar: boolean, saveStageSettings = vi.fn(async () => {})) {
  const onLayoutSaved = vi.fn();
  const { result } = renderHook(() =>
    useColumnMenu({
      includeSidebar,
      saveStageSettings,
      changeActiveStage: vi.fn(),
      saveStageDetails: vi.fn(),
      onOpenDefaultCalloutTemplatePicker: vi.fn(),
      onSetAsDefaultCalloutTemplate: vi.fn(),
      onLayoutSaved,
    })
  );
  return { actions: result.current, saveStageSettings, onLayoutSaved };
}

const layout = { descriptionCollapsed: true, showPublishDetails: false, sidebar: ['intent'] } as const;

test('uses the native presentation names without modifying visibility or a subspace sidebar', async () => {
  const { actions, saveStageSettings, onLayoutSaved } = renderMenu(false);
  await actions.onSaveLayout('stage', { ...layout, sidebar: [...layout.sidebar] });
  expect(saveStageSettings).toHaveBeenCalledWith('stage', {
    description_display_mode: 'collapsed',
    show_publish_details: false,
  });
  expect(onLayoutSaved).toHaveBeenCalled();
});

test('saves the sidebar with its unknown values on a top-level stage', async () => {
  const { actions, saveStageSettings } = renderMenu(true);
  await actions.onSaveLayout('stage', {
    ...layout,
    sidebar: [...layout.sidebar],
    sidebarUnknown: [{ index: 1, value: 'future-widget' }],
  });
  expect(saveStageSettings).toHaveBeenCalledWith('stage', {
    description_display_mode: 'collapsed',
    show_publish_details: false,
    sidebar: ['intent', 'future-widget'],
  });
});

test('keeps a refused edit uncommitted in the buffer', async () => {
  const refusal = new Error('FORBIDDEN');
  const { actions, onLayoutSaved } = renderMenu(false, vi.fn().mockRejectedValue(refusal));
  await expect(actions.onSaveLayout('stage', { ...layout, sidebar: [...layout.sidebar] })).rejects.toBe(refusal);
  expect(onLayoutSaved).not.toHaveBeenCalled();
});
