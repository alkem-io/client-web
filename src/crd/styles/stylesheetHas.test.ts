import { readdirSync, readFileSync } from 'node:fs';
import { resolve } from 'node:path';
import { describe, expect, test } from 'vitest';

// A `:has()` whose argument reaches any descendant (`:has(.x)`, `:has([class^="text-"])`) makes the browser
// check the rule again on every DOM change inside the element it is anchored to, and restyle what the rule
// selects below it. Anchored to an ancestor of the chat thread, that restyled every message on each keystroke
// (client-web#10861). A `:has()` limited to direct children (`:has(> input)`) is checked only when those
// children change, so it is the only form allowed in the shared CRD stylesheets.

const STYLES_DIR = resolve(process.cwd(), 'src/crd/styles');

// Walks `text` from `from`, skipping quoted strings and escaped characters, and calls `visit` with each
// character and the bracket depth around it. Stops when `visit` returns true; returns that index.
const walk = (text: string, from: number, visit: (char: string, depth: number, index: number) => boolean) => {
  let depth = 0;
  let quote = '';
  for (let index = from; index < text.length; index++) {
    const char = text[index];
    if (char === '\\') {
      index++;
    } else if (quote) {
      if (char === quote) quote = '';
    } else if (char === '"' || char === "'") {
      quote = char;
    } else {
      if (char === ')' || char === ']') depth--;
      if (visit(char, depth, index)) return index;
      if (char === '(' || char === '[') depth++;
    }
  }
  return text.length;
};

const hasArguments = (css: string) => {
  const found: string[] = [];
  let from = 0;
  while (true) {
    const start = css.indexOf(':has(', from);
    if (start === -1) return found;
    const open = start + ':has('.length;
    const close = walk(css, open, (char, depth) => char === ')' && depth < 0);
    found.push(css.slice(open, close));
    from = close + 1;
  }
};

const topLevelParts = (argument: string) => {
  const parts: string[] = [];
  let start = 0;
  walk(argument, 0, (char, depth, index) => {
    if (char === ',' && depth === 0) {
      parts.push(argument.slice(start, index));
      start = index + 1;
    }
    return false;
  });
  parts.push(argument.slice(start));
  return parts.map(part => part.trim());
};

// `> compound`, with no further combinator outside brackets: the match can only be a direct child.
const reachesOnlyChildren = (argument: string) =>
  topLevelParts(argument).every(part => {
    if (!part.startsWith('>')) return false;
    const compound = part.slice(1).trim();
    const combinator = walk(compound, 0, (char, depth) => depth === 0 && /[\s>+~]/.test(char));
    return compound.length > 0 && combinator === compound.length;
  });

describe('reachesOnlyChildren', () => {
  test.each(['> input', "> input[type='checkbox']", "> input[data-x='a b > c']", '> input:is(.primary, .secondary)'])(
    'accepts %s',
    argument => {
      expect(reachesOnlyChildren(argument)).toBe(true);
    }
  );

  test.each([
    '.x',
    '[class^="text-"]',
    '> input, .descendant',
    '> .wrapper .message',
    '> .wrapper > .message',
    '> .a + .b',
    '+ .sibling',
    '>',
  ])('rejects %s', argument => {
    expect(reachesOnlyChildren(argument)).toBe(false);
  });
});

describe('CRD stylesheets', () => {
  const sheets = readdirSync(STYLES_DIR).filter(name => name.endsWith('.css'));

  test('are found', () => {
    expect(sheets).toContain('theme.css');
  });

  test('the :has() scanner reads quoted brackets', () => {
    expect(hasArguments(`a:has(> b[title=")"]) {}`)).toEqual(['> b[title=")"]']);
  });

  test.each(sheets)('%s uses :has() only on direct children', name => {
    const css = readFileSync(resolve(STYLES_DIR, name), 'utf8').replace(/\/\*[\s\S]*?\*\//g, '');
    expect(hasArguments(css).filter(argument => !reachesOnlyChildren(argument))).toEqual([]);
  });
});
