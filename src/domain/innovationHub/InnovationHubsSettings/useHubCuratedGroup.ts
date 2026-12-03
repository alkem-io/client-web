import { useState } from 'react';
import { useNativeHubSetCuratedMutation } from '@/core/apollo/generated-v2/apollo-hooks';
import type { NativeHubDetailsFragment } from '@/core/apollo/generated-v2/graphql-schema';

type Item = NonNullable<NativeHubDetailsFragment['curated']>[number];
type Resource = Item['node'];

export function useHubCuratedGroup<T extends 'Space' | 'InnovationPack' | 'Agent'>(
  hub: NativeHubDetailsFragment | undefined,
  refetch: () => Promise<unknown>,
  type: T,
  onSaved: (change: 'added' | 'removed' | 'reordered') => void
) {
  const [write] = useNativeHubSetCuratedMutation();
  const [busy, setBusy] = useState(false);
  const items = hub?.curated ?? [];
  const belongs = (node: Resource): node is Extract<Resource, { __typename?: T }> => node.__typename === type;
  const group = items.map(({ node }) => node).filter(belongs);
  const ids = group.map(node => node.id);

  const save = async (groupIds: string[], change: 'added' | 'removed' | 'reordered') => {
    if (!hub || hub.curated == null || busy) return;
    const remaining = [...groupIds];
    const targets = items.flatMap(({ node }) => {
      if (!belongs(node)) return [node.id];
      const next = remaining.shift();
      return next ? [next] : [];
    });
    targets.push(...remaining);
    const byId = new Map(items.map(item => [item.node.id, item]));
    const curated = targets.flatMap((id, sortOrder) => {
      const item = byId.get(id);
      return item ? [{ ...item, sortOrder }] : [];
    });
    setBusy(true);
    try {
      await write({
        variables: { owner: hub.id, targets },
        optimisticResponse: { setReferences: { ...hub, __typename: 'InnovationHub', curated } },
      });
      await refetch();
      onSaved(change);
    } catch {
      // The Apollo error handler presents the refusal.
    } finally {
      setBusy(false);
    }
  };

  return {
    group,
    busy,
    add: async (id: string) => {
      if (!ids.includes(id)) await save([...ids, id], 'added');
    },
    remove: (id: string) =>
      save(
        ids.filter(current => current !== id),
        'removed'
      ),
    reorder: (ids: string[]) => save(ids, 'reordered'),
  };
}
