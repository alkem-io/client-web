import { readFileSync } from 'node:fs';
import { resolve } from 'node:path';
import { describe, expect, test } from 'vitest';

// The dark custom scrollbar is a desktop affordance. On a touch screen it replaces the
// platform's own thin overlay indicator with a permanently visible bar, so every rule
// that styles the scrollbar must sit inside a media query that only matches a device
// with a hovering, precise pointer. jsdom evaluates neither media queries nor scrollbar
// pseudo-elements, so these tests pin the stylesheet rules themselves.

const css = readFileSync(resolve(process.cwd(), 'src/index.css'), 'utf8');

const DESKTOP_POINTER = '@media (hover: hover) and (pointer: fine)';

// Splits the stylesheet into the bodies of every desktop-pointer media block and the rest.
const splitByDesktopPointer = (source: string) => {
  let inside = '';
  let outside = '';
  let from = 0;
  while (true) {
    const start = source.indexOf(DESKTOP_POINTER, from);
    if (start === -1) break;
    const open = source.indexOf('{', start);
    let depth = 1;
    let index = open + 1;
    while (depth > 0 && index < source.length) {
      if (source[index] === '{') depth++;
      if (source[index] === '}') depth--;
      index++;
    }
    outside += source.slice(from, start);
    inside += source.slice(open + 1, index - 1);
    from = index;
  }
  outside += source.slice(from);
  return { inside, outside };
};

const withoutComments = (source: string) => source.replace(/\/\*[\s\S]*?\*\//g, '');

describe('custom scrollbar styling', () => {
  const { inside, outside } = splitByDesktopPointer(withoutComments(css));

  test('is applied on a device with a hovering, precise pointer', () => {
    expect(inside).toMatch(/scrollbar-color\s*:/);
    expect(inside).toMatch(/::-webkit-scrollbar\s*\{/);
    expect(inside).toMatch(/::-webkit-scrollbar-track\s*\{/);
    expect(inside).toMatch(/::-webkit-scrollbar-thumb\s*\{/);
  });

  test('is not applied on a touch screen', () => {
    expect(outside).not.toMatch(/scrollbar-color\s*:/);
    expect(outside).not.toMatch(/scrollbar-width\s*:/);
    expect(outside).not.toMatch(/::-webkit-scrollbar/);
  });

  test('the document keeps its reserved scrollbar gutter on every device', () => {
    expect(outside).toMatch(/html\s*\{[^}]*scrollbar-gutter:\s*stable/);
  });
});
