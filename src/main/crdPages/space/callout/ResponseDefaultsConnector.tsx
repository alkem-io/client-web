import { Pencil } from 'lucide-react';
import { useEffect, useRef, useState } from 'react';
import { useTranslation } from 'react-i18next';
import {
  useResponseDefaultTemplateBodyLazyQuery,
  useResponseDefaultWhiteboardPreviewLazyQuery,
} from '@/core/apollo/generated-v2/apollo-hooks';
import { NOT_AVAILABLE_YET_KEY } from '@/core/apollo/hooks/nativeErrorWording';
import { TemplatePicker } from '@/crd/components/templates/TemplatePicker';
import type { TemplateContent } from '@/crd/components/templates/types';
import { ResponseDefaultsDialog } from '@/crd/forms/callout/ResponseDefaultsDialog';
import type { MarkdownUploadProps } from '@/crd/forms/markdown/MarkdownEditor';
import { Button } from '@/crd/primitives/button';
import { Label } from '@/crd/primitives/label';
import type { WhiteboardDraftLifecycle } from '@/domain/collaboration/whiteboard/WhiteboardDraft/useWhiteboardDraft';
import { WhiteboardDraftEditor } from '@/domain/collaboration/whiteboard/WhiteboardDraft/WhiteboardDraftEditor';
import { useSpace } from '@/domain/space/context/useSpace';
import type { ContributionDefaults, ResponseType } from '@/main/crdPages/space/hooks/useCrdCalloutForm';
import { useReportTemplateFailure } from '@/main/crdPages/templates/settingsTemplates/useReportTemplateFailure';
import { useNativeTemplatePickerSources } from '@/main/crdPages/templates/settingsTemplates/useSettingsPostTemplatePicker';

type ApplyDraft = (next: Partial<ContributionDefaults>) => void;
/**
 * The chooser exists only inside the response-defaults dialog. D20 applies text to its draft; a whiteboard template
 * applies the template's whiteboard id, whose snapshot the server copies when the callout is saved.
 */
function TemplateApplyButton({
  applyDraft,
  onWhiteboardSuperseded,
  whiteboard,
  rootSpaceId,
}: {
  applyDraft: ApplyDraft;
  /** A chosen whiteboard template replaced the draft: the connector discards a draft made in this session. */
  onWhiteboardSuperseded?: () => void;
  whiteboard: boolean;
  rootSpaceId?: string;
}) {
  const { t } = useTranslation('crd-space');
  const { t: tCommon } = useTranslation();
  const {
    space: { accountId },
  } = useSpace();
  const report = useReportTemplateFailure();
  const [open, setOpen] = useState(false);
  const [search, setSearch] = useState('');
  const [preview, setPreview] = useState<{ id: string; content?: TemplateContent; unavailable?: boolean }>();
  const [readBody] = useResponseDefaultTemplateBodyLazyQuery();
  const [readWhiteboard] = useResponseDefaultWhiteboardPreviewLazyQuery();
  const request = useRef(0);
  const sources = useNativeTemplatePickerSources(
    { rootSpaceId, accountId },
    whiteboard ? 'DOCUMENT' : 'RESPONSE_DEFAULT',
    open,
    report
  );
  useEffect(
    () => () => {
      request.current += 1;
    },
    []
  );

  const close = () => {
    request.current += 1;
    setOpen(false);
  };

  const read = async (id: string, apply: boolean) => {
    const current = ++request.current;
    setPreview({ id });
    try {
      const content = await readContent(id);
      if (current !== request.current) return;
      if (!content) {
        setPreview({ id, unavailable: true });
      } else if (apply && content.type === 'post') {
        applyDraft({ postDescription: content.defaultDescription });
        close();
      } else if (apply && content.type === 'whiteboard' && content.sourceWhiteboardId) {
        applyDraft({
          // The chosen template becomes the response default, superseding a native draft made earlier; that draft
          // follows the native lifecycle of a cleared default (discarded unless it was the accepted one).
          whiteboardDraft: undefined,
          sourceWhiteboardId: content.sourceWhiteboardId,
          sourceCalloutId: undefined,
          whiteboardContentAvailable: true,
          clearWhiteboardContent: false,
        });
        onWhiteboardSuperseded?.();
        close();
      } else {
        setPreview({ id, content });
      }
    } catch (error) {
      if (current !== request.current) return;
      setPreview(undefined);
      report(error);
    }
  };

  const readContent = async (id: string): Promise<TemplateContent | undefined> => {
    if (whiteboard) {
      const { data, error } = await readWhiteboard({ variables: { id } });
      if (error) throw error;
      const document = data?.subtree?.edges[0]?.node;
      if (!document || !('docType' in document) || document.docType !== 'EXCALIDRAW') return undefined;
      const banner = sources.flatMap(source => source.templates).find(template => template.id === id)?.bannerUrl;
      return { type: 'whiteboard', previewImageUrl: document.preview?.url ?? banner, sourceWhiteboardId: document.id };
    }
    const { data, error } = await readBody({ variables: { id } });
    if (error) throw error;
    const template = data?.node;
    const description = template && 'about' in template ? template.about.response[0]?.value : undefined;
    return typeof description === 'string' ? { type: 'post', defaultDescription: description } : undefined;
  };

  return (
    <div className="space-y-1.5">
      <Label className="text-body text-foreground">{t('responseDefaults.template')}</Label>
      <Button
        variant="outline"
        size="sm"
        onClick={() => {
          setSearch('');
          setPreview(undefined);
          setOpen(true);
        }}
      >
        {t('responseDefaults.templatePlaceholder')}
      </Button>
      <TemplatePicker
        mode="select"
        open={open}
        onClose={close}
        sources={sources}
        search={search}
        onSearchChange={setSearch}
        allowedTypes={[whiteboard ? 'whiteboard' : 'post']}
        onPreview={id => void read(id, false)}
        onSelect={id => (id === null ? close() : void read(id, true))}
        previewId={preview?.id}
        previewContent={preview?.content}
        previewLoading={Boolean(preview && !preview.unavailable && !preview.content)}
        previewNotice={preview?.unavailable ? tCommon(NOT_AVAILABLE_YET_KEY) : undefined}
      />
    </div>
  );
}

