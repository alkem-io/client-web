/** @vitest-environment jsdom */
import { type ApolloClient, useApolloClient } from '@apollo/client';
import { MockedProvider, type MockedResponse } from '@apollo/client/testing';
import { act, render, waitFor } from '@testing-library/react';
import { useEffect } from 'react';
import { describe, expect, it, vi } from 'vitest';

const harness = vi.hoisted(() => ({ report: vi.fn() }));

vi.mock('react-i18next', () => ({ useTranslation: () => ({ t: (key: string) => key }) }));
vi.mock('@/core/ui/notifications/useNotification', () => ({ useNotification: () => vi.fn() }));
vi.mock('@/core/logging/sentry/log', () => ({ error: vi.fn() }));
vi.mock('../settingsTemplates/useReportTemplateFailure', () => ({ useReportTemplateFailure: () => harness.report }));
vi.mock('@/domain/collaboration/mediaGallery/useUploadMediaGalleryVisuals', () => ({
  default: () => ({ uploadMediaGalleryVisuals: vi.fn() }),
}));
vi.mock('@/main/crdPages/templates/CalloutTemplateForm', () => ({ CalloutTemplateForm: () => null }));
vi.mock('@/crd/forms/markdown/MarkdownEditor', () => ({ MarkdownEditor: () => null }));

import {
  InnovationLibraryTemplateSectionsDocument,
  NativeUpdateManagedTemplateDocument,
  ResponseDefaultTemplateBodyDocument,
} from '@/core/apollo/generated-v2/apollo-hooks';
import { createV2Cache } from '@/core/apollo/v2/createV2ApolloClient';
import type { TemplateCardData, TemplateFormValues } from '@/crd/components/templates/types';
import { readLibraryTemplatePreview } from '@/main/crdPages/innovationLibrary/innovationLibraryPreview';
import { type UseTemplateFormsResult, useTemplateForms } from '../useTemplateForms';

const ID = 'template-1';
const common = { name: 'Template', description: 'Description', tags: [] };

const template = (about: Record<string, unknown>) => ({
  data: { node: { __typename: 'Template', id: ID, about: { __typename: 'About', ...about } } },
});
const postBody = (text: string): MockedResponse => ({
  request: { query: ResponseDefaultTemplateBodyDocument, variables: { id: ID } },
  result: template({ response: [{ __typename: 'Facet', name: 'response_default', value: text }] }),
});
const guidelinesBody = (text: string): MockedResponse => ({
  request: { query: InnovationLibraryTemplateSectionsDocument, variables: { id: ID } },
  result: template({
    facets: [
      {
        __typename: 'Facet',
        namespace: 'core',
        name: 'guidelines',
        value: { displayName: 'Guidelines', description: text },
      },
    ],
  }),
});
const save: MockedResponse = {
  request: { query: NativeUpdateManagedTemplateDocument },
  variableMatcher: variables => variables.id === ID,
  result: {
    data: {
      updateTemplate: {
        __typename: 'TemplateMutationResult',
        node: { __typename: 'Template', id: ID },
        omissions: [],
      },
    },
  },
};

let forms: UseTemplateFormsResult;
let client: ApolloClient<object>;

function Harness() {
  const current = useTemplateForms({ templatesSetId: 'templates-set-1', scopeId: 'catalogue-1' });
  const apollo = useApolloClient();
  useEffect(() => {
    forms = current;
    client = apollo;
  });
  return null;
}

const cases: {
  kind: 'post' | 'communityGuidelines';
  body: (text: string) => MockedResponse;
  edited: TemplateFormValues;
  text: (content: Awaited<ReturnType<typeof readLibraryTemplatePreview>>) => string | undefined;
}[] = [
  {
    kind: 'post',
    body: postBody,
    edited: { ...common, type: 'post', defaultDescription: 'new text' },
    text: content => (content?.type === 'post' ? content.defaultDescription : undefined),
  },
  {
    kind: 'communityGuidelines',
    body: guidelinesBody,
    edited: {
      ...common,
      type: 'communityGuidelines',
      title: 'Guidelines',
      guidelinesMarkdown: 'new text',
      references: [],
    },
    text: content => (content?.type === 'communityGuidelines' ? content.guidelinesMarkdown : undefined),
  },
];

describe('useTemplateForms — the preview after an edit', () => {
  it.each(cases)('reads the saved $kind template from the server again', async ({ kind, body, edited, text }) => {
    const card: TemplateCardData = { id: ID, type: kind, color: '#000', ...common };
    render(
      <MockedProvider mocks={[body('old text'), save, body('new text')]} cache={createV2Cache()}>
        <Harness />
      </MockedProvider>
    );

    expect(text(await readLibraryTemplatePreview(client, card))).toBe('old text');
    // A second read before any save is served from the cache.
    expect(text(await readLibraryTemplatePreview(client, card))).toBe('old text');

    act(() => forms.openEdit(ID, edited));
    act(() => forms.onSubmit());
    await waitFor(() => expect(forms.open).toBe(false));
    expect(harness.report).not.toHaveBeenCalled();

    expect(text(await readLibraryTemplatePreview(client, card))).toBe('new text');
  });
});
