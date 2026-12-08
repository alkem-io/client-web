import { describe, expect, test } from 'vitest';
import {
  mapOrgHits,
  mapPostHits,
  mapResponseHits,
  mapSpaceHits,
  mapUserHits,
  type SearchOverlayHit,
} from './searchDataMapper';

const avatar = (fileId: string) => [{ namespace: 'profile', name: 'avatar', value: { file_id: fileId } }];
const labels = { organization: 'Organization' };

const engineering = {
  id: 'space-eng',
  url: '/eng',
  about: { displayName: 'Engineering', avatar: avatar('eng-avatar') },
};
const roadmap = { id: 'callout-roadmap', url: '/eng/collaboration/roadmap', about: { displayName: 'Roadmap' } };

const spaceNode = (id: string, depth: number) => ({
  __typename: 'Space' as const,
  id,
  entityType: 'space',
  url: `/${id}`,
  status: 'ACTIVE' as const,
  isContentPublic: true,
  tags: ['energy'],
  depth,
  about: { displayName: `Space ${id}`, tagline: `About ${id}`, avatar: [], card: [] },
  leads: [],
});

const hit = (node: SearchOverlayHit['node'], extra: Partial<SearchOverlayHit> = {}): SearchOverlayHit => ({
  matched: ['plan'],
  node,
  space: engineering,
  parentPost: null,
  ...extra,
});

const calloutHit = hit({
  __typename: 'Post',
  id: 'callout-1',
  entityType: 'post',
  url: '/eng/collaboration/plan',
  createdAt: '2026-11-02T10:00:00Z',
  about: { displayName: 'Quarterly plan', description: 'The plan' },
  author: { __typename: 'User', id: 'user-ann', about: { displayName: 'Ann Lee', avatar: avatar('ann-avatar') } },
});

const documentHit = (
  docType: string,
  extra: Partial<SearchOverlayHit> = {},
  url: string | null = `/eng/doc-${docType}`
) =>
  hit(
    {
      __typename: 'Document',
      id: `doc-${docType}`,
      entityType: 'document',
      url,
      docType: docType as never,
      updatedAt: '2026-11-03T10:00:00Z',
      documentAbout: null,
      preview: { url: '/api/files/preview' },
    },
    { parentPost: roadmap, ...extra }
  );

const responsePostHit = (parentPost: SearchOverlayHit['parentPost']) =>
  hit(
    {
      __typename: 'Post',
      id: 'response-1',
      entityType: 'post',
      url: '/eng/collaboration/roadmap/response-1',
      createdAt: '2026-11-04T10:00:00Z',
      about: { displayName: 'My idea', description: 'x'.repeat(250) },
      author: null,
    },
    { parentPost }
  );

const userHit = hit(
  {
    __typename: 'User',
    id: 'user-1',
    entityType: 'user',
    url: '/user/ann',
    about: { displayName: 'Ann Lee', tagline: 'Engineer', avatar: avatar('ann-avatar') },
  },
  { space: null }
);

const orgHit = hit(
  {
    __typename: 'Organization',
    id: 'org-1',
    entityType: 'organization',
    url: '/organization/acme',
    about: { displayName: 'Acme', tagline: 'We build', avatar: avatar('acme-logo') },
  },
  { space: null }
);

describe('mapSpaceHits', () => {
  test('a top-level space hides its avatar; a subspace shows its avatar and parent', () => {
    const root = spaceNode('root', 0);
    const child = spaceNode('child', 1);
    const cards = mapSpaceHits([
      hit(root, { space: { id: 'root', url: '/root', about: { displayName: 'Space root', avatar: [] } } }),
      hit(child, { matched: [], space: engineering }),
    ]);
    expect(cards.map(card => card.id)).toEqual(['root', 'child']);
    expect(cards[0]).toMatchObject({
      name: 'Space root',
      href: '/root',
      parent: undefined,
      matchedTerms: true,
      depth: 0,
      hideAvatar: true,
    });
    expect(cards[0].leads).toEqual([]);
    expect(cards[1]).toMatchObject({
      matchedTerms: false,
      depth: 1,
      hideAvatar: false,
      parent: { name: 'Engineering', href: '/eng', avatarUrl: '/api/files/eng-avatar', initials: 'E' },
    });
  });

  test('a hit whose node is not served, or a space without a url, is dropped', () => {
    expect(mapSpaceHits([hit(null), hit({ ...spaceNode('hidden', 0), url: null })])).toEqual([]);
  });
});

