import { useApolloClient } from '@apollo/client';
import { useEffect, useRef, useState } from 'react';
import {
  SettingsPostTemplateContentDocument,
  useSettingsPostTemplateLibraryQuery,
  useSettingsPostTemplatesQuery,
} from '@/core/apollo/generated-v2/apollo-hooks';
import type {
  SettingsPostTemplateContentQuery,
  SettingsPostTemplateContentQueryVariables,
} from '@/core/apollo/generated-v2/graphql-schema';
import type {
  TemplateContent,
  TemplatePickerSelectProps,
  TemplatePickerSource,
} from '@/crd/components/templates/types';
import { postFraming } from '@/domain/collaboration/post/postFraming';
import { fetchMemoPreviewMarkdown } from '@/main/crdPages/memo/memoPreview';
import type { UseTemplatePickerResult } from '../useTemplatePicker';
import {
  mapNativeTemplateCard,
  mapPostTemplateContent,
  type NativePostTemplate,
  type PickerTemplateKind,
  type PostLibraryTemplate,
  postAccountOwnerLabel,
  postPlatformOwnerLabel,
  type TemplateDocumentNode,
} from './settingsTemplateMappers';
import { useReportTemplateFailure } from './useReportTemplateFailure';

export type UseSettingsPostTemplatePickerArgs = {
  /** The top-level space whose own templates form the Space source (templates live at the top-level space). */
  rootSpaceId?: string;
  /** The account whose packs form the Account source. */
  accountId?: string;
};

/** One `library` source, following the cursor to its end because the picker has no paging UI. */
function useTemplateLibrarySource(
  scope: string | undefined,
  kind: PickerTemplateKind,
  skip: boolean,
  report: (cause: unknown) => void
) {
  const requestedCursor = useRef<string | null>(null);
  const [continuationError, setContinuationError] = useState<Error>();
  const variables = scope ? { scope, kind } : { kind };
  const { data, loading, error, fetchMore } = useSettingsPostTemplateLibraryQuery({
    variables,
    skip,
    notifyOnNetworkStatusChange: true,
  });

  const connection = skip ? undefined : data?.library;
  const hasNextPage = connection?.pageInfo.hasNextPage ?? false;
  const endCursor = connection?.pageInfo.endCursor ?? null;
  const stalled = hasNextPage && !endCursor;
  const failed = Boolean(error || continuationError || stalled);

  useEffect(() => {
    if (skip) return;
    if (error) report(error);
  }, [skip, error]);
  useEffect(() => {
    if (continuationError) report(continuationError);
  }, [continuationError]);
  useEffect(() => {
    if (stalled) report(new Error('Template library continuation is missing its opaque cursor'));
  }, [stalled]);

  useEffect(() => {
    if (skip || loading || failed || !hasNextPage || !endCursor || requestedCursor.current === endCursor) return;
    const after = endCursor;
    requestedCursor.current = after;
    fetchMore({ variables: { ...variables, after } })
      .then(result => {
        const pageInfo = result.data.library.pageInfo;
        if (pageInfo.hasNextPage && (!pageInfo.endCursor || pageInfo.endCursor === after)) {
          throw new Error('Template library continuation did not advance its opaque cursor');
        }
      })
      .catch(cause => {
        setContinuationError(cause instanceof Error ? cause : new Error('Template library continuation failed'));
      });
  });

  const templates: PostLibraryTemplate[] = (connection?.edges ?? []).map(edge => {
    if (!('kind' in edge.node)) throw new Error('Template library returned a node that is not a template');
    return edge.node;
  });

  return { templates, loading: !skip && !failed && (loading || hasNextPage) };
}

export function useNativeTemplatePickerSources(
  { rootSpaceId, accountId }: UseSettingsPostTemplatePickerArgs,
  kind: PickerTemplateKind,
  open: boolean,
  report: (cause: unknown) => void
): TemplatePickerSource[] {
  const {
    data: spaceData,
    loading: spaceLoading,
    error: spaceError,
  } = useSettingsPostTemplatesQuery({
    fetchPolicy: 'network-only',
    variables: { space: rootSpaceId ?? '', kind },
    skip: !open || !rootSpaceId,
  });
  const account = useTemplateLibrarySource(accountId, kind, !open || !accountId, report);
  const platform = useTemplateLibrarySource(undefined, kind, !open, report);

  useEffect(() => {
    if (open && rootSpaceId && spaceError) report(spaceError);
  }, [open, rootSpaceId, spaceError]);

  const spaceTemplates = (open ? (spaceData?.templates ?? []) : []).map(t => mapNativeTemplateCard(t, kind));
  const accountTemplates = account.templates.map(t => mapNativeTemplateCard(t, kind, postAccountOwnerLabel(t)));
  const platformTemplates = platform.templates.map(t => mapNativeTemplateCard(t, kind, postPlatformOwnerLabel(t)));

  const sources: TemplatePickerSource[] = [];
  if (rootSpaceId) sources.push({ key: 'space', templates: spaceTemplates, loading: spaceLoading });
  if (accountId) sources.push({ key: 'account', templates: accountTemplates, loading: account.loading });
  sources.push({ key: 'platform', templates: platformTemplates, loading: platform.loading });
  return sources;
}

