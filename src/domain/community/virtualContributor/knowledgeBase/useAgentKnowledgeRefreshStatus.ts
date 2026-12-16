import { useEffect, useRef, useState } from 'react';
import { useV2AgentKnowledgeRefreshQuery } from '@/core/apollo/generated-v2/apollo-hooks';

export function useAgentKnowledgeRefreshStatus(id: string | undefined, enabled: boolean) {
  const [scope, setScope] = useState(() => ({ id, enabled, controller: new AbortController() }));
  if (scope.id !== id || scope.enabled !== enabled) setScope({ id, enabled, controller: new AbortController() });
  const currentScope = scope.id === id && scope.enabled === enabled;
  const activeScope = useRef(scope);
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
    activeScope.current = scope;
    deadline.current = Date.now() + 120_000;
    return () => scope.controller.abort();
  }, [scope]);

  const settled = enabled && currentScope && !loading;
  const result = settled && !error ? data?.agentKnowledgeRefresh : undefined;
  // A recheck keeps the last answer read in this scope on screen; a refused or failed read clears it.
  const [last, setLast] = useState<{ scope: typeof scope; result: typeof result }>();
  if (settled && (last?.scope !== scope || last.result !== result)) setLast({ scope, result });
  const kept = currentScope && last?.scope === scope ? last.result : undefined;
  const value = settled ? result : kept;
  useEffect(() => {
    if (loading || !value?.inProgress || Date.now() + 10_000 > deadline.current) return;
    const timer = setTimeout(() => {
      void refetch().catch(() => {});
    }, 10_000);
    return () => clearTimeout(timer);
  }, [value, loading, refetch]);

  // A queue acceptance can arrive after the manager left and returned, so the check goes to the scope on screen.
  const checkStatus = (actorId: string) => {
    const active = activeScope.current;
    if (!active.enabled || active.id !== actorId || active.controller.signal.aborted) return;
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
