import { describe, expect, it } from 'vitest';
import { TemplateType as GqlTemplateType } from '@/core/apollo/generated/graphql-schema';
import { mapClassificationFacets } from '@/domain/space/about/aboutFacets';
import {
  type GqlTemplateLike,
  mapGqlTemplateType,
  mapTemplateToCardData,
  toGqlTemplateType,
} from '../templateCardMapper';
import { templateContentToFormValues } from '../templateContentMapper';
import { mapTemplatesSetToCategories, mapTemplatesToCards } from '../templatesManagerMapper';

const tpl = (over: Partial<GqlTemplateLike> & { id: string }): GqlTemplateLike => ({
  type: GqlTemplateType.Post,
  profile: { displayName: `Template ${over.id}` },
  ...over,
});

// ---------------------------------------------------------------------------
// templateCardMapper
// ---------------------------------------------------------------------------

describe('templateCardMapper', () => {
  it('round-trips the type enum ⇄ string union', () => {
    const types = ['space', 'callout', 'whiteboard', 'post', 'communityGuidelines', 'classification'] as const;
    for (const t of types) expect(mapGqlTemplateType(toGqlTemplateType(t))).toBe(t);
  });

  it('maps a Template to card data, dropping the banner when there is no real visual', () => {
    const card = mapTemplateToCardData(
      tpl({ id: 't1', type: GqlTemplateType.Whiteboard, profile: { displayName: 'WB', description: 'd', url: '/t1' } })
    );
    expect(card).toMatchObject({ id: 't1', type: 'whiteboard', name: 'WB', description: 'd', url: '/t1', tags: [] });
    expect(card.bannerUrl).toBeUndefined();
    expect(typeof card.color).toBe('string');
    expect(card.ownerLabel).toBeUndefined();
  });

  it('prefers visual over cardBanner, falls back to cardBanner', () => {
    expect(
      mapTemplateToCardData(
        tpl({ id: 'a', profile: { displayName: 'A', visual: { uri: 'v' }, cardBanner: { uri: 'c' } } })
      ).bannerUrl
    ).toBe('v');
    expect(
      mapTemplateToCardData(tpl({ id: 'b', profile: { displayName: 'B', cardBanner: { uri: 'c' } } })).bannerUrl
    ).toBe('c');
  });

  it('uses the canonical Whiteboard card visual before the legacy template visual', () => {
    const card = mapTemplateToCardData(
      tpl({
        id: 'wb',
        type: GqlTemplateType.Whiteboard,
        profile: { displayName: 'WB', visual: { uri: 'legacy-parent' } },
        whiteboard: { profile: { cardBanner: { uri: 'canonical-child' } } },
      })
    );

    expect(card.bannerUrl).toBe('canonical-child');
  });

  it('uses the captured Space card banner before the legacy template visual', () => {
    const card = mapTemplateToCardData(
      tpl({
        id: 'space',
        type: GqlTemplateType.Space,
        profile: { displayName: 'Space', visual: { uri: 'legacy-parent' } },
        contentSpace: { about: { profile: { cardBanner: { uri: 'captured-space' } } } },
      })
    );

    expect(card.bannerUrl).toBe('captured-space');
  });

  it('reads tags from defaultTagset, then tagset, filtering non-strings', () => {
    expect(
      mapTemplateToCardData(tpl({ id: 'a', profile: { displayName: 'A', defaultTagset: { tags: ['x', 'y'] } } })).tags
    ).toEqual(['x', 'y']);
    expect(
      mapTemplateToCardData(tpl({ id: 'b', profile: { displayName: 'B', tagset: { tags: ['z'] } } })).tags
    ).toEqual(['z']);
  });

  it('passes the owner label through', () => {
    expect(mapTemplateToCardData(tpl({ id: 'a' }), 'Pack One').ownerLabel).toBe('Pack One');
  });

  it('is deterministic in the accent colour for a given id', () => {
    expect(mapTemplateToCardData(tpl({ id: 'fixed' })).color).toBe(mapTemplateToCardData(tpl({ id: 'fixed' })).color);
  });
});

// ---------------------------------------------------------------------------
// templatesManagerMapper
// ---------------------------------------------------------------------------

