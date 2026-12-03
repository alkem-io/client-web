import { useApolloClient } from '@apollo/client';
import { useEffect, useRef, useState } from 'react';
import { useTranslation } from 'react-i18next';
import { useManagedTemplatesQuery } from '@/core/apollo/generated-v2/apollo-hooks';
import type { TemplateKind } from '@/core/apollo/generated-v2/graphql-schema';
import { NOT_AVAILABLE_YET_KEY } from '@/core/apollo/hooks/nativeErrorWording';
import { useServerErrorMessage } from '@/core/apollo/hooks/useApolloErrorHandler';
import type {
  TemplateCardData,
  TemplateContent,
  TemplatePickerSelectProps,
  TemplatePickerSource,
  TemplateType,
} from '@/crd/components/templates/types';
import { mapLibraryTemplate } from '@/main/crdPages/innovationLibrary/innovationLibraryMapper';
import {
  readLibraryTemplatePreview,
  useLibraryTemplatePreview,
} from '@/main/crdPages/innovationLibrary/innovationLibraryPreview';
import { useLibraryPage } from '@/main/crdPages/innovationLibrary/useInnovationLibrary';
import { useReportTemplateFailure } from './settingsTemplates/useReportTemplateFailure';

const kindsByType: Record<TemplateType, TemplateKind> = {
  space: 'SPACE',
  callout: 'POST',
  whiteboard: 'DOCUMENT',
  post: 'RESPONSE_DEFAULT',
  communityGuidelines: 'GUIDELINES',
  classification: 'CLASSIFICATION',
};

export type UseTemplatePickerArgs = {
  allowedTypes: TemplateType[];
  rootSpaceId?: string;
  accountId?: string;
  open?: boolean;
  onOpenChange?: (open: boolean) => void;
};

export type UseTemplatePickerResult = {
  openPicker: () => void;
  pickerProps: TemplatePickerSelectProps;
  selectedTemplateId: string | null;
  selectedTemplateContent: TemplateContent | null;
  clearSelection: () => void;
};

/** The picker has no pagination UI. Follow the catalogue's opaque cursor while its source is open. */
export function useTemplateLibraryCards(types: TemplateType[], scope: string | undefined, open: boolean) {
  const page = useLibraryPage({ itemType: 'TEMPLATE', kinds: types.map(type => kindsByType[type]), scope }, !open);
  const report = useReportTemplateFailure();
  const requested = useRef<string | undefined>(undefined);
  const collection = `${scope ?? ''}|${types.join(',')}`;
  const missingCursor = page.hasMore && !page.cursor;
  useEffect(() => {
    if (open && page.error) report(page.error);
    if (open && missingCursor) report(new Error('Template catalogue continuation has no cursor'));
  }, [open, page.error, missingCursor]);
  useEffect(() => {
    if (!open) {
      requested.current = undefined;
      return;
    }
    const { cursor, error, hasMore, loading, loadingMore } = page;
    if (error || loading || loadingMore || !hasMore || !cursor) return;
    const key = `${collection}|${cursor}`;
    if (requested.current === key) return;
    requested.current = key;
    void page.onLoadMore();
  }, [open, collection, page]);
  return {
    templates: !open
      ? []
      : page.edges.flatMap(({ node }) => {
          if (node.__typename !== 'Template' || !types.some(type => kindsByType[type] === node.kind)) return [];
          const card = mapLibraryTemplate(node);
          const pack = scope && node.scope.__typename === 'InnovationPack' ? node.scope : undefined;
          return [
            pack ? { ...card, ownerLabel: pack.about.displayName ?? undefined, ownerUrl: pack.url ?? undefined } : card,
          ];
        }),
    loading: open && !page.error && !missingCursor && (page.loading || page.loadingMore || page.hasMore),
  };
}

export function useTemplatePicker({
  allowedTypes,
  rootSpaceId,
  accountId,
  open: controlledOpen,
  onOpenChange,
}: UseTemplatePickerArgs): UseTemplatePickerResult {
  const { t } = useTranslation();
  const serverErrorMessage = useServerErrorMessage();
  const report = useReportTemplateFailure();
  const client = useApolloClient();
  const [internalOpen, setInternalOpen] = useState(false);
  const open = controlledOpen ?? internalOpen;
  const setOpen = (next: boolean) => {
    if (controlledOpen === undefined) setInternalOpen(next);
    onOpenChange?.(next);
  };
  const [search, setSearch] = useState('');
  const [selection, setSelection] = useState<{ id: string; content?: TemplateContent }>();
  const selectionRequest = useRef(0);
  const { preview, openPreview, closePreview } = useLibraryTemplatePreview();

  const {
    data: space,
    loading: spaceLoading,
    error: spaceError,
  } = useManagedTemplatesQuery({
    variables: { scope: rootSpaceId ?? '' },
    skip: !open || !rootSpaceId,
    fetchPolicy: 'network-only',
  });
  const account = useTemplateLibraryCards(allowedTypes, accountId, open && Boolean(accountId));
  const platform = useTemplateLibraryCards(allowedTypes, undefined, open);

  useEffect(() => {
    if (open && rootSpaceId && spaceError) report(spaceError);
  }, [open, rootSpaceId, spaceError]);

  const sources: TemplatePickerSource[] = [];
  if (rootSpaceId) {
    const templates = (space?.templates ?? []).map(mapLibraryTemplate).filter(card => allowedTypes.includes(card.type));
    sources.push({ key: 'space', templates, loading: spaceLoading });
  }
  if (accountId) sources.push({ key: 'account', ...account });
  sources.push({ key: 'platform', ...platform });
  const findCard = (id: string): TemplateCardData | undefined =>
    sources.flatMap(source => source.templates).find(card => card.id === id);

  const clearSelection = () => {
    selectionRequest.current += 1;
    setSelection(undefined);
  };
  const onSelect = async (id: string | null) => {
    const request = ++selectionRequest.current;
    const card = id ? findCard(id) : undefined;
    setSelection(card ? { id: card.id } : undefined);
    setOpen(false);
    closePreview();
    if (!card) return;
    try {
      const content = await readLibraryTemplatePreview(client, card);
      if (request === selectionRequest.current) setSelection(content ? { id: card.id, content } : undefined);
    } catch (error) {
      if (request === selectionRequest.current) {
        setSelection(undefined);
        report(error);
      }
    }
  };

  return {
    openPicker: () => {
      setSearch('');
      closePreview();
      setOpen(true);
    },
    pickerProps: {
      mode: 'select',
      open,
      onClose: () => {
        closePreview();
        setOpen(false);
      },
      sources,
      search,
      onSearchChange: setSearch,
      onPreview: id => {
        const card = findCard(id);
        if (card) void openPreview(card);
      },
      previewId: preview?.template.id,
      previewContent: preview?.content,
      previewLoading: preview?.loading ?? false,
      previewNotice: preview?.error
        ? serverErrorMessage(preview.error, t('apollo.errors.generic'))
        : preview && !preview.loading && !preview.content
          ? t(NOT_AVAILABLE_YET_KEY)
          : undefined,
      allowedTypes,
      onSelect: id => void onSelect(id),
    },
    selectedTemplateId: selection?.id ?? null,
    selectedTemplateContent: selection?.content ?? null,
    clearSelection,
  };
}
