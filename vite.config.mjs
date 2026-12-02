import tailwindcss from '@tailwindcss/vite';
import react from '@vitejs/plugin-react';
import path from 'path';
import { defineConfig } from 'vite';
import svgrPlugin from 'vite-plugin-svgr';
import viteTsconfigPaths from 'vite-tsconfig-paths';
import { visualizer } from 'rollup-plugin-visualizer';
import { generateMetaJson } from './build-utils.mjs';
import { elementCallStaticCopy } from './vite.element-call.mjs';
import { thirdPartyLicenses } from './vite.third-party-licenses.mjs';

/**
 * Vite configuration for the Alkemio client-web project.
 *
 * - Integrates React with React Compiler enabled for automatic memoization and performance optimization.
 * - Integrates TypeScript path resolution and SVGR plugins.
 * - Adds a custom plugin (`no-cache-index`) to prevent caching of `index.html` and `/home` routes in the dev server by setting aggressive no-cache headers.
 * - Adds a custom plugin (`generate-meta-json`) to generate `public/meta.json` with version info from `package.json` at build time.
 * - Serves the embedded call UI, its configuration and its licence files under `/element-call/` (shared with the
 *   Sentry build config, see `vite.element-call.mjs`).
 * - Writes `build/third-party-licenses.html` and fails the build on a bundled package outside the licence
 *   allow-list (shared with the Sentry build config, see `vite.third-party-licenses.mjs`).
 * - Sets up path aliasing for `@` to `./src`.
 * - Configures the dev server to run on `localhost:3001`.
 * - Customizes build output directory, sourcemaps, and Rollup output filenames.
 * - Optimizes dependencies for Emotion and MUI Tooltip.
 *
 * @module vite.config
 */
export default defineConfig({
  plugins: [
    tailwindcss(),
    react({
      babel: {
        plugins: ['babel-plugin-react-compiler'],
      },
    }),
    viteTsconfigPaths(),
    svgrPlugin(),
    // Plugin to prevent index.html caching in dev server
    {
      /**
       * Vite plugin server configuration hook to disable caching for all SPA routes.
       *
       * Adds middleware to the dev server that intercepts requests to all routes that serve index.html.
       * This includes '/', '/index.html', and any URL that doesn't contain a file extension and doesn't
       * start with '/api/' or '/@' (Vite internal routes). For these routes, it overrides the response
       * methods to set aggressive no-cache headers, ensuring that browsers and proxies do not cache
       * the index.html responses.
       *
       * @param {import('vite').ViteDevServer} server - The Vite development server instance.
       */
      name: 'no-cache-index',
      configureServer(server) {
        server.middlewares.use((req, res, next) => {
          // Check if this is an HTML request (SPA route) that will serve index.html or meta.json
          const isNoCacheRoute =
            req.url &&
            (req.url === '/' ||
              req.url === '/index.html' ||
              req.url?.endsWith('/index.html') ||
              req.url === '/home' ||
              // the files below might not work - headersSent is true
              req.url?.startsWith('/meta.json') ||
              req.url?.startsWith('/robots.txt') ||
              req.url?.startsWith('/env-config.js') ||
              (!req.url.includes('.') && !req.url.startsWith('/api/') && !req.url.startsWith('/@')));

          if (isNoCacheRoute) {
            // Intercept the response to remove caching headers
            const originalSend = res.send;
            const originalEnd = res.end;
            const originalWrite = res.write;

            // Override response methods to set headers just before sending
            res.send = function(chunk) {
              setNoCacheHeaders(res);
              return originalSend.call(this, chunk);
            };

            res.end = function(chunk) {
              setNoCacheHeaders(res);
              return originalEnd.call(this, chunk);
            };

            res.write = function(chunk) {
              setNoCacheHeaders(res);
              return originalWrite.call(this, chunk);
            };

            function setNoCacheHeaders(response) {
              // Remove caching headers
              if (response.headersSent) {
                // If headers are already sent, we can't modify them
                return;
              }
              try {
                response.removeHeader('Last-Modified');
                response.removeHeader('ETag');
                response.removeHeader('etag');
                response.removeHeader('If-Modified-Since');
                response.removeHeader('If-None-Match');
              } catch (e) {
                // ignore errors if headers cannot be removed
              }

              // Set comprehensive no-cache headers - most aggressive approach
              response.setHeader(
                'Cache-Control',
                'no-store, no-cache, must-revalidate, proxy-revalidate, max-age=0, s-maxage=0, private'
              );
              response.setHeader('Pragma', 'no-cache');
              response.setHeader('Expires', 'Thu, 01 Jan 1970 00:00:00 GMT');
              response.setHeader('Surrogate-Control', 'no-store');
              response.setHeader('X-Accel-Expires', '0');
              response.setHeader('Vary', '*');
              // Preserve correct Content-Type for known static file types
              if (!req.url?.includes('.') || req.url?.endsWith('.html')) {
                response.setHeader('Content-Type', 'text/html; charset=utf-8');
              }

              // Additional anti-cache headers
              response.setHeader('X-Cache-Control', 'no-cache');
              response.setHeader('X-Powered-By', 'Vite-NoCache-' + Date.now());
            }
          }
          next();
        });
      },
    },
    // Plugin to generate meta.json with version info
    {
      name: 'generate-meta-json',
      config() {
        // The app's own version comes from the same read of package.json as meta.json. `.env` takes it
        // from the launcher's environment, which a dev server restarted by a version bump still holds
        // stale: the two then differ and the "new version" banner shows until a manual restart.
        return { define: { 'import.meta.env.VITE_VERSION': JSON.stringify(generateMetaJson()) } };
      },
      buildStart() {
        generateMetaJson();
      },
    },
    elementCallStaticCopy(),
    thirdPartyLicenses(),
    // Bundle analyzer - generates stats.html when ANALYZE=true
    process.env.ANALYZE === 'true' && visualizer({
      open: true,
      filename: 'build/stats.html',
      gzipSize: true,
      brotliSize: true,
    }),
  ].filter(Boolean),
  resolve: {
    alias: {
      // These aliases ensure that all parts of the app use the same React instance,
      // preventing issues with multiple React versions in node_modules. (Excalidraw)
      react: path.resolve("./node_modules/react"),
      "react-dom": path.resolve("./node_modules/react-dom"),
      '@': path.resolve(__dirname, './src'),
    },
  },
  server: {
    port: 3001,
    host: 'localhost',
  },
  build: {
    sourcemap: process.env.NODE_ENV === 'development',
    emptyOutDir: true,
    outDir: 'build',
    rollupOptions: {
      // The Matrix SSO callback is its own page so it never loads the app bundle.
      input: {
        main: path.resolve(__dirname, 'index.html'),
        matrixCallback: path.resolve(__dirname, 'matrix-callback.html'),
      },
      output: {
        entryFileNames: 'assets/[name][hash].js',
        chunkFileNames: 'assets/[name][hash].js',
        assetFileNames: 'assets/[name][hash].[ext]',
      },
    },
  },
});
