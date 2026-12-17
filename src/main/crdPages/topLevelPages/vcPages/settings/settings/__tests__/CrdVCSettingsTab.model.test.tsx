import { act, render, screen, waitFor, within } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import type { Editor } from '@tiptap/react';
import i18next from 'i18next';
import { I18nextProvider } from 'react-i18next';
import { beforeEach, expect, it, vi } from 'vitest';
import common from '@/crd/i18n/common/common.en.json';
import settings from '@/crd/i18n/contributorSettings/contributorSettings.en.json';
import space from '@/crd/i18n/space/space.en.json';
import {
  SettingsUnsavedChangesContext,
  useSettingsUnsavedChanges,
} from '@/main/crdPages/topLevelPages/common/settingsUnsavedChanges';
import CrdVCSettingsTab from '../CrdVCSettingsTab';

const { source, updateAgent } = vi.hoisted(() => ({
  source: { engine: 'generic', config: {} as Record<string, unknown> },
  updateAgent: vi.fn(async (_input: unknown) => ({})),
}));
vi.mock('@/main/routing/urlResolver/useUrlResolver', () => ({ default: () => ({ vcId: 'vc-1' }) }));
vi.mock('@/main/crdPages/markdown/useNativeMarkdownUpload', () => ({ useNativeMarkdownUpload: () => ({}) }));
vi.mock('@/domain/community/userCurrent/useCurrentUserContext', () => ({
  useCurrentUserContext: () => ({ platformPrivilegeWrapper: undefined }),
}));
vi.mock('@/core/ui/notifications/useNotification', () => ({ useNotification: () => vi.fn() }));
vi.mock('@/core/apollo/generated-v2/apollo-hooks', () => ({
  useV2RefreshAgentKnowledgeMutation: () => [vi.fn(), { loading: false }],
  useV2VcUpdateAgentMutation: () => [updateAgent],
  useV2VcSetKnowledgeVisibilityMutation: () => [vi.fn()],
  useV2VcSavePromptGraphPolicyMutation: () => [vi.fn(), { loading: false }],
  useV2VcKnowledgeVisibilityQuery: () => ({ data: undefined }),
  useV2AgentKnowledgeRefreshQuery: () => ({ data: undefined, loading: false, refetch: vi.fn() }),
  useV2VcDiscoverySettingsQuery: () => ({
    loading: false,
    refetch: async () => ({}),
    data: {
      node: {
        id: 'vc-1',
        entityType: 'virtual_contributor',
        listed: false,
        searchVisibility: 'HIDDEN',
        can: { privileges: ['UPDATE'] },
        engine: { name: source.engine },
        knowledgeKind: 'none',
        config: source.config,
        settings: {},
      },
    },
  }),
}));

const i18n = i18next.createInstance();
beforeEach(async () => {
  vi.clearAllMocks();
  source.engine = 'generic';
  source.config = {};
  // jsdom lacks the pointer and scroll APIs the Radix select uses.
  window.HTMLElement.prototype.scrollIntoView = vi.fn();
  window.HTMLElement.prototype.hasPointerCapture = vi.fn().mockReturnValue(false);
  window.HTMLElement.prototype.releasePointerCapture = vi.fn();
  await i18n.init({
    lng: 'en',
    defaultNS: 'crd-common',
    resources: { en: { 'crd-common': common, 'crd-contributorSettings': settings, 'crd-space': space } },
    interpolation: { escapeValue: false },
  });
});

/** The VC settings page around the tab: its unsaved-changes bar is the tab's way to save. */
const SettingsPage = () => {
  const unsaved = useSettingsUnsavedChanges(vi.fn());
  return (
    <SettingsUnsavedChangesContext value={unsaved.context}>
      <CrdVCSettingsTab />
      {unsaved.element}
    </SettingsUnsavedChangesContext>
  );
};
const renderPage = () =>
  render(
    <I18nextProvider i18n={i18n}>
      <SettingsPage />
    </I18nextProvider>
  );
const bar = () => screen.getByRole('region', { name: common.unsavedChanges.regionLabel, hidden: true });
const modelSelect = () => screen.getByRole('combobox', { name: settings.vc.externalConfig.modelLabel });
/** The instructions editor, once it holds the stored text and accepts input. */
const promptEditor = (text: string) =>
  waitFor(() => {
    const editor = (document.querySelector('.ProseMirror') as (HTMLElement & { editor: Editor }) | null)?.editor;
    expect(editor?.isEditable).toBe(true);
    expect(editor?.getText()).toContain(text);
    return editor as Editor;
  });
const currentPromptEditor = () => (document.querySelector('.ProseMirror') as HTMLElement & { editor: Editor }).editor;
const pickModel = async (name: string) => {
  await userEvent.click(modelSelect());
  await userEvent.click(await screen.findByRole('option', { name }));
};

