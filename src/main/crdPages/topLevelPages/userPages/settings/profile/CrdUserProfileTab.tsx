import { useTranslation } from 'react-i18next';
import { ImageCropDialog } from '@/crd/components/common/ImageCropDialog';
import { UserProfileTabView } from '@/crd/components/user/settings/UserProfileTabView';
import { COUNTRIES } from '@/domain/common/location/countries.constants';
import { useNativeMarkdownUpload } from '@/main/crdPages/markdown/useNativeMarkdownUpload';
import { useUploadGate } from '@/main/crdPages/utils/tabUnsavedChanges';
import { useCityOptions } from '@/main/crdPages/utils/useCityOptions';
import { useNativeReferenceFileUpload } from '@/main/crdPages/utils/useNativeReferenceFileUpload';
import { useSettingsTabUnsavedChanges } from '../../../common/settingsUnsavedChanges';
import useUserPageRouteContext from '../../useUserPageRouteContext';
import useUserProfileTabData from './useUserProfileTabData';

/**
 * Integration page for the User Profile tab. Wires
 * `useUserPageRouteContext` (096) → `useUserProfileTabData` (buffered
 * edits, saved through the settings page's unsaved-changes bar) →
 * `UserProfileTabView` (presentational).
 *
 * Files go through the native file contract on the user: the bio editor's inline images (`useNativeMarkdownUpload`)
 * and the reference files (`useNativeReferenceFileUpload`, checked against the platform's Config.storage limits).
 *
 * Save mutations live in `useUserProfileTabData`;
 * the country list is supplied by the existing domain `COUNTRIES`
 * constants (City suggestions come from `useCityOptions`, lazy-loaded on
 * first focus). CRD components never import that module directly per FR-006.
 */
const CrdUserProfileTab = () => {
  const { t } = useTranslation('crd-contributorSettings');
  const { userId } = useUserPageRouteContext();
  const data = useUserProfileTabData(userId);
  const { onImageUpload, iframeAllowedUrls, onError } = useNativeMarkdownUpload(userId);
  const markdownUpload = userId ? { onImageUpload, iframeAllowedUrls, onError } : undefined;

  const referenceUpload = useNativeReferenceFileUpload(userId, data.uploadLimits);
  const withUploadGate = useUploadGate();
  useSettingsTabUnsavedChanges(withUploadGate(data.unsaved, referenceUpload.uploading));
  const cities = useCityOptions();

  return (
    <>
      <UserProfileTabView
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

const EMPTY_VALUES = {
  profileId: '',
  displayName: '',
  firstName: '',
  lastName: '',
  email: '',
  phone: null,
  tagline: '',
  city: '',
  country: '',
  bio: '',
  skills: { tags: [] as string[] },
  keywords: { tags: [] as string[] },
  avatar: { id: '', uri: null, altText: null },
  references: [] as never[],
  recognizedReferences: { linkedin: null, bsky: null, github: null },
};

export default CrdUserProfileTab;
