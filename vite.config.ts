import tailwindcss from '@tailwindcss/vite';
import react from '@vitejs/plugin-react';
import fs from 'fs';
import path from 'path';
import {defineConfig} from 'vite';

export default defineConfig(() => {
  return {
    base: './',
    plugins: [
      react(),
      tailwindcss(),
      // Copies src/assets into dist/ so relative URLs like
      // "./src/assets/images/..." (e.g. generate_image output) still resolve
      // in production builds and when opening dist/index.html directly. Do not remove.
      {
        name: 'copy-unbundled-src-assets',
        apply: 'build' as const,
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

          const indexHtmlPath = path.resolve(distDir, 'index.html');
          const cssPath = path.resolve(distDir, 'styles.css');
          const appJsPath = path.resolve(distDir, 'app.js');

          if (fs.existsSync(appJsPath)) {
            let rawJs = fs.readFileSync(appJsPath, 'utf-8');
            if (!rawJs.startsWith('(function(){')) {
              rawJs = `(function(){\n"use strict";\n${rawJs}\n})();\n`;
              fs.writeFileSync(appJsPath, rawJs, 'utf-8');
            }
          }

          if (fs.existsSync(indexHtmlPath)) {
            let rawHtml = fs.readFileSync(indexHtmlPath, 'utf-8');
            let inlinedJs = '';
            let css = '';

            if (fs.existsSync(cssPath)) {
              css = fs.readFileSync(cssPath, 'utf-8');
            }

            if (fs.existsSync(appJsPath)) {
              inlinedJs = fs.readFileSync(appJsPath, 'utf-8');

              // Embed ./src/assets/images/* files as base64 data URIs so HTML/CSS/JS work without extra asset folders
              const imgDir = path.resolve(__dirname, 'src/assets/images');
              if (fs.existsSync(imgDir)) {
                for (const file of fs.readdirSync(imgDir)) {
                  const fullImg = path.join(imgDir, file);
                  if (fs.statSync(fullImg).isFile()) {
                    const ext = path.extname(file).toLowerCase().replace('.', '');
                    const mime = ext === 'png' ? 'image/png' : 'image/jpeg';
                    const b64 = fs.readFileSync(fullImg).toString('base64');
                    const dataUri = `data:${mime};base64,${b64}`;
                    inlinedJs = inlinedJs
                      .split(`./src/assets/images/${file}`)
                      .join(dataUri)
                      .split(`/src/assets/images/${file}`)
                      .join(dataUri);
                  }
                }
              }
            }

            // 1) Write 3 separate visible files in /export/ (index.html + styles.css + app.js)
            const exportDir = path.resolve(__dirname, 'export');
            fs.mkdirSync(exportDir, {recursive: true});
            const sepHtml = rawHtml
              .replace(
                /<link\s+rel="stylesheet"[^>]*href="([^"]+\.css)"[^>]*>/gi,
                '<link rel="stylesheet" href="./styles.css" />'
              )
              .replace(
                /<script[^>]*src="([^"]+\.js)"[^>]*><\/script>/gi,
                '<script defer src="./app.js"></script>'
              );
            fs.writeFileSync(path.join(exportDir, 'index.html'), sepHtml, 'utf-8');
            if (css) fs.writeFileSync(path.join(exportDir, 'styles.css'), css, 'utf-8');
            if (inlinedJs) fs.writeFileSync(path.join(exportDir, 'app.js'), inlinedJs, 'utf-8');

            // 2) Write single-file standalone HTML at dist/index.html and /medslot.html
            let singleHtml = rawHtml;
            if (css) {
              singleHtml = singleHtml.replace(
                /<link\s+rel="stylesheet"[^>]*href="([^"]+\.css)"[^>]*>/gi,
                `<style>${css}</style>`
              );
            }
            if (inlinedJs) {
              const safeJs = inlinedJs.replace(/<\/script/gi, '<\\/script');
              singleHtml = singleHtml.replace(/<script[^>]*src="([^"]+\.js)"[^>]*><\/script>/gi, '');
              singleHtml = singleHtml.replace('</body>', `<script>${safeJs}</script>\n  </body>`);
            }

            fs.writeFileSync(indexHtmlPath, singleHtml, 'utf-8');
            fs.writeFileSync(path.resolve(__dirname, 'medslot.html'), singleHtml, 'utf-8');
          }
        },
      },
    ],
    build: {
      cssCodeSplit: false,
      rollupOptions: {
        output: {
          entryFileNames: 'app.js',
          assetFileNames: (assetInfo: {names?: string[]; name?: string}) =>
            assetInfo.names?.some((n) => n.endsWith('.css')) ||
            assetInfo.name?.endsWith('.css')
              ? 'styles.css'
              : 'assets/[name]-[hash][extname]',
        },
      },
    },
    // Pre-bundle pre-installed React hook libraries at boot so lazy discovery
    // with HMR disabled cannot split React across mismatched .vite/deps hashes.
    optimizeDeps: {
      include: ['react', 'react-dom', 'react-dom/client', 'lucide-react'],
    },
    resolve: {
      dedupe: ['react', 'react-dom'],
      alias: {
        '@': path.resolve(__dirname, '.'),
      },
    },
    server: {
      allowedHosts: true as const,
      // HMR is disabled in AI Studio via DISABLE_HMR env var.
      // Do not modify—file watching is disabled to prevent flickering during agent edits.
      hmr: process.env.DISABLE_HMR !== 'true',
      // Disable file watching when DISABLE_HMR is true to save CPU during agent edits.
      watch: process.env.DISABLE_HMR === 'true' ? null : {},
    },
    preview: {
      allowedHosts: true as const,
    },
  };
});
