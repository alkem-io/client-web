import { useTranslation } from 'react-i18next';
import type { WhiteboardPreviewSettings } from '@/core/apollo/generated/graphql-schema';
import { NOT_AVAILABLE_YET_KEY } from '@/core/apollo/hooks/nativeErrorWording';
import { useNotification } from '@/core/ui/notifications/useNotification';

/**
 * The preview viewport the collaboration service renders the whiteboard preview from. The server serves no write of it
 * yet (deferred to the next wave), so choosing a preview mode or crop says the action is not available yet and sends
 * nothing; the client never uploads a preview, the collaboration service renders it.
 */
const useUpdateWhiteboardPreviewSettings = () => {
  const { t } = useTranslation();
  const notify = useNotification();

  const updateWhiteboardPreviewSettings = async (_previewSettings: WhiteboardPreviewSettings) => {
    notify(t(NOT_AVAILABLE_YET_KEY), 'error');
  };

  return { updateWhiteboardPreviewSettings };
};

export default useUpdateWhiteboardPreviewSettings;
