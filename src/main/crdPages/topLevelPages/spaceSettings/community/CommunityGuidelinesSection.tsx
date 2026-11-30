import { useRef, useState } from 'react';
import { useTranslation } from 'react-i18next';
import {
  useSpaceSettingsCreateGuidelinesTemplateMutation,
  useSpaceSettingsGuidelinesTemplateLazyQuery,
  useSpaceSettingsUpdateGuidelinesTemplateMutation,
} from '@/core/apollo/generated-v2/apollo-hooks';
import { NOT_AVAILABLE_YET_KEY } from '@/core/apollo/hooks/nativeErrorWording';
import { ConfirmationDialog } from '@/crd/components/dialogs/ConfirmationDialog';
import { CommunityGuidelinesEditor } from '@/crd/components/space/settings/CommunityGuidelinesEditor';
import { CommunityGuidelinesPreview } from '@/crd/components/space/settings/CommunityGuidelinesPreview';
import { SettingsEditorDialog } from '@/crd/components/space/settings/SettingsEditorDialog';
import { TemplateFormDialog } from '@/crd/components/templates/TemplateFormDialog';
import { TemplatePicker } from '@/crd/components/templates/TemplatePicker';
import type { TemplateContent } from '@/crd/components/templates/types';
import type { MarkdownUploadProps } from '@/crd/forms/markdown/MarkdownEditor';
import { Button } from '@/crd/primitives/button';
import { facetLinks } from '@/domain/space/about/aboutFacets';
import { useMarkdownEditorIntegration } from '@/main/crdPages/markdown/useMarkdownEditorIntegration';
import { useReportTemplateFailure } from '@/main/crdPages/templates/settingsTemplates/useReportTemplateFailure';
import { useNativeTemplatePickerSources } from '@/main/crdPages/templates/settingsTemplates/useSettingsPostTemplatePicker';
import { useSaveAsTemplate } from '@/main/crdPages/templates/useSaveAsTemplate';
import type { UseCommunityGuidelinesDataResult } from './useCommunityGuidelinesData';

type CommunityGuidelinesSectionProps = {
  guidelines: UseCommunityGuidelinesDataResult;
  rootSpaceId?: string;
  accountId?: string;
  markdown: MarkdownUploadProps;
  subspace?: boolean;
};

