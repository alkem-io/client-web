import { useTranslation } from 'react-i18next';
import { ContentUnavailable } from '@/crd/components/common/ContentUnavailable';
import { VCSettingsTabView } from '@/crd/components/virtualContributor/settings/VCSettingsTabView';
import { useNativeMarkdownUpload } from '@/main/crdPages/markdown/useNativeMarkdownUpload';
import useUrlResolver from '@/main/routing/urlResolver/useUrlResolver';
import { useSettingsTabUnsavedChanges } from '../../../common/settingsUnsavedChanges';
import useVcSettingsTabData from './useVcSettingsTabData';

const CrdVCSettingsTab = () => {
  const { t } = useTranslation('crd-contributorSettings');
  const { vcId } = useUrlResolver();
  const data = useVcSettingsTabData({ vcId });
  useSettingsTabUnsavedChanges(data.unsaved);
  const { onImageUpload, iframeAllowedUrls, onError } = useNativeMarkdownUpload(vcId);
  const markdownUpload = vcId ? { onImageUpload, iframeAllowedUrls, onError } : undefined;

  if (data.discoveryUnavailable) return <ContentUnavailable />;

  return (
    <VCSettingsTabView
      loading={data.loading}
      visibility={data.visibility}
      bodyOfKnowledge={
        data.bodyOfKnowledge
          ? { ...data.bodyOfKnowledge, refreshLabel: t('vc.bodyOfKnowledge.refreshLabel') }
          : undefined
      }
      prompt={data.prompt ? { ...data.prompt, helpText: t('vc.prompt.helpText'), ...markdownUpload } : undefined}
      externalConfig={data.externalConfig}
      promptGraph={data.promptGraph}
    />
  );
};

export default CrdVCSettingsTab;
