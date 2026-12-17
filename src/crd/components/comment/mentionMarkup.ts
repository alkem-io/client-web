import type { Link, PhrasingContent, Root } from 'mdast';
import rehypeStringify from 'rehype-stringify';
import remarkGfm from 'remark-gfm';
import remarkParse from 'remark-parse';
import remarkRehype from 'remark-rehype';
import { unified } from 'unified';
import { SKIP, visit } from 'unist-util-visit';
import { remarkHtmlAsText } from '@/crd/lib/remarkHtmlAsText';

/**
 * `react-mentions` keeps two parallel representations of the same text: the
 * markup value we own (`[@John Doe](abc-123)`) and the plain text the textarea
 * actually renders (`@John Doe`). A textarea selection index always refers to
 * the plain text, so it cannot be used to splice the markup — once a mention is
 * present the two drift apart by the length of the markup scaffolding.
 *
 * The library maps between the two internally but does not export the helper,
 * hence this local implementation. The display name is written with `\` and `]`
 * escaped by a backslash, so a name may hold either; the id runs up to the `)`.
 * In a draft the id is the actor's UUID.
 */
export const MENTION_MARKUP = '[@__display__](__id__)';

/** How `react-mentions` reads a `MENTION_MARKUP` token back: the escaped display name, then the id. */
export const MENTION_REGEX = /\[@((?:\\.|[^\]\\])+)\]\(([^)]+)\)/;

/** The display name as it is written inside a mention token. */
export const escapeMentionName = (name: string): string => name.replace(/[\\\]]/g, '\\$&');

/** The display name a reader sees, from the form written inside a mention token. */
export const unescapeMentionName = (name: string): string => name.replace(/\\([\\\]])/g, '$1');

type MentionToken = { start: number; end: number; name: string; target: string };

/** The first `]` at or after `from` that is not escaped. */
const labelEndOf = (value: string, from: number): number => {
  for (let index = from; index < value.length; index++) {
    if (value[index] === '\\') index++;
    else if (value[index] === ']') return index;
  }
  return -1;
};

function* mentionTokens(value: string): Generator<MentionToken> {
  let cursor = 0;
  while (cursor < value.length) {
    const start = value.indexOf('[@', cursor);
    if (start < 0) return;
    const labelEnd = labelEndOf(value, start + 2);
    if (labelEnd < 0) return;

    // Every opener before this bracket shares the same closing delimiter.
    cursor = labelEnd + 1;
    if (labelEnd === start + 2 || value[cursor] !== '(') continue;
    const targetEnd = value.indexOf(')', cursor + 1);
    if (targetEnd < 0) return;
    if (targetEnd === cursor + 1) continue;

    yield {
      start,
      end: targetEnd + 1,
      name: unescapeMentionName(value.slice(start + 2, labelEnd)),
      target: value.slice(cursor + 1, targetEnd),
    };
    cursor = targetEnd + 1;
  }
}

function replaceMentions(value: string, render: (token: MentionToken, index: number) => string): string {
  const parts: string[] = [];
  let cursor = 0;
  let index = 0;
  for (const token of mentionTokens(value)) {
    parts.push(value.slice(cursor, token.start), render(token, index++));
    cursor = token.end;
  }
  if (cursor === 0) return value;
  parts.push(value.slice(cursor));
  return parts.join('');
}

/** The id of every `[@name](id)` mention token in `value`, in order. */
export const mentionIds = (value: string): string[] => Array.from(mentionTokens(value), token => token.target);

/** `value` with every `[@name](id)` mention token reduced to the `@name` a reader sees, for plain-text previews. */
export const mentionsAsPlainText = (value: string): string => replaceMentions(value, ({ name }) => `@${name}`);

/** TEMP: VCs disabled (#10398) — number of `[@name](id)` mention tokens in `value` that point at `id`. */
export const countMentionsOf = (value: string, id: string): number =>
  mentionIds(value).filter(mentionId => mentionId === id).length;

export type MappedIndex = {
  /** Index into the markup value — safe to splice at. */
  markupIndex: number;
  /**
   * Plain-text index the mapping resolved to. Equals the requested index unless
   * it pointed inside a mention, in which case it is snapped to the mention's
   * first character.
   */
  plainIndex: number;
};

