import { useApolloClient } from '@apollo/client';
import { VisualType } from '@/core/apollo/generated/graphql-schema';
import { PostDetailDocument } from '@/core/apollo/generated-v2/apollo-hooks';
import type { PostDetailQuery, PostDetailQueryVariables } from '@/core/apollo/generated-v2/graphql-schema';
import { postFraming } from '@/domain/collaboration/post/postFraming';
import { fetchPreviewImageBlob } from '@/domain/collaboration/whiteboard/WhiteboardVisuals/fetchPreviewImageBlob';
import { isPostNode } from '@/domain/space/hooks/useSpacePage';
import type { CalloutFormValues } from '@/main/crdPages/space/hooks/useCrdCalloutForm';
import { calloutTemplateContentToFormValues } from './calloutTemplateMapper';
import { useReportTemplateFailure } from './settingsTemplates/useReportTemplateFailure';
import { readPostTemplate } from './settingsTemplates/useSettingsPostTemplatePicker';

/**
 * Loads a Callout template's full content and maps it to CRD callout-form values.
 *
 * The picker's preview shape is lossy (no poll settings / tags / contribution actors), so this reads the template's
 * body post (Template.body, then the post's PostDetail) and maps it via `calloutTemplateContentToFormValues`, so every
 * framing kind (incl. office document and poll) round-trips faithfully. When the template carries a server-rendered
 * whiteboard preview, the image is fetched as a `Blob` and seeded onto `whiteboardPreviewImages`, the form's preview of
 * the template's whiteboard. A failed image fetch is non-fatal — the blob seed is skipped.
 */
export async function loadCalloutTemplateFormValues(
  client: ReturnType<typeof useApolloClient>,
  templateId: string
): Promise<Partial<CalloutFormValues> | null> {
  const template = await readPostTemplate(client, templateId);
  if (!template) return null;
  const { data } = await client.query<PostDetailQuery, PostDetailQueryVariables>({
    query: PostDetailDocument,
    variables: { id: template.body.id },
  });
  const post = data.post && isPostNode(data.post) ? data.post : undefined;
  if (!post) return null;

  const values = calloutTemplateContentToFormValues(post, template);
  const framing = postFraming(post.content);
  const framingKind = post.content?.__typename === 'TaskBoardContent' ? post.content.framingKind : post.contentKind;
  values.sourceTemplate = {
    id: templateId,
    maskedFraming:
      (framingKind !== 'text' && !framing) || (framing?.__typename === 'SpacesContent' && framing.hasHiddenSpaces),
    responseTypes: values.responseTypes ?? [],
    framingCommentsEnabled: values.framingCommentsEnabled,
    contributionCommentsEnabled: values.contributionCommentsEnabled,
  };
  if (values.whiteboardPreviewServerUrl) {
    const blob = await fetchPreviewImageBlob(values.whiteboardPreviewServerUrl);
    if (blob) {
      values.whiteboardPreviewImages = [{ visualType: VisualType.WhiteboardPreview, imageData: blob }];
    }
  }
  return values;
}

/**
 * The loader as the "Find Template" picker (`TemplateImportConnector`) and the flow-state default-template auto-load
 * (`CalloutFormConnector`, FR-086) call it: a failed read is reported as legacy's global error link did and loads
 * nothing.
 */
export function useLoadCalloutTemplateFormValues() {
  const client = useApolloClient();
  const report = useReportTemplateFailure();
  return (templateId: string) =>
    loadCalloutTemplateFormValues(client, templateId).catch((cause: unknown) => {
      report(cause);
      return null;
    });
}
