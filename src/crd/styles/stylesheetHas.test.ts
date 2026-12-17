import { readdirSync, readFileSync } from 'node:fs';
import { resolve } from 'node:path';
import { describe, expect, test } from 'vitest';

// A `:has()` whose argument reaches any descendant (`:has(.x)`, `:has([class^="text-"])`) makes the browser
// check the rule again on every DOM change inside the element it is anchored to, and restyle what the rule
// selects below it. Anchored to an ancestor of the chat thread, that restyled every message on each keystroke
// (client-web#10861). A `:has()` limited to direct children (`:has(> input)`) is checked only when those
// children change, so it is the only form allowed in the shared CRD stylesheets.

const STYLES_DIR = resolve(process.cwd(), 'src/crd/styles');

const hasArguments = (css: string) => {
  const found: string[] = [];
  let from = 0;
  while (true) {
    const start = css.indexOf(':has(', from);
    if (start === -1) return found;
    let depth = 1;
    let index = start + ':has('.length;
    while (depth > 0 && index < css.length) {
      if (css[index] === '(') depth++;
      if (css[index] === ')') depth--;
      index++;
    }
    found.push(css.slice(start + ':has('.length, index - 1));
    from = index;
  }
};

describe('CRD stylesheets', () => {
  const sheets = readdirSync(STYLES_DIR).filter(name => name.endsWith('.css'));

  test('are found', () => {
    expect(sheets).toContain('theme.css');
  });

  test.each(sheets)('%s uses :has() only on direct children', name => {
    const css = readFileSync(resolve(STYLES_DIR, name), 'utf8').replace(/\/\*[\s\S]*?\*\//g, '');
    const descendant = hasArguments(css).filter(argument =>
      argument.split(',').some(part => !part.trim().startsWith('>'))
    );
    expect(descendant).toEqual([]);
  });
});
