import { act, renderHook } from '@testing-library/react';
import { beforeEach, describe, expect, it, vi } from 'vitest';
import {
  CalloutContributionType,
  CalloutFramingType,
  CalloutVisibility,
  CollaboraDocumentType,
  TagsetReservedName,
} from '@/core/apollo/generated/graphql-schema';
import { linkResponseBlueprint } from '../../calloutContributions/documentResponseBlueprint';

const createPost = vi.fn();
const copyDocument = vi.fn();
const updatePost = vi.fn();
const upsertLink = vi.fn();
const notify = vi.fn();
const refetchQueries = vi.fn();
const requestUpload = vi.fn();
vi.mock('@apollo/client', () => ({ useApolloClient: () => ({ refetchQueries }) }));
vi.mock('react-i18next', () => ({ useTranslation: () => ({ t: (key: string) => key }) }));
vi.mock('@/core/ui/notifications/useNotification', () => ({ useNotification: () => notify }));
vi.mock('@/core/apollo/generated-v2/apollo-hooks', () => ({
  useCalloutCreatePostMutation: () => [createPost],
  useCalloutCopyDocumentDraftMutation: () => [copyDocument],
  useSettingsUpdateTemplatePostMutation: () => [updatePost],
  useSpaceSettingsUpsertLinkMutation: () => [upsertLink],
  useRequestVisualUploadMutation: () => [requestUpload],
}));
vi.mock('@/domain/space/hooks/useSpacePage', () => ({
  useSpacePageData: () => ({ node: { can: { createPost: true }, stages: [{ id: 'stage-2', name: 'Explore' }] } }),
}));

import { useCalloutCreation } from './useCalloutCreation';

