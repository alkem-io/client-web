import { Trans, useTranslation } from 'react-i18next';
import { useNativeFoundation } from '@/core/foundation/NativeFoundationProvider';
import type TranslationKey from '@/core/i18n/utils/TranslationKey';
import PageContentRibbon from '@/crd/components/common/PageContentRibbon';

/**
 *
 * @deprecated ?? https://github.com/alkem-io/client-web/issues/9952
 * @returns
 */
const CrdInnovationHubOutsideRibbon = ({ label }: { label: TranslationKey }) => {
  const { t } = useTranslation();

  const { data } = useNativeFoundation();
  const innovationHub = data?.resolve?.homepage;

  if (!innovationHub) {
    return null;
  }

  return (
    <PageContentRibbon>
      <Trans
        t={t}
        i18nKey={label as any}
        values={{ space: innovationHub.about.displayName ?? '' }}
        components={{ strong: <strong /> }}
      />
    </PageContentRibbon>
  );
};

export default CrdInnovationHubOutsideRibbon;
