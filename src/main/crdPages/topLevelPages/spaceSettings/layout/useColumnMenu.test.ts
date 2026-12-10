import { renderHook } from '@testing-library/react';
import { expect, test, vi } from 'vitest';
import type { PhaseLayoutInput } from '@/crd/components/space/settings/SpaceSettingsLayoutView.types';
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

const layout: PhaseLayoutInput = { descriptionCollapsed: true, showPublishDetails: false, sidebar: ['intent'] };
const initialLayout: PhaseLayoutInput = { descriptionCollapsed: false, showPublishDetails: true, sidebar: [] };

test('uses the native presentation names without modifying visibility or a subspace sidebar', async () => {
  const { actions, saveStageSettings, onLayoutSaved } = renderMenu(false);
  await actions.onSaveLayout('stage', layout, initialLayout);
  expect(saveStageSettings).toHaveBeenCalledWith('stage', {
    description_display_mode: 'collapsed',
    show_publish_details: false,
  });
  expect(onLayoutSaved).toHaveBeenCalled();
});

test('saves the sidebar with its unknown values on a top-level stage', async () => {
  const { actions, saveStageSettings } = renderMenu(true);
  await actions.onSaveLayout(
    'stage',
    { ...layout, sidebarUnknown: [{ index: 1, value: 'future-widget' }] },
    initialLayout
  );
  expect(saveStageSettings).toHaveBeenCalledWith('stage', {
    description_display_mode: 'collapsed',
    show_publish_details: false,
    sidebar: ['intent', 'future-widget'],
  });
});

test('keeps a refused edit uncommitted in the buffer', async () => {
  const refusal = new Error('FORBIDDEN');
  const { actions, onLayoutSaved } = renderMenu(false, vi.fn().mockRejectedValue(refusal));
  await expect(actions.onSaveLayout('stage', layout, initialLayout)).rejects.toBe(refusal);
  expect(onLayoutSaved).not.toHaveBeenCalled();
});

test('does not send untouched presentation fields when only the top-level sidebar changes', async () => {
  const { actions, saveStageSettings } = renderMenu(true);
  await actions.onSaveLayout(
    'stage',
    { descriptionCollapsed: false, showPublishDetails: true, sidebar: [] },
    { descriptionCollapsed: false, showPublishDetails: true, sidebar: ['intent'] }
  );
  expect(saveStageSettings).toHaveBeenCalledExactlyOnceWith('stage', { sidebar: [] });
});

test('resends a reverted field after a save with an unknown outcome', async () => {
  const interruption = new Error('Connection interrupted');
  const save = vi.fn(async () => {}).mockRejectedValueOnce(interruption);
  const { actions } = renderMenu(false, save);

  await expect(
    actions.onSaveLayout('stage', { ...initialLayout, showPublishDetails: false }, initialLayout)
  ).rejects.toBe(interruption);
  await actions.onSaveLayout('stage', initialLayout, initialLayout);

  expect(save).toHaveBeenNthCalledWith(1, 'stage', { show_publish_details: false });
  expect(save).toHaveBeenNthCalledWith(2, 'stage', { show_publish_details: true });
});
