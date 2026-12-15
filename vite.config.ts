import { discoveryFiles } from './src/data/discoveryFiles';
import tailwindcss from '@tailwindcss/vite';
import react from '@vitejs/plugin-react';
import fs from 'fs';
import path from 'path';
import {defineConfig} from 'vite';

export default defineConfig(() => {
  return {
    plugins: [
      react(),
      tailwindcss(),
      {
        name: 'site-discovery-files',
        generateBundle() {
          for (const [fileName, source] of Object.entries(discoveryFiles())) {
            if (process.env.VERCEL === '1' && ['rss.xml', 'sitemap.xml', 'index.md'].includes(fileName)) continue;
            this.emitFile({type: 'asset', fileName, source});
          }
        },
      },
      // Copies src/assets into dist/ so root-relative URLs like
      // "/src/assets/images/..." (e.g. generate_image output) still resolve
      // in production builds. Do not remove.
      {
        name: 'copy-unbundled-src-assets',
        apply: 'build',
        closeBundle(error?: Error): void {
          if (error) {
            return;
          }
          const distDir = path.resolve(__dirname, 'dist');
          const srcAssets = path.resolve(__dirname, 'src/assets');
          const distAssets = path.resolve(distDir, 'src/assets');
          if (fs.existsSync(distDir) && fs.existsSync(srcAssets)) {
            fs.cpSync(srcAssets, distAssets, {recursive: true, force: true});
          }
        },
      },
      // Local preview has no serverless backend: api/*.ts only run on Vercel.
      // Read-only calls are proxied to the live site so the gallery, stories and
      // daily note show real content while working on layout locally.
      {
        name: 'local-api-readonly-guard',
        apply: 'serve',
        configureServer(server) {
          server.middlewares.use((req, res, next) => {
            if (!req.url?.startsWith('/api/')) return next();
            const method = (req.method || 'GET').toUpperCase();
            if (method === 'GET' || method === 'HEAD') return next();
            res.statusCode = 405;
            res.setHeader('Content-Type', 'application/json');
            res.end(
              JSON.stringify({
                error: 'Local preview is read-only. Publish from the live site.',
              }),
            );
          });
        },
      },
    ],
    resolve: {
      alias: {
        '@': path.resolve(__dirname, '.'),
      },
    },
    server: {
      // HMR is disabled in AI Studio via DISABLE_HMR env var.
      // Do not modify—file watching is disabled to prevent flickering during agent edits.
      hmr: process.env.DISABLE_HMR !== 'true',
      // Disable file watching when DISABLE_HMR is true to save CPU during agent edits.
      watch: process.env.DISABLE_HMR === 'true' ? null : {},
      // Read-only API passthrough for local layout work (writes are blocked above).
      proxy: {
        '/api': {
          target: 'https://merqato.digital',
          changeOrigin: true,
          secure: true,
        },
      },
    },
  };
});
