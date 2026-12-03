import { useV2VcOwnedKnowledgeQuery } from '@/core/apollo/generated-v2/apollo-hooks';
import { useKnowledgeUnavailable } from './useKnowledgeUnavailable';

const useKnowledgeBase = ({ id }: { id: string | undefined }) => {
  const { data, loading } = useV2VcOwnedKnowledgeQuery({ variables: { id: id ?? '' }, skip: !id });
  const node = data?.subtree?.edges[0]?.node;
  const knowledge = node?.entityType === 'knowledge_base' && 'privileges' in node ? node : undefined;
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
    ingestKnowledge: unavailable,
    ingestLoading: false,
    hasReadAccess: knowledge?.privileges.includes('READ') ?? false,
  };
};

export default useKnowledgeBase;
