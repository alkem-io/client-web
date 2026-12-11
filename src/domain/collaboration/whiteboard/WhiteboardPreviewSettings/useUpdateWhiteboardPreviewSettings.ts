import { useTranslation } from 'react-i18next';
import { useUpdateWhiteboardPreviewSettingsMutation } from '@/core/apollo/generated-v2/apollo-hooks';
import { useNotification } from '@/core/ui/notifications/useNotification';
import type { WhiteboardPreviewSettings } from './WhiteboardPreviewSettingsModel';

const useUpdateWhiteboardPreviewSettings = (id: string | undefined) => {
  const { t } = useTranslation();
  const notify = useNotification();

  const [updateDocument] = useUpdateWhiteboardPreviewSettingsMutation();

  const updateWhiteboardPreviewSettings = async ({ mode, coordinates }: WhiteboardPreviewSettings) => {
    if (!id) return false;
    try {
      await updateDocument({
        variables: {
          id,
          settings: { previewSettings: { mode: mode.toLowerCase(), ...(coordinates && { coordinates }) } },
        },
      });
      return true;
    } catch {
      notify(t('apollo.errors.generic'), 'error');
      return false;
    }
  };

  return { updateWhiteboardPreviewSettings };
};

export default useUpdateWhiteboardPreviewSettings;
