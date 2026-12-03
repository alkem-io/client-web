import { useTranslation } from 'react-i18next';
import { ContentUnavailable } from '@/crd/components/common/ContentUnavailable';
import { ImageCropDialog } from '@/crd/components/common/ImageCropDialog';
import { OrgProfileTabView } from '@/crd/components/organization/settings/OrgProfileTabView';
import { COUNTRIES } from '@/domain/common/location/countries.constants';
import { useOrganizationContext } from '@/domain/community/organization/hooks/useOrganizationContext';
import { useNativeMarkdownUpload } from '@/main/crdPages/markdown/useNativeMarkdownUpload';
import { useUploadGate } from '@/main/crdPages/utils/tabUnsavedChanges';
import { useCityOptions } from '@/main/crdPages/utils/useCityOptions';
import { useNativeReferenceFileUpload } from '@/main/crdPages/utils/useNativeReferenceFileUpload';
import { useSettingsTabUnsavedChanges } from '../../../common/settingsUnsavedChanges';
import useOrgProfileTabData from './useOrgProfileTabData';

const EMPTY_VALUES = {
  profileId: '',
  organizationId: '',
  nameID: '',
  displayName: '',
  tagline: '',
  description: '',
  city: '',
  country: '',
  keywords: { id: undefined, tags: [] as string[] },
  capabilities: { id: undefined, tags: [] as string[] },
  contactEmail: '',
  domain: '',
  legalEntityName: '',
  website: '',
  avatar: { id: '', uri: null, altText: null },
  references: [] as never[],
  recognizedReferences: { linkedin: null, bsky: null, github: null },
  verifiedStatus: 'notVerified' as const,
};

const CrdOrgProfileTab = () => {
  const cities = useCityOptions();
  const { t } = useTranslation('crd-contributorSettings');
  const { organizationId } = useOrganizationContext();
  const data = useOrgProfileTabData(organizationId);
  const markdownUpload = useNativeMarkdownUpload(organizationId);
  const referenceUpload = useNativeReferenceFileUpload(organizationId, data.uploadLimits);
  const withUploadGate = useUploadGate();
  useSettingsTabUnsavedChanges(withUploadGate(data.unsaved, referenceUpload.uploading));

  if (data.error || (!data.loading && !data.values)) return <ContentUnavailable />;

  return (
    <>
      <OrgProfileTabView
        values={data.values ?? EMPTY_VALUES}
        countries={COUNTRIES}
        cityOptions={cities.options}
        onCityFocus={cities.onRequest}
        loading={data.loading}
        disabled={data.unsaved.saving}
        onChange={data.onChange}
        referencesKey={data.resetGeneration}
        onReferencesChange={data.onReferencesChange}
        onReferenceFileUpload={referenceUpload.onFileUpload}
        referenceUploadAccept={referenceUpload.accept}
        onUpdateRecognizedReference={data.onUpdateRecognizedReference}
        onUploadAvatar={data.onUploadAvatar}
        uploadingAvatar={data.uploadingAvatar}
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

export default CrdOrgProfileTab;