type ResponseDefaultsConnectorProps = {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  type: ResponseType;
  showDescription?: boolean;
  /** Top-level space id, the scope of the Space section of the picker. */
  spaceId?: string;
  values: ContributionDefaults;
  onSave: (next: ContributionDefaults) => void;
  /** Image-upload wiring for the default post/memo description editor. */
  markdownUpload?: MarkdownUploadProps;
  whiteboardDraft?: WhiteboardDraftLifecycle;
  /**
   * Id of the Callout that already stores this default, when one is being edited.
   * A stored Whiteboard default is a content snapshot with no Whiteboard id of its
   * own, so it cannot be opened in the collaborative editor directly — the server
   * seeds a fresh draft from this Callout instead. Only used when the form carries
   * no template-picked source, and only as a seed: the stored default is rewritten
   * by the callout-update mutation, never by editing the draft. Keep it stable for
   * the lifetime of the form — it is part of the draft's source key, so a value
   * that flips mid-session would re-materialize the draft and lose the user's work.
   */
  existingDefaultSourceCalloutId?: string;
};

/**
 * Wraps `ResponseDefaultsDialog` and provides the two integration-only slots:
 *
 * 1. **Template picker** — the shared CRD `TemplatePicker` in `mode:'select'`.
 *    Offers a **Post** template for the post/memo default description and a
 *    **Whiteboard** template for the default whiteboard, sourced from the
 *    space's templates set + its account + the platform library. Selecting a
 *    template applies its content to the matching contribution default.
 *
 * 2. **Whiteboard defaults** — source selection and live editing on a lazily
 *    materialized server-owned draft. GraphQL carries only the draft Whiteboard id.
 */
