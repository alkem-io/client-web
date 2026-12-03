import { useEffect, useRef } from 'react';
import {
  useNativeInnovationPackManageQuery,
  useNativeInnovationPackProfileQuery,
  useNativeInnovationPackTemplatesQuery,
} from '@/core/apollo/generated-v2/apollo-hooks';
import { TEMPLATE_TYPE_ORDER } from '@/crd/components/templates/types';
import { aboutImage } from '@/domain/common/visual/v2/aboutImage';
import { mapLibraryPack, mapLibraryTemplate } from '@/main/crdPages/innovationLibrary/innovationLibraryMapper';
import { useLibraryTemplatePreview } from '@/main/crdPages/innovationLibrary/innovationLibraryPreview';
import { buildInnovationPackSettingsUrl } from '@/main/routing/urlBuilders';
import useUrlResolver from '@/main/routing/urlResolver/useUrlResolver';

export function useInnovationPackProfile() {
  const { innovationPackId, templateId, loading: resolvingUrl } = useUrlResolver();
  const options = { variables: { id: innovationPackId ?? '' }, skip: !innovationPackId };
  const { data, loading: loadingPack, error } = useNativeInnovationPackProfileQuery(options);
  const {
    data: templatesData,
    loading: templatesLoading,
    error: templatesError,
  } = useNativeInnovationPackTemplatesQuery(options);
  const node = data?.node;
  const packNode = node?.__typename === 'InnovationPack' ? node : undefined;
  const { data: manageData, error: manageError } = useNativeInnovationPackManageQuery({
    ...options,
    skip: !packNode,
  });
  const pack = packNode && {
    ...mapLibraryPack(packNode),
    bannerUrl: aboutImage(packNode.about, 'avatar')?.uri,
  };
  const canManage = manageData?.node?.__typename === 'InnovationPack' && manageData.node.can.update;
  const templates = (templatesData?.templates ?? []).map(mapLibraryTemplate);
  const categories = TEMPLATE_TYPE_ORDER.map(type => ({
    type,
    templates: templates.filter(card => card.type === type),
  }));
  const { preview, openPreview, closePreview } = useLibraryTemplatePreview();

  const openedDeepLink = useRef<string>(undefined);
  const deepLink = templateId ? templates.find(card => card.id === templateId) : undefined;
  useEffect(() => {
    if (!templateId) openedDeepLink.current = undefined;
    if (deepLink && openedDeepLink.current !== deepLink.id) {
      openedDeepLink.current = deepLink.id;
      void openPreview(deepLink);
    }
  }, [templateId, deepLink, openPreview]);

  const loading = resolvingUrl || loadingPack;
  return {
    notFound: !loading && !error && !pack,
    error,
    pack,
    canManage,
    manageError,
    references: packNode?.links?.map(link => ({ id: link.id, name: link.title ?? '', uri: link.uri })),
    adminHref: pack?.url ? buildInnovationPackSettingsUrl(pack.url) : undefined,
    categories,
    templatesLoading,
    templatesError,
    onTemplatePreview: (id: string) => {
      const template = templates.find(card => card.id === id);
      if (template) void openPreview(template);
    },
    preview,
    closePreview,
  };
}
