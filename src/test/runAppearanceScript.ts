import { readFileSync } from 'node:fs';
import { resolve } from 'node:path';

export const indexHtml = new DOMParser().parseFromString(
  readFileSync(resolve(process.cwd(), 'index.html'), 'utf8'),
  'text/html'
);

/** Runs the inline script of `index.html` against the test's document, as a page load does. */
export const runAppearanceScript = () => {
  if (!document.querySelector('meta[name="theme-color"]')) {
    document.head.append(document.importNode(indexHtml.querySelector('meta[name="theme-color"]')!, true));
  }
  new Function(indexHtml.querySelector('head script:not([src])')!.textContent!)();
};
