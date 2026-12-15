import { useV2VcOwnedKnowledgeQuery } from '@/core/apollo/generated-v2/apollo-hooks';
import { useKnowledgeUnavailable } from './useKnowledgeUnavailable';
import { useRefreshAgentKnowledge } from './useRefreshAgentKnowledge';

const useKnowledgeBase = ({ id }: { id: string | undefined }) => {
  const { data, loading } = useV2VcOwnedKnowledgeQuery({ variables: { id: id ?? '' }, skip: !id });
  const node = data?.subtree?.edges[0]?.node;
  const knowledge = node?.entityType === 'knowledge_base' && 'privileges' in node ? node : undefined;
  const agent = data?.node;
  const canRefresh = Boolean(agent && 'can' in agent && agent.can.privileges.includes('UPDATE'));
  const { refreshKnowledge, loading: ingestLoading } = useRefreshAgentKnowledge();
  const ingestKnowledge = async () => {
    if (id && canRefresh) await refreshKnowledge(id);
  };
  const unavailable = useKnowledgeUnavailable();
  const updateDescription = async () => {
    unavailable();
    return false;
  };

  return {
    id: knowledge?.id,
    loading,
    privileges: knowledge?.privileges ?? [],
    knowledgeBaseDescription: knowledge?.about?.description ?? undefined,
    updateDescription,
    canRefresh,
    ingestKnowledge,
    ingestLoading,
    hasReadAccess: knowledge?.privileges.includes('READ') ?? false,
  };
};

export default useKnowledgeBase;
