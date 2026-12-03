import { renderHook } from '@testing-library/react';
import { describe, expect, it, vi } from 'vitest';
import { PostDetailDocument } from '@/core/apollo/generated-v2/apollo-hooks';
import { DocType, type PostCardFragment } from '@/core/apollo/generated-v2/graphql-schema';
import { nativePost } from '@/main/crdPages/space/dataMappers/nativePostFixtures.test-utils';

const report = vi.hoisted(() => vi.fn());
const apollo = vi.hoisted(() => ({ client: undefined as unknown }));
vi.mock('@apollo/client', async importOriginal => ({
  ...(await importOriginal<typeof import('@apollo/client')>()),
  useApolloClient: () => apollo.client,
}));
vi.mock('../settingsTemplates/useReportTemplateFailure', () => ({ useReportTemplateFailure: () => report }));
vi.mock('@/domain/collaboration/whiteboard/WhiteboardVisuals/fetchPreviewImageBlob', () => ({
  fetchPreviewImageBlob: vi.fn(async () => new Blob(['png'], { type: 'image/png' })),
}));

import { loadCalloutTemplateFormValues, useLoadCalloutTemplateFormValues } from '../loadCalloutTemplateFormValues';

const documentContent = (id: string, docType: DocType, preview?: string) =>
  ({
    __typename: 'DocumentContent',
    document: {
      __typename: 'Document',
      id,
      docType,
      url: null,
      preview: preview ? { url: preview } : null,
      about: { displayName: 'Doc' },
      can: { read: true, edit: true, share: false },
      attestations: [],
    },
  }) as unknown as NonNullable<PostCardFragment['content']>;

/** A client answering the template's subtree (its body post) and then the body's PostDetail. */
const clientFor = (post: PostCardFragment | undefined) => {
  const template = post && {
    __typename: 'Template',
    id: 'template-1',
    entityType: 'template',
    kind: 'POST',
    body: { __typename: 'Post', id: post.id, contentKind: post.contentKind, content: post.content },
  };
  return {
    query: vi.fn(async ({ query }: { query: unknown }) =>
      query === PostDetailDocument
        ? { data: { post } }
        : { data: { subtree: { edges: template ? [{ node: template }] : [], pageInfo: { hasNextPage: false } } } }
    ),
  };
};

describe('loadCalloutTemplateFormValues', () => {
  it("reads the template's body post and carries its office document as the new callout's copy source", async () => {
    const client = clientFor(
      nativePost('body-1', { contentKind: 'document', content: documentContent('doc-1', DocType.OfficeText) })
    );

    const values = await loadCalloutTemplateFormValues(client as never, 'template-1');

    expect(client.query).toHaveBeenCalledWith({ query: PostDetailDocument, variables: { id: 'body-1' } });
    expect(values?.framingChip).toBe('document');
    expect(values?.editMeta?.collaboraDocumentId).toBe('doc-1');
  });

  it("seeds the form's whiteboard preview with the template's server-rendered preview image", async () => {
    const whiteboard = documentContent('wb-1', DocType.Excalidraw, 'https://files.test/wb.png');
    const client = clientFor(nativePost('body-1', { contentKind: 'document', content: whiteboard }));

    const values = await loadCalloutTemplateFormValues(client as never, 'template-1');

    expect(values?.whiteboardPreviewServerUrl).toBe('https://files.test/wb.png');
    expect(values?.whiteboardPreviewImages).toHaveLength(1);
  });

  it('loads nothing for a template the viewer cannot read', async () => {
    await expect(loadCalloutTemplateFormValues(clientFor(undefined) as never, 'template-1')).resolves.toBeNull();
  });

  it('reports a failed read, as the global error link did, and loads nothing', async () => {
    const failure = new Error('read failed');
    apollo.client = { query: vi.fn(async () => Promise.reject(failure)) };
    const { result } = renderHook(() => useLoadCalloutTemplateFormValues());

    await expect(result.current('template-1')).resolves.toBeNull();
    expect(report).toHaveBeenCalledWith(failure);
  });
});
