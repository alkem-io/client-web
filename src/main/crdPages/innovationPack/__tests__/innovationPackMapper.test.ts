import { describe, expect, it } from 'vitest';
import { mapNativePackToAdmin, toPackUpdate } from '../innovationPackMapper';

const pack = {
  __typename: 'InnovationPack' as const,
  id: 'pack-1',
  about: {
    displayName: 'Example pack',
    description: 'Native templates',
    avatar: [{ namespace: 'profile', name: 'avatar', value: { file_id: 'pack-avatar' } }],
  },
  url: '/innovation-packs/example',
  host: {
    __typename: 'Organization' as const,
    id: 'host-1',
    url: null,
    about: { displayName: 'Example organization', avatar: [] },
  },
  tags: ['templates'],
  templateCount: 1,
  can: { update: true },
  searchVisibility: 'HIDDEN' as const,
  listed: true,
  links: [
    {
      id: 'link-1',
      uri: 'https://example.test/guide',
      role: 'reference',
      title: 'Guide',
      description: null,
      file: null,
    },
    { id: 'link-2', uri: 'https://example.test', role: 'website', title: null, description: null, file: null },
  ],
};

describe('native pack admin mapping', () => {
  it('uses the owner, native avatar and reference link ids returned by the pack', () => {
    const { basics, detail } = mapNativePackToAdmin(pack);
    expect(basics).toMatchObject({
      displayName: 'Example pack',
      avatarUrl: '/api/files/pack-avatar',
      url: '/innovation-packs/example',
      tags: ['templates'],
    });
    expect(detail).toMatchObject({
      providerName: 'Example organization',
      formValues: {
        references: [{ id: 'link-1', name: 'Guide', uri: 'https://example.test/guide', description: '' }],
        listedInStore: true,
        searchVisibility: 'hidden',
      },
    });
  });

  it('sends display and catalogue flags in the update, with links and labels handled by their own writes', () => {
    const { detail } = mapNativePackToAdmin(pack);
    expect(toPackUpdate(detail.id, { ...detail.formValues, searchVisibility: 'public' })).toEqual({
      id: 'pack-1',
      about: { displayName: 'Example pack', description: 'Native templates' },
      listed: true,
      searchVisibility: 'PUBLIC',
    });
  });
});
