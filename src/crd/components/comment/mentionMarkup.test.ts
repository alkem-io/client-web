import { describe, expect, it } from 'vitest';
import {
  countMentionsOf,
  draftOfMessage,
  escapeMentionName,
  MENTION_REGEX,
  mapPlainIndexToMarkupIndex,
  mentionIds,
  mentionsAsPlainText,
  serializeMentions,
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

const ANN = '0b6f2c1e-5d0e-4c58-9d55-0d5f6f1f6a11';
const BO = '1c7a6b2f-3d4e-4f60-9bac-1d2e3f4a5b6c';
const toMatrixId = (actorId: string) => `@${actorId}:alkem.io`;
const draftMention = (name: string, actorId: string) => `[@${escapeMentionName(name)}](${actorId})`;

describe('draft token with markup characters in the name', () => {
  const NAME = 'A*b_c [d] (e) \\f';
  const draft = `hi ${draftMention(NAME, ANN)}!`;

  it('reads the actor and shows the name as it is', () => {
    expect(mentionIds(draft)).toEqual([ANN]);
    expect(countMentionsOf(draft, ANN)).toBe(1);
    expect(mentionsAsPlainText(draft)).toBe(`hi @${NAME}!`);
  });

  it('maps the caret after the mention past the whole markup', () => {
    // Plain text is `hi @<name>!`; the index after the name is the end of the markup token.
    expect(mapPlainIndexToMarkupIndex(draft, 3 + 1 + NAME.length)).toEqual({
      markupIndex: draft.length - 1,
      plainIndex: 3 + 1 + NAME.length,
    });
  });

  it('is the token the composer reads back', () => {
    const match = draft.match(MENTION_REGEX);
    expect(match?.[1]).toBe(escapeMentionName(NAME));
    expect(match?.[2]).toBe(ANN);
  });
});

describe('serializeMentions', () => {
  it('writes the name in the body and a pill in the rich form', () => {
    expect(serializeMentions(`${draftMention('Anton Starikov', ANN)}, there is **nothing** here`, toMatrixId)).toEqual({
      body: '@Anton Starikov, there is **nothing** here',
      formattedBody: `<a href="https://matrix.to/#/@${ANN}:alkem.io">Anton Starikov</a>, there is <strong>nothing</strong> here`,
      userIds: [`@${ANN}:alkem.io`],
    });
  });

  it('declares an actor once however often the message mentions it', () => {
    const result = serializeMentions(
      `${draftMention('Ann', ANN)} and ${draftMention('Bo', BO)} and ${draftMention('Ann', ANN)}`,
      toMatrixId
    );
    expect(result?.userIds).toEqual([`@${ANN}:alkem.io`, `@${BO}:alkem.io`]);
    expect(result?.formattedBody?.match(/<a href="https:\/\/matrix\.to\/#\/@/g)).toHaveLength(3);
    expect(result?.body).toBe('@Ann and @Bo and @Ann');
  });

  it('keeps a name with markup characters literal, escaped for HTML', () => {
    const result = serializeMentions(`${draftMention('<b>*A*</b> [x] & _y_', ANN)} hi`, toMatrixId);
    expect(result?.body).toBe('@<b>*A*</b> [x] & _y_ hi');
    expect(result?.body).not.toContain('](');
    expect(result?.formattedBody).toBe(
      `<a href="https://matrix.to/#/@${ANN}:alkem.io">&#x3C;b>*A*&#x3C;/b> [x] &#x26; _y_</a> hi`
    );
  });

  it('keeps typed line breaks and shows a typed tag as text', () => {
    expect(serializeMentions(`${draftMention('Ann', ANN)} one\ntwo <i>x</i>`, toMatrixId)?.formattedBody).toBe(
      `<a href="https://matrix.to/#/@${ANN}:alkem.io">Ann</a> one<br>\ntwo &#x3C;i>x&#x3C;/i>`
    );
  });

  it('keeps digits in code and in text as they are written', () => {
    expect(
      serializeMentions(`Ask ${draftMention('Ann', ANN)} about \`v2\` and 0\n\n\`\`\`\nx = 10\n\`\`\``, toMatrixId)
        ?.formattedBody
    ).toBe(
      `<p>Ask <a href="https://matrix.to/#/@${ANN}:alkem.io">Ann</a> about <code>v2</code> and 0</p>\n<pre><code>x = 10\n</code></pre>`
    );
  });

  it('returns nothing when a mention is not an actor that has a Matrix id', () => {
    expect(serializeMentions('hi [@Ann](/user/ann)', toMatrixId)).toBeUndefined();
    expect(serializeMentions(`hi [@Ann](/user/ann#alkemio-mention=${ANN})`, toMatrixId)).toBeUndefined();
    expect(serializeMentions(`hi ${draftMention('Ann', ANN)}`, () => undefined)).toBeUndefined();
    expect(serializeMentions(`${draftMention('Ann', ANN)} [@Bo](https://x/user/bo)`, toMatrixId)).toBeUndefined();
  });

  it('leaves a message with no mention as it is', () => {
    expect(serializeMentions('plain **text**, [docs](https://x/docs)', toMatrixId)).toEqual({
      body: 'plain **text**, [docs](https://x/docs)',
    });
  });
});

describe('draftOfMessage', () => {
  const toActorId = (userId: string) =>
    userId.endsWith(':alkem.io') ? userId.slice(1, userId.indexOf(':')) : undefined;
  const sent = (draft: string) => {
    const message = serializeMentions(draft, toMatrixId);
    return draftOfMessage(message?.body ?? '', message?.formattedBody, toActorId);
  };

  it('gives back the draft of a name typed as text that overlaps itself, or inside a link address', () => {
    for (const draft of [
      `JoJoJo and ${draftMention('JoJo', ANN)}`,
      `[site][ref] and ${draftMention('Ann', ANN)}\n\n[ref]: https://example.org/@Ann`,
    ]) {
      const message = serializeMentions(draft, toMatrixId);
      expect(draftOfMessage(message?.body ?? '', message?.formattedBody, toActorId)).toContain(
        draft.includes('JoJo') ? `JoJoJo and ${draftMention('JoJo', ANN)}` : `and ${draftMention('Ann', ANN)}`
      );
    }
  });

  it('writes body text that reads as a mention token so that it is sent as the link it is', () => {
    const draft = draftOfMessage('hi [@Ann](https://alkem.io/user/ann)', undefined, toActorId);
    expect(draft).toBe('hi [\\@Ann](https://alkem.io/user/ann)');
    expect(serializeMentions(`${draft}!`, toMatrixId)).toEqual({ body: `${draft}!` });
    const mixed = serializeMentions(`[\\@Old](https://x/y) ${draftMention('Ann', ANN)}`, toMatrixId);
    expect(draftOfMessage(mixed?.body ?? '', mixed?.formattedBody, toActorId)).toBe(
      `[\\@Old](https://x/y) ${draftMention('Ann', ANN)}`
    );
  });

  it.each([
    ['one mention', `hi ${draftMention('Ann', ANN)}`],
    ['the same person twice, among markdown', `**${draftMention('Ann', ANN)}** and ${draftMention('Ann', ANN)}\n- x`],
    ['a name with markup characters', `${draftMention('A & <b> [x]', ANN)} hi`],
    ['no mention', 'plain **text**'],
    ['the name typed as text before its mention', `@Ann and ${draftMention('Ann', ANN)}`],
    ['a longer name typed as text before the mention', `@Anna and ${draftMention('Ann', ANN)}, @Ann`],
  ])('gives back the draft a message was sent from: %s', (_name, draft) => {
    expect(sent(draft)).toBe(draft);
  });

  it('leaves as text a mention of someone it is not told of, and one the body does not show at all', () => {
    const html = `<a href="https://matrix.to/#/@x:other.org">Xi</a> <a href="https://matrix.to/#/@${ANN}:alkem.io">Ann</a>`;
    expect(draftOfMessage('@Xi @Ann', html, toActorId)).toBe(`@Xi ${draftMention('Ann', ANN)}`);
    expect(draftOfMessage('hello both', html, toActorId)).toBe('hello both');
  });

  it('puts back a mention another Matrix client wrote without an @, or with the @ inside the link', () => {
    const html = `<a href="https://matrix.to/#/@x:other.org">Xi</a>, <a href="https://matrix.to/#/@${ANN}:alkem.io">Ann</a>: hi Ann`;
    expect(draftOfMessage('Xi, Ann: hi Ann', html, toActorId)).toBe(`Xi, ${draftMention('Ann', ANN)}: hi Ann`);
    const at = `hi <a href="https://matrix.to/#/@${ANN}:alkem.io">@Ann</a>`;
    expect(draftOfMessage('hi @Ann', at, toActorId)).toBe(`hi ${draftMention('Ann', ANN)}`);
  });

  it('puts a mention after one of the same name that it is not told of', () => {
    const html = `<a href="https://matrix.to/#/@x:other.org">Ann</a> <a href="https://matrix.to/#/@${ANN}:alkem.io">Ann</a>`;
    expect(draftOfMessage('@Ann @Ann', html, toActorId)).toBe(`@Ann ${draftMention('Ann', ANN)}`);
  });

  it('leaves as text a mention whose name is not readable HTML', () => {
    const html = `<a href="https://matrix.to/#/@${ANN}:alkem.io">&#1114112;</a> <a href="https://matrix.to/#/@${ANN}:alkem.io">&#x110000;</a> <a href="https://matrix.to/#/@${ANN}:alkem.io">Ann</a>`;
    expect(draftOfMessage('@x @y @Ann', html, toActorId)).toBe(`@x @y ${draftMention('Ann', ANN)}`);
  });
});
