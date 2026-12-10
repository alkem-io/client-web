import { useApolloClient } from '@apollo/client';
import { useEffect, useRef, useState } from 'react';
import { useTranslation } from 'react-i18next';
import {
  useManagedTemplatesQuery,
  useNativeDeleteManagedTemplateMutation,
  useNativeUpdateManagedTemplateMutation,
  useSettingsCaptureTemplateMutation,
} from '@/core/apollo/generated-v2/apollo-hooks';
import { TemplateKind } from '@/core/apollo/generated-v2/graphql-schema';
import { NOT_AVAILABLE_YET_KEY } from '@/core/apollo/hooks/nativeErrorWording';
import { useServerErrorMessage } from '@/core/apollo/hooks/useApolloErrorHandler';
import { useNotification } from '@/core/ui/notifications/useNotification';
import {
  TEMPLATE_TYPE_ORDER,
  type TemplateAction,
  type TemplateCardData,
  type TemplateCategorySection,
  type TemplateContent,
  type TemplatePickerImportProps,
  type TemplateType,
} from '@/crd/components/templates/types';
import { mapLibraryTemplate } from '@/main/crdPages/innovationLibrary/innovationLibraryMapper';
import {
  readLibraryTemplatePreview,
  useLibraryTemplatePreview,
} from '@/main/crdPages/innovationLibrary/innovationLibraryPreview';
import { loadCalloutTemplateFormValues } from './loadCalloutTemplateFormValues';
import { useReportTemplateFailure } from './settingsTemplates/useReportTemplateFailure';
import { dropCachedTemplateLists } from './settingsTemplates/useSettingsSaveSpaceAsTemplate';
import { templateContentToFormValues } from './templateContentMapper';
import {
  type TemplateMarkdownUploadByIntent,
  type TemplateReferenceUpload,
  type UseTemplateFormsResult,
  useTemplateForms,
} from './useTemplateForms';
import { useTemplateLibraryCards } from './useTemplatePicker';

const EMPTY_STRING_SET: ReadonlySet<string> = new Set();

export type UseTemplatesManagerArgs = {
  templatesSetId: string | undefined;
  /** The native template library (top-level space or innovation pack) a Space template is captured into (WP-W5A). */
  scopeId?: string;
  holderKind: 'space' | 'innovationPack';
  /** account id — used only when holderKind === 'space' to populate the import picker's Account source (wired by the page). */
  accountId?: string;
  /** Parent space id — threaded through the Callout template form's `ResponseDefaultsConnector`. */
  spaceId?: string;
  /** Markdown image-upload wiring per intent — forwarded to `useTemplateForms`. */
  markdownUpload?: TemplateMarkdownUploadByIntent;
  /** References paperclip file-upload — forwarded to `useTemplateForms` (CG template form). */
  referenceUpload?: TemplateReferenceUpload;
};

export type TemplatesManagerPreviewState = {
  open: boolean;
  header?: TemplateCardData;
  content?: TemplateContent;
  contentLoading: boolean;
  contentError?: string;
  /** Always false here; the consumer overrides from page access for the preview "Edit" affordance. */
  canEdit: boolean;
  onClose: () => void;
  onEdit: () => void;
};

export type UseTemplatesManagerResult = {
  templatesSetId: string | undefined;
  categories: TemplateCategorySection[];
  loading: boolean;
  duplicatingId: string | null;
  deletingId: string | null;
  /** Opens the CRD-native `TemplateFormDialog` (create mode) for a type — see `form`. */
  onCreate: (type: TemplateType) => void;
  /** Surfaces the requested type for the page to host the import-from-library picker (Space holder only). */
  onImport: (type: TemplateType) => void;
  /** preview / edit / duplicate / delete — all 5 types. */
  onTemplateAction: (id: string, action: TemplateAction) => void;
  preview: TemplatesManagerPreviewState;
  /** The create/edit form-dialog state — the page renders `<TemplateFormDialog {...form} />`. */
  form: UseTemplateFormsResult;
  /** Import-from-library picker (Space holder only) — the page renders `<TemplatePicker {...importPicker} />`. */
  importPicker: TemplatePickerImportProps;
  pendingDelete: { id: string; name: string } | null;
  confirmDelete: () => Promise<void>;
  cancelDelete: () => void;
};