describe('templatesManagerMapper', () => {
  it('returns one section per type in TEMPLATE_TYPE_ORDER even when the set is empty/undefined', () => {
    const sections = mapTemplatesSetToCategories(undefined);
    expect(sections.map(s => s.type)).toEqual([
      'space',
      'callout',
      'whiteboard',
      'post',
      'classification',
      'communityGuidelines',
    ]);
    expect(sections.every(s => s.templates.length === 0)).toBe(true);
  });

  it('buckets templates into the right sections', () => {
    const sections = mapTemplatesSetToCategories({
      postTemplates: [tpl({ id: 'p1', type: GqlTemplateType.Post })],
      calloutTemplates: [
        tpl({ id: 'c1', type: GqlTemplateType.Callout }),
        tpl({ id: 'c2', type: GqlTemplateType.Callout }),
      ],
    });
    const byType = Object.fromEntries(sections.map(s => [s.type, s.templates]));
    expect(byType.post.map(c => c.id)).toEqual(['p1']);
    expect(byType.callout.map(c => c.id)).toEqual(['c1', 'c2']);
    expect(byType.whiteboard).toEqual([]);
  });

  it('flattens a single source to cards with an owner label', () => {
    expect(mapTemplatesToCards([tpl({ id: 'a' }), tpl({ id: 'b' })], 'Lib').map(c => [c.id, c.ownerLabel])).toEqual([
      ['a', 'Lib'],
      ['b', 'Lib'],
    ]);
  });
});

// ---------------------------------------------------------------------------
// templateContentMapper
// ---------------------------------------------------------------------------

describe('templateContentMapper', () => {
  it('templateContentToFormValues round-trips post / whiteboard / community-guidelines, returns null for space + callout', () => {
    expect(templateContentToFormValues({ type: 'post', defaultDescription: 'pd' }, 'N', 'D', ['t'])).toEqual({
      type: 'post',
      name: 'N',
      description: 'D',
      tags: ['t'],
      defaultDescription: 'pd',
    });
    expect(templateContentToFormValues({ type: 'whiteboard', sourceWhiteboardId: 'wb-1' }, 'W')).toEqual({
      type: 'whiteboard',
      name: 'W',
      description: '',
      tags: [],
      sourceWhiteboardId: 'wb-1',
    });
    expect(
      templateContentToFormValues(
        { type: 'communityGuidelines', title: 'CG', guidelinesMarkdown: 'body', references: [{ name: 'r', uri: 'u' }] },
        'Name'
      )
    ).toEqual({
      type: 'communityGuidelines',
      name: 'Name',
      description: '',
      tags: [],
      title: 'CG',
      guidelinesMarkdown: 'body',
      references: [{ name: 'r', uri: 'u' }],
    });
    expect(
      templateContentToFormValues({ type: 'space', phases: [], starterCallouts: [], subspaceTemplates: [] }, 'S')
    ).toBeNull();
    expect(
      templateContentToFormValues(
        {
          type: 'callout',
          framingKind: 'none',
          framingTitle: '',
          framingDescription: '',
          allowedContributionTypes: [],
          commentsEnabled: false,
        },
        'C'
      )
    ).toBeNull();
  });

  it('opens a classification template for editing with each value under its author key, not its storage id', () => {
    const choice = (id: string, value: string, sortOrder: number, settings?: unknown) => ({
      id,
      value,
      sortOrder,
      settings,
    });
    const [served] = mapClassificationFacets([
      {
        namespace: 'core',
        name: 'classification',
        value: [
          {
            choiceSet: {
              id: 'set-1',
              settings: { selection: 'many' },
              values: [
                choice('uuid-alpha', 'Alpha', 0, { key: 'alpha-id' }),
                choice('uuid-beta', 'Beta', 1, { key: 'beta-id' }),
                choice('uuid-imported', 'Imported', 2, {}),
              ],
            },
          },
        ],
      },
    ]);
    expect(templateContentToFormValues({ type: 'classification', ...served }, 'N')).toMatchObject({
      type: 'classification',
      cardinality: 'MULTI_SELECT',
      values: [
        { id: 'alpha-id', label: 'Alpha' },
        { id: 'beta-id', label: 'Beta' },
        // No stored key: the server matches such a value on its own id.
        { id: 'uuid-imported', label: 'Imported' },
      ],
    });
  });
});