export function ResponseDefaultsConnector({
  open,
  onOpenChange,
  type,
  showDescription,
  spaceId,
  values,
  onSave,
  markdownUpload,
  whiteboardDraft,
  existingDefaultSourceCalloutId,
}: ResponseDefaultsConnectorProps) {
  const { t } = useTranslation('crd-space');
  const [whiteboardEditorSession, setWhiteboardEditorSession] = useState<number>();
  const dialogSessionRef = useRef(0);
  const initialDraftID = useRef<string | undefined>(undefined);
  const wasOpen = useRef(false);
  useEffect(() => {
    if (open !== wasOpen.current) {
      dialogSessionRef.current += 1;
      if (open) {
        initialDraftID.current = values.whiteboardDraft?.whiteboardID;
      }
    }
    wasOpen.current = open;
  }, [open, values.whiteboardDraft?.whiteboardID]);
  // D20, 2026-05-19 — template-apply target is per type. `post` writes the dialog's draft via the
  // render-prop slot's `applyDraft` helper (the markdown editor binds to the draft, so the value is
  // visible/editable and Save/Cancel behave). This replaced the old
  // `onSave({...values, postDescription: ...})` route, which bypassed the draft and (a) didn't
  // populate `defaultDescription` (no sync effect for that field), (b) was overwritten by the
  // dialog's stale draft on Save, and (c) leaked to the parent on Cancel.
  const supportsTemplate = type === 'post' || type === 'memo' || type === 'whiteboard';
  const templateSlot =
    open && supportsTemplate
      ? ({ applyDraft }: { applyDraft: ApplyDraft }) => (
          <TemplateApplyButton
            key={type}
            applyDraft={applyDraft}
            onWhiteboardSuperseded={handleWhiteboardCleared}
            whiteboard={type === 'whiteboard'}
            rootSpaceId={spaceId}
          />
        )
      : undefined;

  const whiteboardSlot =
    type === 'whiteboard' && whiteboardDraft
      ? ({ draft, applyDraft }: { draft: ContributionDefaults; applyDraft: ApplyDraft }) => {
          // A template the user picked in this form wins; otherwise fall back to the
          // Callout that already stores the default, so editing an existing default
          // opens its content instead of a blank board. With neither, the draft is
          // blank — the create-time behaviour.
          const draftSource =
            draft.sourceWhiteboardId || draft.sourceCalloutId
              ? { sourceWhiteboardID: draft.sourceWhiteboardId, sourceCalloutID: draft.sourceCalloutId }
              : { sourceCalloutID: existingDefaultSourceCalloutId };
          const openEditor = async () => {
            const dialogSession = dialogSessionRef.current;
            const materialized = await whiteboardDraft.materialize(draftSource);
            if (!materialized || dialogSessionRef.current !== dialogSession) return;
            applyDraft({
              whiteboardDraft: materialized,
              whiteboardContentAvailable: true,
              clearWhiteboardContent: false,
            });
            setWhiteboardEditorSession(dialogSession);
          };
          return (
            <>
              <Button variant="outline" size="sm" disabled={whiteboardDraft.loading} onClick={() => void openEditor()}>
                <Pencil className="size-4" aria-hidden="true" />
                {t('framing.edit')}
              </Button>
              {open && whiteboardEditorSession === dialogSessionRef.current && whiteboardDraft.handle && (
                <WhiteboardDraftEditor
                  whiteboardID={whiteboardDraft.handle.whiteboardID}
                  displayName={draft.defaultDisplayName || t('callout.whiteboard')}
                  onClose={() => setWhiteboardEditorSession(undefined)}
                />
              )}
            </>
          );
        }
      : undefined;

  const cancelWhiteboardDraft = async () => {
    dialogSessionRef.current += 1;
    setWhiteboardEditorSession(undefined);
    if (!whiteboardDraft) {
      return true;
    }
    if (whiteboardDraft.handle && whiteboardDraft.handle.whiteboardID === initialDraftID.current) {
      return true;
    }
    return whiteboardDraft.discard();
  };

  // Clearing the default replaces it, so the draft the user materialized in this
  // session is deleted through the canonical Whiteboard deletion path. The stored
  // default is untouched here — the callout-update mutation is what clears it.
  const handleWhiteboardCleared = () => {
    setWhiteboardEditorSession(undefined);
    if (whiteboardDraft?.handle && whiteboardDraft.handle.whiteboardID !== initialDraftID.current) {
      void whiteboardDraft.discard();
    }
  };

  const handleDialogOpenChange = (nextOpen: boolean) => {
    if (!nextOpen) {
      dialogSessionRef.current += 1;
      setWhiteboardEditorSession(undefined);
    }
    onOpenChange(nextOpen);
  };

  return (
    <ResponseDefaultsDialog
      open={open}
      onOpenChange={handleDialogOpenChange}
      type={type}
      showDescription={showDescription}
      values={values}
      onSave={onSave}
      templateSlot={templateSlot}
      whiteboardSlot={whiteboardSlot}
      onCancel={type === 'whiteboard' ? cancelWhiteboardDraft : undefined}
      onWhiteboardCleared={handleWhiteboardCleared}
      disabled={whiteboardDraft?.loading}
      onImageUpload={markdownUpload?.onImageUpload}
      iframeAllowedUrls={markdownUpload?.iframeAllowedUrls}
      onError={markdownUpload?.onError}
    />
  );
}