/** Manages the catalogue owned by a space or innovation pack using its native scope ID. */
export function useTemplatesManager({
  templatesSetId,
  scopeId,
  holderKind,
  accountId,
  spaceId,
  markdownUpload,
  referenceUpload,
}: UseTemplatesManagerArgs): UseTemplatesManagerResult {
  const { t } = useTranslation();
  const serverErrorMessage = useServerErrorMessage();
  const notify = useNotification();
  const report = useReportTemplateFailure();
  const unavailable = () => notify(t(NOT_AVAILABLE_YET_KEY), 'error');
  const client = useApolloClient();
  const { data, loading, error } = useManagedTemplatesQuery({
    variables: { scope: scopeId ?? '' },
    skip: !scopeId,
    fetchPolicy: 'cache-and-network',
  });
  const templates = data?.templates ?? [];
  const cards = templates.map(mapLibraryTemplate);
  const categories = TEMPLATE_TYPE_ORDER.map(type => ({ type, templates: cards.filter(card => card.type === type) }));
  const findCard = (id: string) => cards.find(card => card.id === id);

  useEffect(() => {
    if (error) report(error);
  }, [error]);

  const form = useTemplateForms({ templatesSetId, scopeId, spaceId, markdownUpload, referenceUpload });
  const { preview, openPreview, closePreview } = useLibraryTemplatePreview();
  const importPreview = useLibraryTemplatePreview();
  const activeTemplate = templates.find(template => template.id === preview?.template.id);

  const edit = async (card: TemplateCardData) => {
    try {
      const content = await readLibraryTemplatePreview(client, card);
      const common = { name: card.name, description: card.description, tags: card.tags };
      if (content?.type === 'space') {
        form.openEdit(card.id, { ...common, type: 'space', recursive: true }, undefined, undefined, undefined, content);
        return;
      }
      if (content?.type === 'callout') {
        const body = templates.find(template => template.id === card.id)?.body;
        // The full body post: the preview has no response type and no framing memo or whiteboard id.
        const values = body?.__typename === 'Post' ? await loadCalloutTemplateFormValues(client, card.id) : null;
        if (body && values) {
          form.openEditCallout(card.id, body.id, common, values);
        } else {
          unavailable();
        }
        return;
      }
      const values = content && templateContentToFormValues(content, card.name, card.description, card.tags);
      if (values) form.openEdit(card.id, values);
      else unavailable();
    } catch (cause) {
      report(cause);
    }
  };

  const [duplicatingId, setDuplicatingId] = useState<string | null>(null);
  const copying = useRef(false);
  const pendingCopyTags = useRef(new Map<string, string>());
  // The copy does not drop the cached lists itself: its tags are written afterwards. See the `finally` below.
  const [copyTemplate] = useSettingsCaptureTemplateMutation();
  const [updateCopy] = useNativeUpdateManagedTemplateMutation({ update: dropCachedTemplateLists });
  const copy = async (card: TemplateCardData) => {
    if (copying.current) return;
    copying.current = true;
    setDuplicatingId(card.id);
    try {
      if (!scopeId) throw new Error('No template catalogue');
      const key = `${scopeId}:${card.id}`;
      let id = pendingCopyTags.current.get(key);
      if (!id) {
        if (card.type === 'space' || card.type === 'callout' || card.type === 'whiteboard') {
          const kinds = { space: TemplateKind.Space, callout: TemplateKind.Post, whiteboard: TemplateKind.Document };
          const { data } = await copyTemplate({
            variables: {
              scope: scopeId,
              kind: kinds[card.type],
              source: card.id,
              recursive: true,
              about: { displayName: card.name, description: card.description },
            },
          });
          if (!data) throw new Error('createTemplate returned no result');
          const { node, omissions } = data.createTemplate;
          if (omissions.length)
            notify(t('saveAs.omitted', { ns: 'crd-templates', count: omissions.length }), 'warning');
          id = node.id;
        } else {
          const content = await readLibraryTemplatePreview(client, card);
          const values = content && templateContentToFormValues(content, card.name, card.description, card.tags);
          if (values) id = await form.createInitializedTemplate(values, scopeId);
        }
      }
      if (!id) return unavailable();
      if (card.tags.length) {
        // createTemplate has no tags argument. Retry this write against the existing copy.
        pendingCopyTags.current.set(key, id);
        await updateCopy({ variables: { id, tags: card.tags } });
      }
      pendingCopyTags.current.delete(key);
    } catch (cause) {
      report(cause);
    } finally {
      dropCachedTemplateLists(client.cache);
      copying.current = false;
      setDuplicatingId(null);
    }
  };

  const [pendingDelete, setPendingDelete] = useState<{ id: string; name: string } | null>(null);
  const [deletingId, setDeletingId] = useState<string | null>(null);
  const [deleteTemplate] = useNativeDeleteManagedTemplateMutation({
    update(cache, result, { variables }) {
      if (!result.data || !variables) return;
      cache.evict({ id: cache.identify({ __typename: 'Template', id: variables.id }) });
      dropCachedTemplateLists(cache);
    },
  });
  const requestDelete = (id: string) => {
    const card = findCard(id);
    if (card) setPendingDelete({ id, name: card.name });
  };
  const confirmDelete = async () => {
    if (!pendingDelete) return;
    const id = pendingDelete.id;
    setDeletingId(id);
    try {
      await deleteTemplate({ variables: { id } });
      for (const [key, copy] of pendingCopyTags.current) {
        if (copy === id) pendingCopyTags.current.delete(key);
      }
      setPendingDelete(null);
    } catch (cause) {
      report(cause);
    } finally {
      setDeletingId(null);
    }
  };

  const [importType, setImportType] = useState<TemplateType | null>(null);
  const [search, setSearch] = useState('');
  const importOpen = holderKind === 'space' && importType !== null;
  const importTypes = importType ? [importType] : [];
  const account = useTemplateLibraryCards(importTypes, accountId, importOpen && Boolean(accountId));
  const platform = useTemplateLibraryCards(importTypes, undefined, importOpen);
  const findImportCard = (id: string) => [...account.templates, ...platform.templates].find(card => card.id === id);
  const importPicker: TemplatePickerImportProps = {
    mode: 'import',
    open: importOpen,
    onClose: () => {
      setImportType(null);
      importPreview.closePreview();
    },
    sources: [...(accountId ? [{ key: 'account' as const, ...account }] : []), { key: 'platform', ...platform }],
    search,
    onSearchChange: setSearch,
    onPreview: id => {
      const card = findImportCard(id);
      if (card) void importPreview.openPreview(card);
    },
    previewId: importPreview.preview?.template.id,
    previewContent: importPreview.preview?.content,
    previewLoading: importPreview.preview?.loading ?? false,
    previewNotice: importPreview.preview?.error
      ? serverErrorMessage(importPreview.preview.error, t('apollo.errors.generic'))
      : importPreview.preview && !importPreview.preview.loading && !importPreview.preview.content
        ? t(NOT_AVAILABLE_YET_KEY)
        : undefined,
    alreadyInSet: EMPTY_STRING_SET,
    onImport: id => {
      const card = findImportCard(id);
      if (card) void copy(card);
    },
    onRemoveFromSet: requestDelete,
  };

  return {
    templatesSetId,
    categories,
    loading,
    duplicatingId,
    deletingId,
    onCreate: form.openCreate,
    onImport: type => {
      setSearch('');
      importPreview.closePreview();
      setImportType(type);
    },
    onTemplateAction(id, action) {
      const card = findCard(id);
      if (!card) return;
      if (action === 'preview') void openPreview(card);
      if (action === 'edit') void edit(card);
      if (action === 'duplicate') void copy(card);
      if (action === 'delete') requestDelete(id);
    },
    preview: {
      open: Boolean(preview),
      header: preview?.template,
      content: preview?.content,
      contentLoading: preview?.loading ?? false,
      contentError: preview?.error
        ? serverErrorMessage(preview.error, t('apollo.errors.generic'))
        : preview && !preview.loading && !preview.content
          ? t(
              activeTemplate?.ready === false
                ? 'apollo.errors.userMessages.validation.entityNotInitialized'
                : NOT_AVAILABLE_YET_KEY
            )
          : undefined,
      canEdit: Boolean(activeTemplate?.can.update),
      onClose: closePreview,
      onEdit: () => {
        if (!preview) return;
        closePreview();
        void edit(preview.template);
      },
    },
    form,
    importPicker,
    pendingDelete,
    confirmDelete,
    cancelDelete: () => setPendingDelete(null),
  };
}
