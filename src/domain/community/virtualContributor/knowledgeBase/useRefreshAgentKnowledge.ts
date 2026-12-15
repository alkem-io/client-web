import type { ApolloError } from '@apollo/client';
import { useTranslation } from 'react-i18next';
import { useV2RefreshAgentKnowledgeMutation } from '@/core/apollo/generated-v2/apollo-hooks';
import { useApolloErrorHandler } from '@/core/apollo/hooks/useApolloErrorHandler';
import { useNotification } from '@/core/ui/notifications/useNotification';

export function useRefreshAgentKnowledge() {
  const [refresh, { loading }] = useV2RefreshAgentKnowledgeMutation();
  const { t } = useTranslation('crd-contributorSettings');
  const notify = useNotification();
  const handleError = useApolloErrorHandler();

  const refreshKnowledge = async (id: string) => {
    try {
      await refresh({ variables: { id } });
      notify(t('vc.bodyOfKnowledge.refreshQueued'), 'success');
      return true;
    } catch (error) {
      handleError(error as ApolloError);
      return false;
    }
  };

  return { refreshKnowledge, loading };
}
