import { expect, test } from 'vitest';
import { mapNativeWizardSpaces } from '../vcCreationWizardMapper';

const space = (id: string, depth: number, read: boolean, parent?: { id: string }) => ({
  id,
  depth,
  parent,
  can: { read },
  about: { displayName: id, avatar: [{ namespace: 'profile', name: 'avatar', value: { file_id: id } }] },
});

test('native wizard spaces preserve the readable account tree across all requested depths', () => {
  const root = space('root', 0, true);
  const hidden = space('hidden', 1, false, root);
  const visible = space('visible', 1, true, root);
  expect(
    mapNativeWizardSpaces([root, hidden, visible, space('deep', 2, true, visible), space('orphan', 2, true, hidden)])
  ).toMatchObject([
    {
      id: 'root',
      level: 'space',
      avatarUrl: '/api/files/root',
      subspaces: [{ id: 'visible', level: 'subspace', subspaces: [{ id: 'deep' }] }],
    },
  ]);
});
