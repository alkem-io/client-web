import { useEffect, useRef, useState } from 'react';
import { useV2AgentKnowledgeRefreshQuery } from '@/core/apollo/generated-v2/apollo-hooks';

export function useAgentKnowledgeRefreshStatus(id: string | undefined, enabled: boolean) {
  const [scope, setScope] = useState(() => ({ id, enabled, controller: new AbortController() }));
  if (scope.id !== id || scope.enabled !== enabled) setScope({ id, enabled, controller: new AbortController() });
  const currentScope = scope.id === id && scope.enabled === enabled;
  const deadline = useRef(0);
  // Manager status must be read with current authorization, including when revisiting an actor.
  const { data, error, loading, refetch } = useV2AgentKnowledgeRefreshQuery({
    variables: { id: id ?? '' },
    skip: !enabled || !id || !currentScope,
    fetchPolicy: 'no-cache',
    notifyOnNetworkStatusChange: true,
    context: { queryDeduplication: false, fetchOptions: { signal: scope.controller.signal } },
  });

  useEffect(() => {
    deadline.current = Date.now() + 120_000;
    return () => scope.controller.abort();
  }, [scope]);

  const value = enabled && currentScope && !loading && !error ? data?.agentKnowledgeRefresh : undefined;
  useEffect(() => {
    if (!value?.inProgress || Date.now() + 10_000 > deadline.current) return;
    const timer = setTimeout(() => {
      void refetch().catch(() => {});
    }, 10_000);
    return () => clearTimeout(timer);
  }, [value, refetch]);

  const checkStatus = () => {
    if (!enabled || scope.controller.signal.aborted) return;
    deadline.current = Date.now() + 120_000;
    void refetch().catch(() => {});
  };
  return {
    lastUpdatedIso: value?.lastCompletedAt ?? undefined,
    lastUpdatedUnavailable: !value,
    refreshInProgress: value?.inProgress ?? false,
    checkingStatus: enabled && loading,
    checkStatus,
  };
}