describe('useCalloutCreation', () => {
  beforeEach(() => {
    vi.clearAllMocks();
  });

  it('creates the post in the flow-state stage, then writes its tags and references', async () => {
    createPost.mockResolvedValue({ data: { createPost: { node: { id: 'post-1' } } } });
    const { result } = renderHook(() => useCalloutCreation({ calloutsSetId: 'space-1' }));
    let created: unknown;
    await act(async () => {
      created = await result.current.handleCreateCallout({
        classification: { tagsets: [{ name: TagsetReservedName.FlowState, tags: ['Explore'] }] },
        framing: {
          type: CalloutFramingType.None,
          profile: { displayName: 'T', referencesData: [{ name: 'Docs', uri: 'https://x.org' }] },
          tags: ['a'],
        },
        settings: { visibility: CalloutVisibility.Published },
        sendNotification: true,
      });
    });
    expect(created).toEqual({ id: 'post-1' });
    expect(createPost.mock.calls[0][0].variables.input).toMatchObject({
      parent: 'space-1',
      stage: 'stage-2',
      publish: true,
      notify: true,
    });
    expect(updatePost).toHaveBeenCalledWith({ variables: { id: 'post-1', tags: ['a'] } });
    expect(upsertLink.mock.calls[0][0].variables).toMatchObject({ owner: 'post-1', role: 'reference', title: 'Docs' });
    expect(refetchQueries).toHaveBeenCalledWith({
      include: ['SpaceTree', 'SpaceStageFeed', 'PostDetail', 'SpacePostResponses'],
    });
    expect(notify).not.toHaveBeenCalled();
  });

  it.each([
    {
      type: CalloutFramingType.Whiteboard,
      whiteboard: {
        sourceWhiteboardID: 'framing',
        profile: { displayName: 'Copied callout' },
        previewSettings: undefined,
      },
      docType: 'EXCALIDRAW',
    },
    {
      type: CalloutFramingType.CollaboraDocument,
      collaboraDocument: { sourceCollaboraDocumentID: 'framing', documentType: CollaboraDocumentType.Spreadsheet },
      docType: 'OFFICE_SHEET',
    },
  ])('adopts copied $type framing and a copied whiteboard response default', async ({ docType, ...framing }) => {
    copyDocument
      .mockResolvedValueOnce({ data: { createDocument: { node: { id: 'framing-copy' } } } })
      .mockResolvedValueOnce({ data: { createDocument: { node: { id: 'default-copy' } } } });
    createPost.mockResolvedValue({ data: { createPost: { node: { id: 'post-1' } } } });
    const { result } = renderHook(() => useCalloutCreation({ calloutsSetId: 'space-1' }));
    await act(async () => {
      await result.current.handleCreateCallout({
        framing: { ...framing, profile: { displayName: 'Copied callout' } },
        settings: { contribution: { allowedTypes: [CalloutContributionType.Whiteboard] } },
        contributionDefaults: { sourceWhiteboardID: 'default' },
      });
    });
    expect(copyDocument).toHaveBeenNthCalledWith(1, {
      variables: {
        input: {
          parent: 'space-1',
          displayName: 'Copied callout',
          docType,
          sourceDocument: 'framing',
          draft: true,
          draftPurpose: 'CALLOUT_DRAFT',
        },
      },
    });
    expect(copyDocument).toHaveBeenNthCalledWith(2, {
      variables: {
        input: {
          parent: 'space-1',
          displayName: 'Copied callout',
          docType: 'EXCALIDRAW',
          sourceDocument: 'default',
          draft: true,
          draftPurpose: 'CALLOUT_DRAFT',
        },
      },
    });
    expect(createPost.mock.calls[0][0].variables.input.blueprint.nodes.slice(1)).toEqual([
      { key: 'content', parent: 'post', type: 'document', role: 'CONTENT', adopt: 'framing-copy' },
      { key: 'response_default', parent: 'post', type: 'document', role: 'RESPONSE_DEFAULT', adopt: 'default-copy' },
    ]);
    expect(notify).not.toHaveBeenCalled();
  });

  it('seeds the memo from template Markdown and adopts the draft', async () => {
    copyDocument.mockResolvedValueOnce({ data: { createDocument: { node: { id: 'memo-draft' } } } });
    createPost.mockResolvedValueOnce({ data: { createPost: { node: { id: 'post-1' } } } });
    const { result } = renderHook(() => useCalloutCreation({ calloutsSetId: 'space-1' }));
    await act(async () => {
      await result.current.handleCreateCallout({
        framing: {
          type: CalloutFramingType.Memo,
          profile: { displayName: 'Callout' },
          memo: { profile: { displayName: 'Memo' }, markdown: '# From the template' },
        },
      });
    });
    expect(copyDocument).toHaveBeenCalledWith({
      variables: {
        input: {
          parent: 'space-1',
          displayName: 'Memo',
          docType: 'RICHTEXT',
          initialMarkdown: '# From the template',
          draft: true,
          draftPurpose: 'CALLOUT_DRAFT',
        },
      },
    });
    expect(createPost.mock.calls[0][0].variables.input.blueprint.nodes[1]).toEqual({
      key: 'content',
      parent: 'post',
      type: 'document',
      role: 'CONTENT',
      adopt: 'memo-draft',
    });
    expect(notify).not.toHaveBeenCalled();
  });

  it('keeps the form open when the source document is refused', async () => {
    copyDocument.mockRejectedValueOnce(new Error('FORBIDDEN'));
    const { result } = renderHook(() => useCalloutCreation({ calloutsSetId: 'space-1' }));
    await act(async () => {
      await expect(
        result.current.handleCreateCallout({
          framing: {
            type: CalloutFramingType.Whiteboard,
            profile: { displayName: 'Copied callout' },
            whiteboard: {
              sourceWhiteboardID: 'framing',
              profile: { displayName: 'Copied callout' },
              previewSettings: undefined,
            },
          },
        })
      ).rejects.toThrow('FORBIDDEN');
    });
    expect(createPost).not.toHaveBeenCalled();
  });

  it('adopts the form’s resolved callout default without copying the draft again', async () => {
    createPost.mockResolvedValue({ data: { createPost: { node: { id: 'post-1' } } } });
    const { result } = renderHook(() => useCalloutCreation({ calloutsSetId: 'space-1' }));
    await act(async () => {
      await result.current.handleCreateCallout({
        framing: { type: CalloutFramingType.None, profile: { displayName: 'Callout' } },
        settings: { contribution: { allowedTypes: [CalloutContributionType.Whiteboard] } },
        contributionDefaults: { sourceCalloutID: 'previous-callout', draftWhiteboardID: 'copied-default' },
      });
    });
    expect(copyDocument).not.toHaveBeenCalled();
    expect(createPost.mock.calls[0][0].variables.input.blueprint.nodes[1]).toMatchObject({
      role: 'RESPONSE_DEFAULT',
      adopt: 'copied-default',
    });
    expect(notify).not.toHaveBeenCalled();
  });

  it('imports an uploaded office file or PDF as a draft of the space, which the callout adopts', async () => {
    createPost.mockResolvedValue({ data: { createPost: { node: { id: 'post-2' } } } });
    requestUpload.mockResolvedValue({ data: { requestUpload: { token: 'tok', url: '/api/storage/bucket/files' } } });
    copyDocument.mockResolvedValue({ data: { createDocument: { node: { id: 'draft-1' } } } });
    vi.stubGlobal(
      'fetch',
      vi.fn(async () => ({ ok: true, json: async () => ({ id: 'file-1' }) }))
    );
    const { result } = renderHook(() => useCalloutCreation({ calloutsSetId: 'space-1' }));
    await act(async () => {
      await result.current.handleCreateCallout(
        {
          framing: {
            type: CalloutFramingType.CollaboraDocument,
            profile: { displayName: 'Report' },
            collaboraDocument: {},
          },
        },
        new File(['%PDF'], 'report.pdf', { type: 'application/pdf' })
      );
    });
    vi.unstubAllGlobals();
    expect(requestUpload.mock.calls[0][0].variables).toMatchObject({ owner: 'space-1', destination: 'attachment' });
    expect(copyDocument.mock.calls[0][0].variables.input).toMatchObject({
      parent: 'space-1',
      docType: 'PDF',
      file: 'file-1',
      draft: true,
      draftPurpose: 'CALLOUT_DRAFT',
    });
    expect(createPost.mock.calls[0][0].variables.input.blueprint.nodes[1]).toMatchObject({ adopt: 'draft-1' });
  });

  it("creates the pre-populated links as the new callout's link responses", async () => {
    createPost.mockResolvedValue({ data: { createPost: { node: { id: 'post-3' } } } });
    const { result } = renderHook(() => useCalloutCreation({ calloutsSetId: 'space-1' }));
    await act(async () => {
      await result.current.handleCreateCallout({
        framing: { type: CalloutFramingType.None, profile: { displayName: 'Links' } },
        settings: { contribution: { allowedTypes: [CalloutContributionType.Link] } },
        contributions: [
          {
            type: CalloutContributionType.Link,
            link: { uri: 'https://a.test', profile: { displayName: 'A', description: 'about a' } },
          },
        ],
      });
    });
    expect(createPost).toHaveBeenCalledTimes(2);
    expect(createPost.mock.calls[1][0]).toEqual({
      variables: {
        input: {
          parent: 'post-3',
          blueprint: linkResponseBlueprint({ uri: 'https://a.test', title: 'A', description: 'about a' }),
        },
      },
    });
  });
  it('applies the same stored template twice using its UUID and narrow overrides', async () => {
    createPost
      .mockResolvedValueOnce({ data: { createPost: { node: { id: 'first-copy' } } } })
      .mockResolvedValueOnce({ data: { createPost: { node: { id: 'second-copy' } } } });
    const { result } = renderHook(() => useCalloutCreation({ calloutsSetId: 'space-1' }));
    const callout = {
      framing: { type: CalloutFramingType.Form, profile: { displayName: 'Survey' } },
      contributionDefaults: { sourceCalloutID: 'body-1' },
    };
    const template = { id: 'template-1', profile: {}, data: { allowed_response_types: ['post'] } };
    await act(async () => {
      await expect(result.current.handleCreateCallout(callout, undefined, template)).resolves.toEqual({
        id: 'first-copy',
      });
      await expect(result.current.handleCreateCallout(callout, undefined, template)).resolves.toEqual({
        id: 'second-copy',
      });
    });
    expect(createPost).toHaveBeenCalledTimes(2);
    for (const [request] of createPost.mock.calls) {
      expect(request.variables.input).toMatchObject({
        template: 'template-1',
        blueprint: { root: 'post', nodes: [{ key: 'post', profile: {}, data: { allowed_response_types: ['post'] } }] },
      });
    }
    expect(copyDocument).not.toHaveBeenCalled();
    expect(upsertLink).not.toHaveBeenCalled();
  });
});