/** A POST template's body post, its documents and its framing memo's Markdown (Template.body → Post). */
export async function readPostTemplate(
  client: ReturnType<typeof useApolloClient>,
  templateId: string
): Promise<NativePostTemplate | undefined> {
  const readPage = async (after?: string) => {
    const { data } = await client.query<SettingsPostTemplateContentQuery, SettingsPostTemplateContentQueryVariables>({
      query: SettingsPostTemplateContentDocument,
      variables: after ? { template: templateId, after } : { template: templateId },
    });
    return data.subtree;
  };
  let page = await readPage();
  const template = page?.edges.find(({ node }) => node.id === templateId)?.node;
  if (!page || !template || !('body' in template)) return undefined;
  const { body } = template;
  if (!body || !('contentKind' in body)) throw new Error(`Post template ${templateId} has no readable body post`);

  const documents: TemplateDocumentNode[] = [];
  let after: string | undefined;
  for (;;) {
    for (const { node } of page.edges) {
      if ('role' in node) documents.push(node);
    }
    const { hasNextPage, endCursor } = page.pageInfo;
    if (!hasNextPage) break;
    if (!endCursor || endCursor === after) {
      throw new Error(`Post template ${templateId} subtree continuation did not advance its opaque cursor`);
    }
    after = endCursor;
    page = await readPage(after);
    if (!page) throw new Error(`Post template ${templateId} has no readable subtree`);
  }
  const framing = postFraming(body.content);
  const document = framing?.__typename === 'DocumentContent' ? framing.document : undefined;
  const previewUrl = document?.docType === 'RICHTEXT' ? document.preview?.url : undefined;
  const memoMarkdown = previewUrl ? await fetchMemoPreviewMarkdown(previewUrl) : undefined;
  return { body, documents, memoMarkdown };
}

export async function fetchPostTemplate(
  client: ReturnType<typeof useApolloClient>,
  templateId: string
): Promise<TemplateContent | undefined> {
  const template = await readPostTemplate(client, templateId);
  return template && mapPostTemplateContent(template);
}

/** The Layout tab's default-post-template picker reads the body post and its documents for preview. */
export function useSettingsPostTemplatePicker(args: UseSettingsPostTemplatePickerArgs): UseTemplatePickerResult {
  const client = useApolloClient();
  const [open, setOpen] = useState(false);
  const [search, setSearch] = useState('');
  const [selectedTemplate, setSelectedTemplate] = useState<{
    id: string;
    content: TemplateContent | null;
  } | null>(null);
  const [previewId, setPreviewId] = useState<string | null>(null);
  const [previewContent, setPreviewContent] = useState<TemplateContent | undefined>(undefined);
  const [previewLoading, setPreviewLoading] = useState(false);
  const report = useReportTemplateFailure();
  const sources = useNativeTemplatePickerSources(args, 'POST', open, report);

  // Tracks the latest preview request so a slow response for template A doesn't overwrite the
  // content shown for template B if the user previewed another card mid-fetch.
  const activePreviewIdRef = useRef<string | null>(null);
  const selectionRequestRef = useRef(0);

  const onPreview = (templateId: string) => {
    activePreviewIdRef.current = templateId;
    setPreviewId(templateId);
    setPreviewContent(undefined);
    setPreviewLoading(true);
    void fetchPostTemplate(client, templateId)
      .then(content => {
        if (activePreviewIdRef.current !== templateId) return;
        setPreviewContent(content);
      })
      .catch(cause => {
        if (activePreviewIdRef.current !== templateId) return;
        setPreviewContent(undefined);
        report(cause);
      })
      .finally(() => {
        if (activePreviewIdRef.current === templateId) setPreviewLoading(false);
      });
  };

  const onSelect = (templateId: string | null) => {
    const request = ++selectionRequestRef.current;
    if (templateId === null) {
      setSelectedTemplate(null);
      setOpen(false);
      return;
    }
    setSelectedTemplate({ id: templateId, content: null });
    setOpen(false);
    void fetchPostTemplate(client, templateId)
      .then(content => {
        if (selectionRequestRef.current !== request) return;
        setSelectedTemplate(content ? { id: templateId, content } : null);
      })
      .catch(cause => {
        if (selectionRequestRef.current !== request) return;
        setSelectedTemplate(null);
        report(cause);
      });
  };

  const clearSelection = () => {
    selectionRequestRef.current += 1;
    setSelectedTemplate(null);
  };

  const pickerProps: TemplatePickerSelectProps = {
    mode: 'select',
    open,
    onClose: () => setOpen(false),
    sources,
    search,
    onSearchChange: setSearch,
    loading: false,
    onPreview,
    previewId: previewId ?? undefined,
    previewContent: previewId ? previewContent : undefined,
    previewLoading,
    allowedTypes: ['callout'],
    // Single-pick-then-apply, as useTemplatePicker: the picker UI never retains a selected state.
    selectedId: undefined,
    onSelect,
  };

  return {
    openPicker: () => {
      setSearch('');
      setPreviewId(null);
      setPreviewContent(undefined);
      setOpen(true);
    },
    pickerProps,
    selectedTemplateId: selectedTemplate?.id ?? null,
    selectedTemplateContent: selectedTemplate?.content ?? null,
    clearSelection,
  };
}
