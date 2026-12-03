import { useApolloClient } from '@apollo/client';
import { useRef, useState } from 'react';
import {
  InnovationLibraryTemplateSectionsDocument,
  ResponseDefaultTemplateBodyDocument,
  ResponseDefaultWhiteboardPreviewDocument,
} from '@/core/apollo/generated-v2/apollo-hooks';
import type {
  InnovationLibraryTemplateSectionsQuery,
  ResponseDefaultTemplateBodyQuery,
  ResponseDefaultWhiteboardPreviewQuery,
} from '@/core/apollo/generated-v2/graphql-schema';
import type { TemplateCardData, TemplateContent } from '@/crd/components/templates/types';
import { facetLinks, mapClassificationFacets } from '@/domain/space/about/aboutFacets';
import { fetchPostTemplate } from '@/main/crdPages/templates/settingsTemplates/useSettingsPostTemplatePicker';
import { fetchSpaceTemplate } from '@/main/crdPages/templates/spaceTemplates/useSpaceTemplatePicker';

export async function readLibraryTemplatePreview(
  client: ReturnType<typeof useApolloClient>,
  card: TemplateCardData
): Promise<TemplateContent | undefined> {
  const id = card.id;
  switch (card.type) {
    case 'space':
      return (await fetchSpaceTemplate(client, id))?.content;
    case 'callout':
      return fetchPostTemplate(client, id);
    case 'whiteboard': {
      const { data } = await client.query<ResponseDefaultWhiteboardPreviewQuery>({
        query: ResponseDefaultWhiteboardPreviewDocument,
        variables: { id },
      });
      const document = data.subtree?.edges[0]?.node;
      if (document && 'docType' in document && document.docType === 'EXCALIDRAW') {
        return {
          type: 'whiteboard',
          previewImageUrl: document.preview?.url ?? card.bannerUrl,
          sourceWhiteboardId: document.id,
        };
      }
      return undefined;
    }
    case 'post': {
      const { data } = await client.query<ResponseDefaultTemplateBodyQuery>({
        query: ResponseDefaultTemplateBodyDocument,
        variables: { id },
      });
      const template = data.node;
      const description = template && 'about' in template ? template.about.response[0]?.value : undefined;
      return typeof description === 'string' ? { type: 'post', defaultDescription: description } : undefined;
    }
    case 'classification':
    case 'communityGuidelines': {
      const { data } = await client.query<InnovationLibraryTemplateSectionsQuery>({
        query: InnovationLibraryTemplateSectionsDocument,
        variables: { id },
      });
      const template = data.node;
      const facets = template && 'about' in template ? template.about.facets : undefined;
      if (card.type === 'classification') {
        const classification = mapClassificationFacets(facets)[0];
        return classification && { type: 'classification', ...classification };
      }
      const section = facets?.find(facet => facet.name === 'guidelines')?.value;
      if (!section || typeof section !== 'object') return undefined;
      return {
        type: 'communityGuidelines',
        title: 'displayName' in section && typeof section.displayName === 'string' ? section.displayName : '',
        guidelinesMarkdown:
          'description' in section && typeof section.description === 'string' ? section.description : '',
        references: facetLinks(facets, 'guidelines').map(link => ({
          id: link.id,
          name: link.title ?? '',
          uri: link.uri,
          description: link.description ?? undefined,
        })),
      };
    }
  }
}

type Preview = {
  template: TemplateCardData;
  loading: boolean;
  content?: TemplateContent;
  error?: unknown;
};

export function useLibraryTemplatePreview() {
  const client = useApolloClient();
  const request = useRef(0);
  const [preview, setPreview] = useState<Preview>();
  const openPreview = async (template: TemplateCardData) => {
    const current = ++request.current;
    setPreview({ template, loading: true });
    try {
      const content = await readLibraryTemplatePreview(client, template);
      if (current === request.current) setPreview({ template, loading: false, content });
    } catch (error) {
      if (current === request.current) setPreview({ template, loading: false, error });
    }
  };

  const closePreview = () => {
    request.current += 1;
    setPreview(undefined);
  };

  return { preview, openPreview, closePreview };
}
