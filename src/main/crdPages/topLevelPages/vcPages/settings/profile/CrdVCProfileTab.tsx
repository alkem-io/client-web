import { useTranslation } from 'react-i18next';
import { ContentUnavailable } from '@/crd/components/common/ContentUnavailable';
import { ImageCropDialog } from '@/crd/components/common/ImageCropDialog';
import { VCProfileTabView } from '@/crd/components/virtualContributor/settings/VCProfileTabView';
import type {
  VcProfileFormValues,
  VcReadOnlyMetadataRow,
} from '@/crd/components/virtualContributor/settings/VCProfileTabView.types';
import { useNativeMarkdownUpload } from '@/main/crdPages/markdown/useNativeMarkdownUpload';
import { useUploadGate } from '@/main/crdPages/utils/tabUnsavedChanges';
import { useNativeReferenceFileUpload } from '@/main/crdPages/utils/useNativeReferenceFileUpload';
import useUrlResolver from '@/main/routing/urlResolver/useUrlResolver';
import { useSettingsTabUnsavedChanges } from '../../../common/settingsUnsavedChanges';
import useVcProfileTabData from './useVcProfileTabData';

const CrdVCProfileTab = () => {
  const { t } = useTranslation('crd-contributorSettings');
  const { vcId } = useUrlResolver();
  const data = useVcProfileTabData(vcId);
  const { onImageUpload, iframeAllowedUrls, onError } = useNativeMarkdownUpload(vcId);
  const markdownUpload = vcId ? { onImageUpload, iframeAllowedUrls, onError } : undefined;
  const referenceUpload = useNativeReferenceFileUpload(vcId, data.uploadLimits);
  const withUploadGate = useUploadGate();
  useSettingsTabUnsavedChanges(withUploadGate(data.unsaved, referenceUpload.uploading));

  const provider = data.vc?.account?.host;
  const host: VcReadOnlyMetadataRow | undefined = provider?.about?.displayName
    ? {
        label: t('vc.profile.metadata.hostLabel'),
        value: provider.about.displayName,
        href: provider.url ?? undefined,
      }
    : undefined;

  const bokDescription = data.vc?.knowledgeDescription;
  const bodyOfKnowledge: VcReadOnlyMetadataRow | undefined = bokDescription
    ? {
        label: t('vc.profile.metadata.bodyOfKnowledgeLabel'),
        value: bokDescription,
      }
    : undefined;

  if (data.error) return <ContentUnavailable />;

  return (
    <>
      <VCProfileTabView
        values={data.values ?? EMPTY_VALUES}
        loading={data.loading}
        disabled={data.unsaved.saving}
        onChange={data.onChange}
        referencesKey={data.resetGeneration}
        onReferencesChange={data.onReferencesChange}
        onReferenceFileUpload={referenceUpload.onFileUpload}
        referenceUploadAccept={referenceUpload.accept}
        onUploadAvatar={data.onUploadAvatar}
        uploadingAvatar={data.uploadingAvatar}
        metadata={{ host, bodyOfKnowledge }}
        {...markdownUpload}
      />
      <ImageCropDialog
        open={data.pendingAvatarCrop !== null}
        file={data.pendingAvatarCrop?.file}
        config={data.pendingAvatarCrop?.config ?? {}}
        onSave={({ file, altText }) => data.onAvatarCropComplete(file, altText)}
        onCancel={data.onAvatarCropCancel}
        title={t('shared.avatarCropDialog.title')}
        description={t('shared.avatarCropDialog.description')}
        altTextLabel={t('shared.avatarCropDialog.altTextLabel')}
        altTextPlaceholder={t('shared.avatarCropDialog.altTextPlaceholder')}
        saveLabel={t('shared.save')}
        savingLabel={t('shared.saving')}
        cancelLabel={t('shared.cancel')}
      />
    </>
  );
};

const EMPTY_VALUES: VcProfileFormValues = {
  profileId: '',
  displayName: '',
  tagline: '',
  description: '',
  keywords: { id: undefined, tags: [] },
  avatar: { id: '', uri: null, altText: null },
  references: [],
};

export default CrdVCProfileTab;