/**
 * Translate a plain-text index (e.g. `textarea.selectionStart`) into an index
 * into the mention markup `value`.
 *
 * An index that falls inside a mention snaps to the start of that mention's
 * markup: inserting there would otherwise corrupt the display name or the id.
 */
export const mapPlainIndexToMarkupIndex = (value: string, indexInPlainText: number): MappedIndex => {
  let markupCursor = 0;
  let plainCursor = 0;

  for (const { start, end, name } of mentionTokens(value)) {
    const textBefore = start - markupCursor;

    if (plainCursor + textBefore >= indexInPlainText) {
      return { markupIndex: markupCursor + (indexInPlainText - plainCursor), plainIndex: indexInPlainText };
    }

    plainCursor += textBefore;

    // `displayTransform` shows the unescaped display name, prefixed with '@'.
    const displayLength = name.length + 1;

    if (plainCursor + displayLength > indexInPlainText) {
      return { markupIndex: start, plainIndex: plainCursor };
    }

    plainCursor += displayLength;
    markupCursor = end;
  }

  const markupIndex = Math.min(markupCursor + (indexInPlainText - plainCursor), value.length);
  return { markupIndex, plainIndex: indexInPlainText };
};

const ACTOR_ID = /^[0-9a-f]{8}(?:-[0-9a-f]{4}){3}-[0-9a-f]{12}$/i;

// A mention is held out of the markdown parse as private-use characters around its number, so no
// character of a display name is read as markdown.
const HELD_MENTION = /(\d+)/g;
const HELD_MENTION_OR_BREAK = /(\d+|\n)/;

const markdownToHtml = unified()
  .use(remarkParse)
  .use(remarkGfm)
  .use(remarkHtmlAsText)
  .use(remarkRehype)
  .use(rehypeStringify);

export type SerializedMessage = {
  /** Plain text: each mention reads `@Name`. */
  body: string;
  /** The message as HTML, each mention an anchor to the actor's `matrix.to` address. Absent without a mention. */
  formattedBody?: string;
  /** The Matrix id of every mentioned actor, once each. Absent without a mention. */
  userIds?: string[];
};

/**
 * A draft as the Matrix message it is sent as. Nothing when a mention's target is not an actor id
 * that `toMatrixId` turns into a Matrix user id: such a draft must not be sent.
 */
export const serializeMentions = (
  draft: string,
  toMatrixId: (actorId: string) => string | undefined
): SerializedMessage | undefined => {
  const mentions: { name: string; userId: string }[] = [];
  let resolved = true;
  const held = replaceMentions(draft, ({ name, target }, index) => {
    const userId = ACTOR_ID.test(target) ? toMatrixId(target) : undefined;
    if (!userId) resolved = false;
    mentions.push({ name, userId: userId ?? '' });
    return `${index}`;
  });
  if (!resolved) return undefined;
  if (mentions.length === 0) return { body: draft };

  const tree = markdownToHtml.parse(held) as Root;
  const userIds = new Set<string>();
  visit(tree, node => {
    if (node.type === 'inlineCode' || node.type === 'code') {
      node.value = node.value.replace(HELD_MENTION, (_held, index) => `@${mentions[Number(index)].name}`);
    }
  });
  visit(tree, 'text', (node, index, parent) => {
    if (!parent || index === undefined || !HELD_MENTION_OR_BREAK.test(node.value)) return;
    const parts = node.value.split(HELD_MENTION_OR_BREAK).flatMap((part): PhrasingContent[] => {
      if (part === '') return [];
      // A line break the writer typed stays one, as other Matrix clients send it.
      if (part === '\n') return [{ type: 'break' }];
      const mention = mentions[Number(part.slice(1, -1))];
      if (part[0] !== '' || !mention) return [{ type: 'text', value: part }];
      userIds.add(mention.userId);
      const pill: Link = {
        type: 'link',
        url: `https://matrix.to/#/${mention.userId}`,
        children: [{ type: 'text', value: mention.name }],
      };
      return [pill];
    });
    parent.children.splice(index, 1, ...parts);
    return [SKIP, index + parts.length];
  });

  const html = markdownToHtml.runSync(tree);
  // A one-paragraph message is sent without the paragraph around it, as other Matrix clients send it.
  const [only] = html.children;
  if (html.children.length === 1 && only.type === 'element' && only.tagName === 'p') html.children = only.children;
  return { body: mentionsAsPlainText(draft), formattedBody: markdownToHtml.stringify(html), userIds: [...userIds] };
};