it('lists the models as the provider spells them, after the provider default and before Other', async () => {
  renderPage();
  await userEvent.click(modelSelect());
  const options = screen.getAllByRole('option');
  expect(options.map(option => option.textContent)).toEqual([
    settings.vc.externalConfig.providerDefault,
    'gpt-6.3-astra',
    'gpt-6.2-sol',
    'gpt-6.1-terra',
    'gpt-6-luna',
    settings.vc.externalConfig.otherModel,
  ]);
  // The select upper-cases `.text-control` text; `.font-normal` inside it is the stylesheet's exemption.
  expect(within(options[1]).getByText('gpt-6.3-astra')).toHaveClass('font-normal');
});

it('counts a model change as an unsaved change and saves it from the bar, with no second Save', async () => {
  renderPage();
  await pickModel('gpt-6.2-sol');
  expect(within(bar()).getByText('1 unsaved change')).toBeInTheDocument();
  expect(screen.queryByRole('button', { name: settings.shared.save })).not.toBeInTheDocument();
  await userEvent.click(within(bar()).getByRole('button', { name: common.unsavedChanges.save }));
  expect(updateAgent).toHaveBeenCalledExactlyOnceWith({
    variables: { id: 'vc-1', config: { external: {}, model: 'gpt-6.2-sol' } },
  });
});

it('locks the provider fields while their save runs, so no edit is made that the finished save would clear', async () => {
  let finishSave: (value: object) => void = () => {};
  updateAgent.mockImplementationOnce(() => new Promise(resolve => (finishSave = resolve)));
  renderPage();
  const apiKey = screen.getByLabelText(settings.vc.externalConfig.apiKeyLabel);
  await pickModel('gpt-6.2-sol');
  await userEvent.click(within(bar()).getByRole('button', { name: common.unsavedChanges.save }));
  expect(modelSelect()).toBeDisabled();
  expect(apiKey).toBeDisabled();
  await act(async () => finishSave({}));
  expect(modelSelect()).toBeEnabled();
  expect(apiKey).toBeEnabled();
});

type PendingSave = { resolve: (value: object) => void; reject: (error: Error) => void };
it.each([
  ['succeeds', (save: PendingSave) => save.resolve({})],
  ['fails', (save: PendingSave) => save.reject(new Error('Save failed'))],
])('locks the instructions while their save runs, and unlocks them when it %s', async (_outcome, settle) => {
  source.config = { prompts: ['Be helpful.'], model: 'gpt-6.2-sol' };
  const pending: PendingSave = { resolve: () => {}, reject: () => {} };
  updateAgent.mockImplementationOnce(
    () => new Promise((resolve, reject) => Object.assign(pending, { resolve, reject }))
  );
  renderPage();
  const editor = await promptEditor('Be helpful.');
  act(() => {
    editor.commands.insertContentAt(1, 'Always ');
  });
  await userEvent.click(within(bar()).getByRole('button', { name: common.unsavedChanges.save }));
  await waitFor(() => expect(currentPromptEditor().isEditable).toBe(false));
  await act(async () => settle(pending));
  await waitFor(() => expect(currentPromptEditor().isEditable).toBe(true));
});

it('saves any model id typed under Other', async () => {
  renderPage();
  await pickModel(settings.vc.externalConfig.otherModel);
  await userEvent.type(
    screen.getByRole('textbox', { name: settings.vc.externalConfig.customModelLabel }),
    ' ft:gpt-4o:acme_v2 '
  );
  await userEvent.click(within(bar()).getByRole('button', { name: common.unsavedChanges.save }));
  expect(updateAgent).toHaveBeenCalledExactlyOnceWith({
    variables: { id: 'vc-1', config: { external: {}, model: 'ft:gpt-4o:acme_v2' } },
  });
});

it('refuses a typed model id it cannot store, with a message', async () => {
  renderPage();
  await pickModel(settings.vc.externalConfig.otherModel);
  const field = screen.getByRole('textbox', { name: settings.vc.externalConfig.customModelLabel });
  await userEvent.type(field, 'gpt 5/turbo');
  expect(field).toHaveAccessibleDescription(settings.vc.externalConfig.customModelInvalid);
  expect(within(bar()).getByRole('button', { name: common.unsavedChanges.save })).toBeDisabled();
});

it('shows a saved model that is not offered in the Other field', () => {
  source.config = { model: 'ft:gpt-4o:acme_v2' };
  renderPage();
  expect(modelSelect()).toHaveTextContent(settings.vc.externalConfig.otherModel);
  expect(screen.getByRole('textbox', { name: settings.vc.externalConfig.customModelLabel })).toHaveValue(
    'ft:gpt-4o:acme_v2'
  );
});

