import { readFileSync, statSync, utimesSync, writeFileSync } from 'node:fs';
import { join } from 'node:path';
import { gzipSync } from 'node:zlib';

/** Precompute the sidecars served by nginx's gzip_static handler. */
export function precompressAssets() {
  return {
    name: 'precompress-assets',
    apply: 'build',
    writeBundle: {
      order: 'post',
      sequential: true,
      handler({ dir }, bundle) {
        for (const fileName of Object.keys(bundle)) {
          if (!/^assets\/.*\.(js|css)$/.test(fileName)) continue;
          const path = join(dir, fileName);
          const { size, atime, mtime } = statSync(path);
          if (size <= 1024) continue;
          // Read the emitted file, including Vite's final module-preload rewrites.
          const compressed = `${path}.gz`;
          writeFileSync(compressed, gzipSync(readFileSync(path), { level: 9 }));
          utimesSync(compressed, atime, mtime);
        }
      },
    },
  };
}
