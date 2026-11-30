import type { TFunction } from 'i18next';
import { describe, expect, it } from 'vitest';
import { ForumDiscussionCategory } from '@/core/apollo/generated/graphql-schema';
import { availableCategoriesFor, buildCategoryEntries, discussionCreationCategoriesFor } from './forumDataMapper';
import { categoryOfHandle, type NativeForumCategory } from './useNativeForum';

const ALL_EIGHT: ForumDiscussionCategory[] = Object.values(ForumDiscussionCategory);

const t = ((key: string) => key) as TFunction<'crd-forum'>;
const tDefault = ((key: string) => key) as TFunction;

const HANDLES = [
  'releases',
  'newsletter',
  'tips-and-tricks',
  'help',
  'platform-functionalities',
  'community-building',
  'challenge-centric',
  'other',
];

// The forum read as an ordinary user gets it: the editorial categories without CREATE.
const served = (overrides: Partial<Record<string, Partial<NativeForumCategory>>> = {}): NativeForumCategory[] =>
  HANDLES.map((handle, index) => ({
    id: `category-${index}`,
    category: categoryOfHandle(handle),
    archived: false,
    canCreate: handle !== 'releases' && handle !== 'newsletter',
    ...overrides[handle],
  }));

describe('categoryOfHandle', () => {
  it('maps each served handle to its legacy category', () => {
    expect(HANDLES.map(categoryOfHandle).sort()).toEqual([...ALL_EIGHT].sort());
  });
});

describe('discussionCreationCategoriesFor', () => {
  it('offers exactly the active categories whose verdict grants CREATE', () => {
    expect(discussionCreationCategoriesFor(served())).toEqual(HANDLES.slice(2).map(categoryOfHandle));
  });

  it('offers the editorial categories when their verdict grants CREATE', () => {
    const editor = served({ releases: { canCreate: true }, newsletter: { canCreate: true } });
    expect(discussionCreationCategoriesFor(editor)).toEqual(HANDLES.map(categoryOfHandle));
  });

  it('never offers an archived category', () => {
    expect(discussionCreationCategoriesFor(served({ help: { archived: true } }))).not.toContain(
      ForumDiscussionCategory.Help
    );
  });
});

describe('availableCategoriesFor', () => {
  it('keeps the current category when the viewer cannot create there', () => {
    const result = availableCategoriesFor(served(), ForumDiscussionCategory.Newsletter);
    expect(result.filter(c => c === ForumDiscussionCategory.Newsletter)).toHaveLength(1);
    expect(result).not.toContain(ForumDiscussionCategory.Releases);
  });

  it('never duplicates the current category when it is already creatable', () => {
    const result = availableCategoriesFor(served(), ForumDiscussionCategory.Help);
    expect(result.filter(c => c === ForumDiscussionCategory.Help)).toHaveLength(1);
  });

  it('keeps a current archived category alongside the creatable ones', () => {
    const result = availableCategoriesFor(served({ other: { archived: true } }), ForumDiscussionCategory.Other);
    expect(result.at(-1)).toBe(ForumDiscussionCategory.Other);
  });
});

describe('buildCategoryEntries icons', () => {
  it('maps every enum member to a distinct icon component', () => {
    const entries = buildCategoryEntries(ALL_EIGHT, t, tDefault);
    // First entry is the synthetic "all" tab; the rest mirror ALL_EIGHT 1:1.
    const categoryIconTypes = entries.slice(1).map(entry => (entry.iconNode as { type: unknown }).type);
    expect(new Set(categoryIconTypes).size).toBe(categoryIconTypes.length);
  });

  it('falls back to the default icon for an unrecognized category value', () => {
    const unknown = 'SOME_FUTURE_CATEGORY' as ForumDiscussionCategory;
    const entries = buildCategoryEntries([unknown], t, tDefault);
    const knownIconTypes = buildCategoryEntries(ALL_EIGHT, t, tDefault)
      .slice(1)
      .map(entry => (entry.iconNode as { type: unknown }).type);
    const fallbackType = (entries[1].iconNode as { type: unknown }).type;
    expect(knownIconTypes).not.toContain(fallbackType);
  });
});
