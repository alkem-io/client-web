/**
 * ContributorMap — only ever loaded on demand.
 *
 * The map component brings the map library and its stylesheet with it. A
 * single static import of a value from `ContributorMap.tsx` puts all of that
 * in the importer's chunk, and so on every page that importer is on. Everything
 * outside the map must reach it through a dynamic `import()` (types are fine:
 * they are erased), and take the pure helpers from `contributorMapView.ts`.
 */
import { readdirSync, readFileSync } from 'node:fs';
import { join, relative } from 'node:path';
import { expect, test } from 'vitest';

const SRC = join(process.cwd(), 'src');
const STATIC_VALUE_IMPORT = /import\s+(?!type\b)[^;()]*?from\s+['"][^'"]*\/map\/ContributorMap['"]/;

const sourceFiles = (directory: string): string[] =>
  readdirSync(directory, { withFileTypes: true }).flatMap(entry => {
    const path = join(directory, entry.name);
    if (entry.isDirectory()) return sourceFiles(path);
    return /\.tsx?$/.test(entry.name) && !/\.(test|spec)\.tsx?$/.test(entry.name) ? [path] : [];
  });

test('no module imports a value from the map component statically', () => {
  const offenders = sourceFiles(SRC)
    .filter(file => STATIC_VALUE_IMPORT.test(readFileSync(file, 'utf8')))
    .map(file => relative(SRC, file));

  expect(offenders).toEqual([]);
});