/** Community tab → Community Guidelines: rendered preview inline, editing (and templates) in a dialog. */
export function CommunityGuidelinesSection({
  guidelines,
  rootSpaceId,
  accountId,
  markdown,
  subspace,
}: CommunityGuidelinesSectionProps) {
  const { t } = useTranslation('crd-spaceSettings');
  const { t: tCommon } = useTranslation();
  const [editing, setEditing] = useState(false);
  const [confirm, setConfirm] = useState(false);
  const [openPicker, setOpenPicker] = useState(false);
  const [search, setSearch] = useState('');
  const [preview, setPreview] = useState<{ id: string; content?: TemplateContent; unavailable?: boolean }>();
  const previewRequest = useRef(0);
  const [readBody] = useSpaceSettingsGuidelinesTemplateLazyQuery();
  const report = useReportTemplateFailure();
  const sources = useNativeTemplatePickerSources({ rootSpaceId, accountId }, 'GUIDELINES', openPicker, report);
  const [createTemplate] = useSpaceSettingsCreateGuidelinesTemplateMutation();
  const [updateTemplate] = useSpaceSettingsUpdateGuidelinesTemplateMutation();
  // Save-as always opens the create flow → temporary bucket.
  const createMarkdown = useMarkdownEditorIntegration({ temporaryLocation: true });
  const createdTemplate = useRef<string | undefined>(undefined);
  const saveAs = useSaveAsTemplate({
    templatesSetId: rootSpaceId,
    markdownUpload: { create: createMarkdown, edit: markdown },
    referenceUpload: {
      onFileUpload: guidelines.onReferenceFileUpload,
      accept: guidelines.referenceUploadAccept,
      uploading: guidelines.referenceUploading,
    },
    createGuidelines: async value => {
      if (!rootSpaceId) return;
      const about = { displayName: value.name, description: value.description };
      const init = {
        section: {
          value: { displayName: value.title, description: value.guidelinesMarkdown },
          links: value.references
            .filter(link => link.uri.trim())
            .map(link => ({
              uri: link.uri.trim(),
              title: link.name,
              description: link.description,
            })),
        },
      };
      try {
        if (!createdTemplate.current) {
          const result = await createTemplate({ variables: { scope: rootSpaceId, about, init } });
          createdTemplate.current = result.data?.createTemplate.node.id;
          if (!createdTemplate.current) throw new Error('The guidelines template was not returned');
          if (value.tags.length === 0) return;
        }
        // Tags have a separate UpdateTemplate input. If it fails the next save uses the same template.
        await updateTemplate({ variables: { id: createdTemplate.current, about, init, tags: value.tags } });
      } catch (cause) {
        report(cause);
        throw cause;
      }
    },
  });

  const open = () => {
    setSearch('');
    setPreview(undefined);
    setOpenPicker(true);
  };
  const close = () => {
    previewRequest.current += 1;
    setOpenPicker(false);
  };

  const readPreview = async (id: string) => {
    const current = ++previewRequest.current;
    setPreview({ id });
    try {
      const { data, error } = await readBody({ variables: { template: id } });
      if (current !== previewRequest.current) return;
      if (error) throw error;
      const node = data?.node;
      const facets = node && 'about' in node ? node.about.facets : [];
      const value = facets.find(facet => facet.name === 'guidelines')?.value as
        | { displayName?: string; description?: string }
        | undefined;
      setPreview(
        value
          ? {
              id,
              content: {
                type: 'communityGuidelines',
                title: value.displayName ?? '',
                guidelinesMarkdown: value.description ?? '',
                references: facetLinks(facets, 'guidelines').map(link => ({
                  id: link.id,
                  name: link.title ?? '',
                  uri: link.uri,
                  description: link.description ?? undefined,
                })),
              },
            }
          : { id, unavailable: true }
      );
    } catch (cause) {
      if (current !== previewRequest.current) return;
      setPreview({ id, unavailable: true });
      report(cause);
    }
  };

  return (
    <>
      <CommunityGuidelinesPreview
        value={guidelines.value}
        loading={guidelines.loading}
        onEdit={() => setEditing(true)}
      />
      <SettingsEditorDialog
        open={editing}
        title={t('community.guidelines.title')}
        isDirty={guidelines.isDirty}
        canSave={guidelines.canSave}
        saving={guidelines.submitting}
        onSave={guidelines.onSave}
        onDiscard={guidelines.onReset}
        onClose={() => setEditing(false)}
        headerActions={
          <>
            <Button
              type="button"
              variant="outline"
              size="sm"
              onClick={() => (guidelines.hasContent ? setConfirm(true) : open())}
              disabled={guidelines.submitting || guidelines.referenceUploading}
            >
              {t('community.guidelines.applyTemplate')}
            </Button>
            <Button
              type="button"
              variant="outline"
              size="sm"
              disabled={guidelines.submitting || guidelines.referenceUploading || !rootSpaceId}
              onClick={() => {
                createdTemplate.current = undefined;
                saveAs.openSaveAs({
                  kind: 'communityGuidelines',
                  title: guidelines.value.title,
                  bodyMarkdown: guidelines.value.body,
                  references: guidelines.value.references,
                });
              }}
            >
              {t('community.guidelines.saveAsTemplate')}
            </Button>
          </>
        }
      >
        <CommunityGuidelinesEditor
          value={guidelines.value}
          loading={guidelines.loading}
          submitting={guidelines.submitting}
          canSave={guidelines.canSave}
          onChange={guidelines.onChange}
          onSave={() => void guidelines.onSave()}
          onReferenceFileUpload={guidelines.onReferenceFileUpload}
          referenceUploadAccept={guidelines.referenceUploadAccept}
          referencesKey={guidelines.resetGeneration}
          hideActions={true}
          subspace={subspace}
          {...markdown}
        />
      </SettingsEditorDialog>
      <TemplateFormDialog {...saveAs.form} />
      <TemplatePicker
        mode="select"
        open={openPicker}
        onClose={close}
        allowedTypes={['communityGuidelines']}
        sources={sources}
        search={search}
        onSearchChange={setSearch}
        onPreview={id => void readPreview(id)}
        onSelect={id => {
          if (id === null) close();
          else
            void guidelines.onApplyTemplate(id).then(applied => {
              if (applied) close();
            });
        }}
        previewId={preview?.id}
        previewContent={preview?.content}
        previewLoading={Boolean(preview && !preview.content && !preview.unavailable)}
        previewNotice={preview?.unavailable ? tCommon(NOT_AVAILABLE_YET_KEY) : undefined}
      />
      <ConfirmationDialog
        open={confirm}
        onOpenChange={setConfirm}
        variant="destructive"
        title={t('community.guidelines.applyConfirm.title')}
        description={t('community.guidelines.applyConfirm.description')}
        confirmLabel={t('community.guidelines.applyConfirm.confirm')}
        cancelLabel={t('community.guidelines.applyConfirm.cancel')}
        onConfirm={() => {
          setConfirm(false);
          open();
        }}
        onCancel={() => setConfirm(false)}
      />
    </>
  );
}