it('shows a saved model that is no longer offered in the Other field, with nothing to save', () => {
  source.config = { model: 'gpt-5.4-mini' };
  renderPage();
  expect(modelSelect()).toHaveTextContent(settings.vc.externalConfig.otherModel);
  expect(screen.getByRole('textbox', { name: settings.vc.externalConfig.customModelLabel })).toHaveValue(
    'gpt-5.4-mini'
  );
  expect(screen.getByLabelText(common.unsavedChanges.regionLabel, { selector: 'section' })).toHaveAttribute(
    'aria-hidden',
    'true'
  );
  expect(updateAgent).not.toHaveBeenCalled();
});

it('discards a pending model change from the bar', async () => {
  renderPage();
  await pickModel('gpt-6.1-terra');
  await userEvent.click(within(bar()).getByRole('button', { name: common.unsavedChanges.discard }));
  await act(async () => {
    await userEvent.click(screen.getByRole('button', { name: common.unsavedChanges.discardDialog.confirm }));
  });
  expect(modelSelect()).toHaveTextContent(settings.vc.externalConfig.providerDefault);
  expect(updateAgent).not.toHaveBeenCalled();
});

it.each(['generic', 'openai-assistant', 'libra-flow'])(
  'counts an edit to the %s instructions as an unsaved change and saves it as the prompts from the bar',
  async engine => {
    source.engine = engine;
    source.config = { prompts: ['Be helpful.'], model: 'gpt-5.4-mini', external: { assistant_id: null } };
    renderPage();
    const editor = await promptEditor('Be helpful.');
    act(() => {
      editor.commands.insertContentAt(1, 'Always ');
    });
    expect(within(bar()).getByText('1 unsaved change')).toBeInTheDocument();
    expect(screen.queryByRole('button', { name: settings.shared.save })).not.toBeInTheDocument();
    await userEvent.click(within(bar()).getByRole('button', { name: common.unsavedChanges.save }));
    expect(updateAgent).toHaveBeenCalledExactlyOnceWith({
      variables: { id: 'vc-1', config: { prompts: ['Always Be helpful.'] } },
    });
  }
);

it('saves changed instructions and model together, as two changes in one request', async () => {
  source.engine = 'openai-assistant';
  source.config = { prompts: ['Be helpful.'], model: 'gpt-6.2-sol', external: { assistant_id: null } };
  renderPage();
  const editor = await promptEditor('Be helpful.');
  act(() => {
    editor.commands.insertContentAt(1, 'Always ');
  });
  await pickModel('gpt-6-luna');
  expect(within(bar()).getByText('2 unsaved changes')).toBeInTheDocument();
  await userEvent.click(within(bar()).getByRole('button', { name: common.unsavedChanges.save }));
  expect(updateAgent).toHaveBeenCalledExactlyOnceWith({
    variables: {
      id: 'vc-1',
      config: { external: { assistant_id: null }, model: 'gpt-6-luna', prompts: ['Always Be helpful.'] },
    },
  });
});

it('shows no unsaved change for stored instructions the editor writes differently', async () => {
  source.config = { prompts: ['# Role\n\nUse __bold__ terms:\n\n- one\n- two\n\n\n'], model: 'gpt-6.2-sol' };
  renderPage();
  await promptEditor('two');
  expect(screen.getByLabelText(common.unsavedChanges.regionLabel, { selector: 'section' })).toHaveAttribute(
    'aria-hidden',
    'true'
  );
});

it.each([
  ['without a trailing newline', 'Be helpful.'],
  ['with a trailing newline', 'Be helpful.\n'],
])(
  'counts no change when an edit ends at the instructions stored %s, and saves only the model',
  async (_case, stored) => {
    source.config = { prompts: [stored], model: 'gpt-6.2-sol' };
    renderPage();
    const unsavedBar = () => screen.getByLabelText(common.unsavedChanges.regionLabel, { selector: 'section' });
    const editor = await promptEditor('Be helpful.');
    expect(unsavedBar()).toHaveAttribute('aria-hidden', 'true');
    act(() => {
      editor.commands.insertContentAt(1, 'x');
    });
    expect(within(bar()).getByText('1 unsaved change')).toBeInTheDocument();
    act(() => {
      editor.commands.deleteRange({ from: 1, to: 2 });
    });
    expect(unsavedBar()).toHaveAttribute('aria-hidden', 'true');

    await pickModel('gpt-6-luna');
    expect(within(bar()).getByText('1 unsaved change')).toBeInTheDocument();
    await userEvent.click(within(bar()).getByRole('button', { name: common.unsavedChanges.save }));
    expect(updateAgent).toHaveBeenCalledExactlyOnceWith({
      variables: { id: 'vc-1', config: { external: {}, model: 'gpt-6-luna' } },
    });
  }
);
