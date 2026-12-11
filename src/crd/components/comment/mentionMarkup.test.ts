import { describe, expect, it } from 'vitest';
import {
  countMentionsOf,
  draftMentionTarget,
  escapeMentionName,
  MENTION_REGEX,
  mapPlainIndexToMarkupIndex,
  mentionIds,
  mentionOf,
  mentionsAsPlainText,
  readDraftMentions,
  unescapeMentionName,
} from './mentionMarkup';

// Markup `[@John](abc-123) hello` renders as plain `@John hello`.
const VALUE = '[@John](abc-123) hello';

describe('mapPlainIndexToMarkupIndex', () => {
  it('is the identity when there is no mention', () => {
    expect(mapPlainIndexToMarkupIndex('hello', 3)).toEqual({ markupIndex: 3, plainIndex: 3 });
  });

  it('maps an index before the mention unchanged', () => {
    expect(mapPlainIndexToMarkupIndex(`hi ${VALUE}`, 2)).toEqual({ markupIndex: 2, plainIndex: 2 });
  });

  it('maps the caret straight after a just-added mention past the whole markup', () => {
    // Plain index 5 is the end of `@John` — the emoji must land after `)`, not
    // inside the display name.
    expect(mapPlainIndexToMarkupIndex(VALUE, 5)).toEqual({ markupIndex: 16, plainIndex: 5 });
  });

  it('maps an index in the text after a mention past the markup, not into the id', () => {
    // Plain index 11 is the end of `@John hello`.
    expect(mapPlainIndexToMarkupIndex(VALUE, 11)).toEqual({ markupIndex: 22, plainIndex: 11 });
  });

  it('snaps an index inside a mention to the start of its markup', () => {
    // Plain index 3 sits inside `@John`; splicing there would corrupt the name.
    expect(mapPlainIndexToMarkupIndex(VALUE, 3)).toEqual({ markupIndex: 0, plainIndex: 0 });
  });

  it('accounts for every preceding mention', () => {
    const value = '[@John](abc-123) [@Ann](def-456) hi';
    // Plain text is `@John @Ann hi`; index 13 is the end.
    expect(mapPlainIndexToMarkupIndex(value, 13)).toEqual({ markupIndex: 35, plainIndex: 13 });
  });

  it('clamps an out-of-range index to the end of the markup', () => {
    expect(mapPlainIndexToMarkupIndex(VALUE, 99).markupIndex).toBe(VALUE.length);
  });
});

// TEMP: VCs disabled (#10398)
describe('countMentionsOf', () => {
  it('counts mention tokens for the id and ignores plain Markdown links to the same url', () => {
    const value = '[@Bot](/vc/bot) and [@Bot](/vc/bot), see [profile](/vc/bot) or [@Ann](/user/ann)';
    expect(countMentionsOf(value, '/vc/bot')).toBe(2);
    expect(countMentionsOf('[profile](/vc/bot)', '/vc/bot')).toBe(0);
  });
});

describe('mentionIds', () => {
  it('returns the id of every mention token in order', () => {
    expect(mentionIds('[@Ann](https://x/user/ann) hi [@Bo](https://x/user/bo) [@Ann](https://x/user/ann)')).toEqual([
      'https://x/user/ann',
      'https://x/user/bo',
      'https://x/user/ann',
    ]);
    expect(mentionIds('no mentions, [link](https://x)')).toEqual([]);
  });
});

describe('mentionsAsPlainText', () => {
  it('shows each mention as the @name a reader sees and leaves other links alone', () => {
    expect(mentionsAsPlainText('hi [@Ann Lee](https://x/user/ann), see [docs](https://x/docs)')).toBe(
      'hi @Ann Lee, see [docs](https://x/docs)'
    );
  });

  it('preserves malformed tokens and recognizes the next valid mention', () => {
    expect(mentionsAsPlainText('[@]() [@Bo]() [@unfinished] then [@Ann](id)')).toBe(
      '[@]() [@Bo]() [@unfinished] then @Ann'
    );
  });

  it('preserves a long tail of unclosed openers', () => {
    const tail = '[@'.repeat(16_384);
    expect(mentionsAsPlainText(`[@Ann](id) ${tail}`)).toBe(`@Ann ${tail}`);
  });
});

describe('a display name with Markdown characters', () => {
  const NAMES = [
    'Ann [NL]',
    'Od]d [N](a)*me_x\\y',
    'a]b',
    '[',
    ')(',
    '\\',
    'trailing\\',
    '*bold* _it_ `c` ~s~',
    '<b>&amp;',
  ];

  it.each(NAMES)('%s survives the trip through the markup', name => {
    const value = `hi ${mentionOf(name, '/user/x')} and ${mentionOf('Bo', '/user/bo')}!`;
    expect(mentionIds(value)).toEqual(['/user/x', '/user/bo']);
    expect(mentionsAsPlainText(value)).toBe(`hi @${name} and @Bo!`);
    expect(unescapeMentionName(escapeMentionName(name))).toBe(name);
  });

  it.each(NAMES)('%s is read by the composer as the same single token', name => {
    const value = mentionOf(name, '/user/x');
    const match = MENTION_REGEX.exec(`${value} tail](y)`);
    expect(match?.[0]).toBe(value);
    expect(unescapeMentionName(match?.[1] ?? '')).toBe(name);
    expect(match?.[2]).toBe('/user/x');
  });

  it('maps the caret by the name the textarea shows, not by its escaped form', () => {
    const value = `${mentionOf('a]b', '/user/x')} hi`;
    // Plain text is `@a]b hi`; index 4 is the end of the mention.
    expect(mapPlainIndexToMarkupIndex(value, 4)).toEqual({ markupIndex: value.length - 3, plainIndex: 4 });
    expect(mapPlainIndexToMarkupIndex(value, 2)).toEqual({ markupIndex: 0, plainIndex: 0 });
  });

  it('keeps the name escaped when a draft becomes the message', () => {
    const actor = '11111111-1111-4111-8111-111111111111';
    const draft = `yo ${mentionOf('a]b [c]', draftMentionTarget('/user/x', actor))}`;
    expect(readDraftMentions(draft)).toEqual({ body: 'yo [@a\\]b \\[c\\]](/user/x)', actors: [actor] });
  });

  it('reads a name written before names were escaped as it was', () => {
    expect(mentionsAsPlainText('[@C:\\dir](/user/c) [@Ann](/user/ann)')).toBe('@C:\\dir @Ann');
  });
});
