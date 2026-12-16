import { render, screen, within } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import i18next from 'i18next';
import { I18nextProvider } from 'react-i18next';
import { beforeEach, expect, it, vi } from 'vitest';
import settings from '@/crd/i18n/contributorSettings/contributorSettings.en.json';
import space from '@/crd/i18n/space/space.en.json';
import { VCCreationWizardView } from './VCCreationWizardView';
import type { VCCreationWizardViewProps } from './VCCreationWizardView.types';

vi.mock('@/crd/forms/markdown/MarkdownEditor', () => ({ MarkdownEditor: () => null }));

const props: VCCreationWizardViewProps = {
  open: true,
  onClose: vi.fn(),
  step: 'existingKnowledge',
  loading: false,
  identity: { name: 'Guide', tagline: '', description: '' },
  identityValid: true,
  onChangeIdentity: vi.fn(),
  onUploadAvatar: vi.fn(),
  onSelectPath: vi.fn(),
  onSubmitInitial: vi.fn(),
  posts: [],
  documents: [],
  onChangePosts: vi.fn(),
  onChangeDocuments: vi.fn(),
  onSubmitKnowledge: vi.fn(),
  availableSpaces: [],
  onSubmitExistingSpace: vi.fn(),
  externalConfig: { engine: 'genericOpenai', apiKey: '', model: 'provider-default', customModel: '', instructions: '' },
  modelOptions: [],
  externalValid: true,
  onChangeExternalConfig: vi.fn(),
  onSubmitExternal: vi.fn(),
  availableCommunities: [],
  onChooseCommunity: vi.fn(),
  onBack: vi.fn(),
};
const i18n = i18next.createInstance();
beforeEach(async () => {
  vi.clearAllMocks();
  // jsdom lacks the pointer and scroll APIs the Radix select uses.
  window.HTMLElement.prototype.scrollIntoView = vi.fn();
  window.HTMLElement.prototype.hasPointerCapture = vi.fn().mockReturnValue(false);
  window.HTMLElement.prototype.releasePointerCapture = vi.fn();
  await i18n.init({
    lng: 'en',
    resources: { en: { 'crd-contributorSettings': settings, 'crd-space': space } },
    interpolation: { escapeValue: false },
  });
});
const renderView = (overrides: Partial<VCCreationWizardViewProps> = {}) =>
  render(
    <I18nextProvider i18n={i18n}>
      <VCCreationWizardView {...props} {...overrides} />
    </I18nextProvider>
  );

it('explains public eligibility and offers a way back when no eligible spaces exist', async () => {
  renderView();
  expect(screen.getByText(/Only public Spaces can be linked/)).toHaveTextContent('Only public content is indexed.');
  expect(screen.getByText(/No readable public Spaces/)).toHaveTextContent(
    'choose a public Space or go back and write knowledge instead.'
  );
  await userEvent.click(screen.getByRole('button', { name: settings.wizard.back }));
  expect(props.onBack).toHaveBeenCalledOnce();
});

it('keeps public choices operable and the public guidance visible', async () => {
  renderView({ availableSpaces: [{ id: 'public', displayName: 'Public source', color: '#123456', level: 'space' }] });
  expect(screen.getByText(/Only public Spaces can be linked/)).toBeInTheDocument();
  await userEvent.click(screen.getByRole('button', { name: /Public source/ }));
  expect(props.onSubmitExistingSpace).toHaveBeenCalledExactlyOnceWith('public');
});

it('shows unavailable content instead of the empty eligibility explanation on lookup failure', () => {
  renderView({ spacesUnavailable: true });
  expect(screen.queryByText(settings.wizard.existingSpace.empty)).not.toBeInTheDocument();
  expect(screen.getByText(space.tabs.unavailable)).toBeInTheDocument();
});

it('offers written Post text as knowledge on the initial path', async () => {
  renderView({ step: 'initial' });
  const writtenPath = screen.getByRole('button', { name: /Written knowledge/ });
  expect(writtenPath).toHaveTextContent('Write text in Posts');
  expect(writtenPath).not.toHaveTextContent(/documents|upload/i);
  await userEvent.click(writtenPath);
  expect(props.onSelectPath).toHaveBeenCalledExactlyOnceWith('writtenKnowledge');
});

