import { Bot } from 'lucide-react';
import { useState } from 'react';
import { useTranslation } from 'react-i18next';
import { LONG_MARKDOWN_TEXT_LENGTH } from '@/core/ui/forms/field-length.constants';
import type { BreadcrumbTrailItem } from '@/crd/components/common/BreadcrumbsTrail';
import { VCKnowledgeBaseView } from '@/crd/components/virtualContributor/knowledgeBase/VCKnowledgeBaseView';
import { StorageConfigContextProvider } from '@/domain/storage/StorageBucket/StorageConfigContext';
import { useNativeMarkdownUpload } from '@/main/crdPages/markdown/useNativeMarkdownUpload';
import { CalloutFormConnector } from '@/main/crdPages/space/callout/CalloutFormConnector';
import { CalloutListConnector } from '@/main/crdPages/space/callout/CalloutListConnector';
import { VC_KNOWLEDGE_BASE_CALLOUT_RESTRICTIONS } from '@/main/crdPages/space/callout/calloutRestrictions';
import { useSetBreadcrumbs } from '@/main/ui/breadcrumbs/BreadcrumbsContext';
import { useVcKnowledgeBaseData } from './useVcKnowledgeBaseData';

/**
 * CRD Knowledge Base page for a Virtual Contributor (`/vc/:nameId/knowledge-base`).
 * Replaces the legacy MUI `KnowledgeBaseDialog`/route. The knowledge body reuses
 * the CRD callouts feed (`CalloutListConnector`) rather than the MUI
 * `CalloutsGroupView`, keeping the page fully in the new design.
 *
 * Authorized viewers can add a callout via the header "Add" button, which opens
 * the shared CRD `CalloutFormConnector`. The connector's outer wrapper only
 * mounts a *space*-scoped storage provider, and this route resolves a VC (not a
 * space) — so we mount a VC-scoped `StorageConfigContextProvider` here for the
 * create-mode markdown/reference uploads.
 */
export const CrdVCKnowledgeBasePage = () => {
  const { t } = useTranslation('crd-profilePages');
  const {
    vcId,
    displayName,
    profileUrl,
    viewProps,
    canEditDescription,
    onSaveDescription,
    callouts,
    calloutsSetId,
    canCreateCallout,
    canReorder,
    calloutsLoading,
  } = useVcKnowledgeBaseData();
  const [createOpen, setCreateOpen] = useState(false);
  const { onImageUpload, iframeAllowedUrls, onError } = useNativeMarkdownUpload(calloutsSetId);
  const markdownUpload = calloutsSetId ? { onImageUpload, iframeAllowedUrls, onError } : undefined;

  // Top-nav breadcrumb trail: VC name (→ its public profile) › Knowledge Base.
  const breadcrumbItems: BreadcrumbTrailItem[] =
    displayName && profileUrl
      ? [{ label: displayName, href: profileUrl, icon: Bot }, { label: t('knowledgeBase.title') }]
      : [];
  useSetBreadcrumbs(breadcrumbItems);

  return (
    <>
      <VCKnowledgeBaseView
        {...viewProps}
        canEditDescription={canEditDescription}
        onSaveDescription={onSaveDescription}
        descriptionMaxLength={LONG_MARKDOWN_TEXT_LENGTH}
        descriptionUpload={markdownUpload}
        canAddCallout={canCreateCallout}
        onAddCallout={() => setCreateOpen(true)}
        calloutsSlot={
          <CalloutListConnector
            callouts={callouts}
            calloutsSetId={calloutsSetId}
            canReorder={canReorder}
            loading={calloutsLoading}
          />
        }
      />

      {canCreateCallout && vcId && (
        <StorageConfigContextProvider locationType="virtualContributor" virtualContributorId={vcId} skip={!createOpen}>
          <CalloutFormConnector
            open={createOpen}
            onOpenChange={setCreateOpen}
            calloutsSetId={calloutsSetId}
            restrictions={VC_KNOWLEDGE_BASE_CALLOUT_RESTRICTIONS}
          />
        </StorageConfigContextProvider>
      )}
    </>
  );
};

export default CrdVCKnowledgeBasePage;