describe('mapPostHits', () => {
  test('callout hits come first, then framing documents, each typed from what the API serves', () => {
    const cards = mapPostHits([calloutHit], [documentHit('EXCALIDRAW'), documentHit('RICHTEXT'), documentHit('PDF')]);
    expect(cards.map(card => [card.id, card.type])).toEqual([
      ['callout-1', 'post'],
      ['doc-EXCALIDRAW', 'whiteboard'],
      ['doc-RICHTEXT', 'memo'],
      ['doc-PDF', 'collaboraDocument'],
    ]);
    expect(cards[0]).toMatchObject({
      title: 'Quarterly plan',
      snippet: '',
      author: { name: 'Ann Lee', avatarUrl: '/api/files/ann-avatar' },
      spaceName: 'Engineering',
      href: '/eng/collaboration/plan',
    });
    expect(cards[0].date).not.toBe('');
  });

  test('a framing document without its own title or url takes its callout title and url; its author stays empty', () => {
    const [card] = mapPostHits([], [documentHit('OFFICE_TEXT')]);
    expect(card).toMatchObject({
      title: 'Roadmap',
      author: { name: '' },
      bannerUrl: '/api/files/preview',
      href: '/eng/doc-OFFICE_TEXT',
    });
    expect(mapPostHits([], [documentHit('EXCALIDRAW', {}, null)])[0].href).toBe('/eng/collaboration/roadmap');
  });

  test('a hit with no node, or no way to open it, is dropped', () => {
    expect(mapPostHits([hit(null)], [documentHit('EXCALIDRAW', { parentPost: null }, null)])).toEqual([]);
  });
});

describe('mapResponseHits', () => {
  test('a response names its parent post and keeps the description intact for the Markdown renderer', () => {
    const [card] = mapResponseHits([responsePostHit(roadmap)]);
    expect(card).toMatchObject({
      id: 'response-1',
      type: 'post',
      parentPostTitle: 'Roadmap',
      author: { name: '' },
      spaceName: 'Engineering',
      href: '/eng/collaboration/roadmap/response-1',
    });
    expect(card.snippet).toBe('x'.repeat(250));
    expect(card).not.toHaveProperty('bannerUrl');
  });

  test('a response hit without a node is dropped', () => {
    expect(mapResponseHits([hit(null, { parentPost: roadmap })])).toEqual([]);
  });

  test('names the API does not return stay empty', () => {
    const untitled = hit(
      {
        __typename: 'Post',
        id: 'untitled',
        entityType: 'post',
        url: '/eng/untitled',
        createdAt: '2026-11-04T10:00:00Z',
        about: { displayName: null, description: null },
        author: null,
      },
      { space: null, parentPost: { ...roadmap, about: { displayName: null } } }
    );
    expect(mapPostHits([untitled], [])[0]).toMatchObject({ title: '', spaceName: '', author: { name: '' } });
    expect(mapResponseHits([untitled])[0]).toMatchObject({ snippet: '', parentPostTitle: '' });
  });

  test('a response without a parent post has an empty parent title', () => {
    expect(mapResponseHits([responsePostHit(null)])[0].parentPostTitle).toBe('');
  });

  test('a response document is typed from its document type and has no snippet', () => {
    const [card] = mapResponseHits([documentHit('OFFICE_SHEET')]);
    expect(card).toMatchObject({ type: 'collaboraDocument', snippet: '', parentPostTitle: 'Roadmap' });
  });
});

describe('contributors', () => {
  test('users and organizations are split by the node entity type', () => {
    const hits = [userHit, orgHit, hit(null)];
    expect(mapUserHits(hits)).toEqual([
      { id: 'user-1', name: 'Ann Lee', avatarUrl: '/api/files/ann-avatar', href: '/user/ann' },
    ]);
    expect(mapOrgHits(hits, labels)).toEqual([
      {
        id: 'org-1',
        name: 'Acme',
        logoUrl: '/api/files/acme-logo',
        type: 'Organization',
        tagline: 'We build',
        href: '/organization/acme',
      },
    ]);
  });

  test('an actor without a url is dropped', () => {
    const hidden = hit({ ...userHit.node, url: null } as SearchOverlayHit['node']);
    expect(mapUserHits([hidden])).toEqual([]);
  });
});
