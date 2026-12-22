import { useState } from 'react';
import { useTranslation } from 'react-i18next';
import { useNativeConfigurationQuery, useSetPlatformLogoMutation } from '@/core/apollo/generated-v2/apollo-hooks';
import { useApolloErrorHandler } from '@/core/apollo/hooks/useApolloErrorHandler';
import { useNotification } from '@/core/ui/notifications/useNotification';
import { PlatformLogoPicker } from '@/crd/components/admin/logo/PlatformLogoPicker';
import {
  PLATFORM_LOGO_IDS,
  type PlatformLogoId,
  platformLogoSrc,
  toPlatformLogoId,
} from '@/main/ui/layout/platformLogo';
import { writeCachedPlatformLogo } from './writeCachedPlatformLogo';

/** The admin Logo section: choose the platform's top-bar logo, stored in the platform settings. */
const CrdAdminLogoPage = () => {
  const { t } = useTranslation('crd-admin');
  const notify = useNotification();
  // The v2 client has no global error link: this is the one error toast of a refused save.
  const handleError = useApolloErrorHandler();
  const config = useNativeConfigurationQuery().data?.config;
  const stored = toPlatformLogoId(config?.logo);
  const [selected, setSelected] = useState<PlatformLogoId>(stored);
  const [setPlatformLogo, { loading: saving }] = useSetPlatformLogoMutation();

  if (!config) return null;

  return (
    <PlatformLogoPicker
      title={t('logo.title')}
      description={t('logo.description')}
      saveLabel={t('logo.save')}
      options={PLATFORM_LOGO_IDS.map(id => ({ id, label: t(`logo.options.${id}`), src: platformLogoSrc(id) }))}
      value={selected}
      onChange={id => setSelected(toPlatformLogoId(id))}
      saveDisabled={selected === stored || saving}
      onSave={() => {
        void setPlatformLogo({
          variables: { platformId: config.platformId, value: { logo: selected } },
          update: cache => writeCachedPlatformLogo(cache, selected),
          onCompleted: () => notify(t('logo.saved'), 'success'),
          onError: handleError,
        });
      }}
    />
  );
};

export default CrdAdminLogoPage;