it('explains reference-only input before creation and keeps the existing Post requirement', () => {
  renderView({
    step: 'addKnowledge',
    documents: [{ id: 'reference', name: 'Source', url: 'https://example.com/source.pdf' }],
    onDocumentUpload: vi.fn(),
  });
  expect(screen.getByText(/Only the text you write in Posts is indexed\./)).toHaveTextContent(
    'Write the knowledge your Virtual Contributor should use in Post titles and content.'
  );
  const referencesHelp = screen.getByText(/Reference links and attached files remain available/);
  expect(referencesHelp).toHaveTextContent('but the contributor does not read their contents.');
  expect(referencesHelp).toHaveTextContent(
    "To use information from them, copy the relevant text into a Post's title and content."
  );
  expect(screen.getByDisplayValue('https://example.com/source.pdf')).toBeInTheDocument();
  expect(screen.getByRole('button', { name: settings.wizard.addKnowledge.attachDocument })).toBeEnabled();
  expect(screen.getByRole('button', { name: settings.wizard.create })).toBeDisabled();
});

it('still submits written text alongside saved references', async () => {
  renderView({
    step: 'addKnowledge',
    posts: [{ title: 'Source summary', description: 'Useful facts from the reference.' }],
    documents: [{ id: 'reference', name: 'Source', url: 'https://example.com/source.pdf' }],
  });
  await userEvent.click(screen.getByRole('button', { name: settings.wizard.create }));
  expect(props.onSubmitKnowledge).toHaveBeenCalledOnce();
});

it('shows the written-knowledge example as help, outside the Post fields', () => {
  renderView({ step: 'addKnowledge', posts: [{ title: '', description: '' }] });
  expect(screen.getByText(settings.wizard.addKnowledge.exampleTitle)).toBeInTheDocument();
  expect(screen.getByText(/Tip: Create a structured and specific text/)).toBeInTheDocument();
  expect(screen.getByRole('textbox', { name: settings.wizard.addKnowledge.postTitle })).toHaveValue('');
  expect(screen.getByRole('button', { name: settings.wizard.create })).toBeDisabled();
});

it('does not create a Post that has a title but no content', () => {
  renderView({ step: 'addKnowledge', posts: [{ title: 'Background', description: '' }] });
  expect(screen.getByRole('button', { name: settings.wizard.create })).toBeDisabled();
});

it('offers the model ids as written and an Other choice', async () => {
  renderView({ step: 'externalProvider', modelOptions: ['gpt-6.3-astra', 'gpt-5.4-mini'] });
  await userEvent.click(screen.getByRole('combobox', { name: settings.vc.externalConfig.modelLabel }));
  const options = screen.getAllByRole('option');
  expect(options.map(option => option.textContent)).toEqual([
    settings.vc.externalConfig.providerDefault,
    'gpt-6.3-astra',
    'gpt-5.4-mini',
    settings.vc.externalConfig.otherModel,
  ]);
  // The select upper-cases `.text-control` text; `.font-normal` inside it is the stylesheet's exemption.
  expect(within(options[2]).getByText('gpt-5.4-mini')).toHaveClass('font-normal');
  await userEvent.click(options[3]);
  expect(props.onChangeExternalConfig).toHaveBeenCalledExactlyOnceWith({ model: 'other' });
});

it('shows the field for a typed model under Other, with its refusal', async () => {
  renderView({
    step: 'externalProvider',
    externalConfig: { ...props.externalConfig, model: 'other', customModel: 'gpt 5' },
    customModelError: settings.vc.externalConfig.customModelInvalid,
  });
  const field = screen.getByRole('textbox', { name: settings.vc.externalConfig.customModelLabel });
  expect(field).toHaveValue('gpt 5');
  expect(field).toHaveAccessibleDescription(settings.vc.externalConfig.customModelInvalid);
  await userEvent.type(field, 'x');
  expect(props.onChangeExternalConfig).toHaveBeenLastCalledWith({ customModel: 'gpt 5x' });
});