const MENTION_ANCHOR = /<a href="https:\/\/matrix\.to\/#\/([^"/?]+)"[^>]*>([^<]*)<\/a>/g;
const ENTITIES: Record<string, string> = { amp: '&', lt: '<', gt: '>', quot: '"', apos: "'" };
const unescapeHtml = (text: string): string =>
  text.replace(/&(?:#(\d+)|#x([0-9a-f]+)|(\w+));/gi, (entity, decimal, hex, name) =>
    decimal
      ? String.fromCodePoint(Number(decimal))
      : hex
        ? String.fromCodePoint(parseInt(hex, 16))
        : (ENTITIES[name] ?? entity)
  );

type OldMention = (name: string, target: string) => string | undefined;

/**
 * `text` with each part that reads as a mention token made a mention of the actor `oldMention` names for it,
 * or else written so the composer keeps it as the link it is.
 */
const tokensAsText = (text: string, oldMention: OldMention): string =>
  replaceMentions(text, ({ name, target }) => {
    const actorId = oldMention(name, target);
    return actorId ? `[@${escapeMentionName(name)}](${actorId})` : `[\\@${escapeMentionName(name)}](${target})`;
  });

/**
 * A sent message as the draft it is edited from: the opposite of `serializeMentions`. Each `matrix.to`
 * anchor of `formattedBody` whose user `toActorId` knows is put back as a mention token, at the name it
 * reads as in `body`, after as many of the same name as were typed as text before it. The name is
 * found with or without an `@` before it, as other Matrix clients write a mention without one. A
 * mention not found in `body`, or one that cannot be read, stays the text it is. Text of `body` that reads as a
 * mention token, as a mention sent before mentions were HTML does, is a mention of the actor `oldMention`
 * names for its name and link, and otherwise written so the composer keeps it as the link it is.
 */
export const draftOfMessage = (
  body: string,
  formattedBody: string | undefined,
  toActorId: (matrixUserId: string) => string | undefined,
  oldMention: OldMention = () => undefined
): string => {
  if (!formattedBody) return tokensAsText(body, oldMention);
  const parts: string[] = [];
  // `cursor` is how far `body` is written into the draft; `from` and `seen` are how far `body` and
  // `formattedBody` are matched, which a mention left as text moves too.
  let cursor = 0;
  let from = 0;
  let seen = 0;
  for (const match of formattedBody.matchAll(MENTION_ANCHOR)) {
    const [anchor, encodedId, encodedName] = match;
    let actorId: string | undefined;
    let name: string;
    try {
      actorId = toActorId(decodeURIComponent(encodedId));
      name = unescapeHtml(encodedName);
    } catch {
      continue;
    }
    // The anchor reads `Name` or `@Name`; the token always shows `@Name`.
    const bare = name.replace(/^@/, '');
    if (!bare) continue;
    let nameAt = body.indexOf(bare, from);
    // Only text a reader sees counts, never a tag's attributes such as a link's address.
    const typedBefore =
      formattedBody
        .slice(seen, match.index)
        .replace(/<[^>]*>/g, '')
        .split(encodedName.replace(/^@/, '')).length - 1;
    for (let skip = typedBefore; skip > 0 && nameAt >= 0; skip--) nameAt = body.indexOf(bare, nameAt + bare.length);
    if (nameAt < 0) continue;
    const at = nameAt > cursor && body[nameAt - 1] === '@' ? nameAt - 1 : nameAt;
    from = nameAt + bare.length;
    seen = match.index + anchor.length;
    if (!actorId) continue;
    parts.push(tokensAsText(body.slice(cursor, at), oldMention), `[@${escapeMentionName(bare)}](${actorId})`);
    cursor = from;
  }
  return parts.join('') + tokensAsText(body.slice(cursor), oldMention);
};
