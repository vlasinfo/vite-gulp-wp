import { defineConfig } from 'vite';
import path from 'path';
import fs from 'fs';
import sharp from 'sharp';
import chokidar from 'chokidar';
import includeHtml from 'vite-include-html-plugin';
import viteImagemin from 'vite-plugin-imagemin';

/* -----------------------------
   Image watcher (dev only)
----------------------------- */

function imageWatcher() {
  return {
    name: 'vite-image-watcher',

    configureServer() {
      const srcImagesDir = path.resolve(__dirname, 'src/assets/images');

      if (!fs.existsSync(srcImagesDir)) return;

      const convert = async (file) => {
        const ext = path.extname(file);
        const base = path.basename(file, ext);

        try {
          await sharp(file)
            .webp({ quality: 80 })
            .toFile(path.join(srcImagesDir, `${base}.webp`));

          await sharp(file)
            .avif({ quality: 50 })
            .toFile(path.join(srcImagesDir, `${base}.avif`));

          console.log(`[ImageWatcher] Converted: ${file}`);
        } catch (err) {
          console.error(`[ImageWatcher] Error converting ${file}:`, err);
        }
      };

      fs.readdirSync(srcImagesDir).forEach((file) => {
        if (/\.(png|jpe?g)$/i.test(file)) {
          convert(path.join(srcImagesDir, file));
        }
      });

      chokidar
        .watch(`${srcImagesDir}/*.{png,jpg,jpeg}`, { ignoreInitial: true })
        .on('add', convert)
        .on('change', convert);
    },
  };
}

/* -----------------------------
   Remove leading slash in assets
----------------------------- */

function cleanAssetPaths() {
  return {
    name: 'clean-asset-paths',

    transformIndexHtml(html, ctx) {

      // remove leading slash
      html = html.replace(/(src|href|srcset)="\/assets/g, '$1="assets');

      // remove crossorigin
      html = html.replace(/\s?crossorigin/g, '');

      // remove any existing main.js script
      html = html.replace(
        /<script[^>]*src="\.?\/?assets\/js\/main\.js"[^>]*><\/script>/g,
        ''
      );

      // dev vs build script
      const scriptTag = ctx.server
        ? '<script type="module" src="./assets/js/main.js"></script>'
        : '<script src="assets/js/main.js" defer></script>';

      // inject before </body>
      html = html.replace('</body>', `  ${scriptTag}\n</body>`);

      return html;
    },
  };
}

/* -----------------------------
   Vite config
----------------------------- */

export default defineConfig({

  root: 'src',

  /* CRITICAL FIX */
  base: '',

  plugins: [
    includeHtml(),
    cleanAssetPaths(),
    imageWatcher(),

    viteImagemin({
      include: ['**/assets/images/*.{png,jpg,jpeg}'],

      gifsicle: { optimizationLevel: 7 },

      optipng: { optimizationLevel: 7 },

      mozjpeg: { quality: 80 },

      pngquant: {
        quality: [0.75, 0.9],
        speed: 3,
      },

      svgo: {
        plugins: [
          { name: 'removeViewBox', active: false },
          { name: 'removeEmptyAttrs', active: false },
        ],
      },

      webp: { quality: 80 },
      avif: { quality: 50 },
    }),
  ],

  resolve: {
    alias: {
      '@': path.resolve(__dirname, 'src'),
    },
  },

  server: {
    port: 3000,
    open: true,
    host: true,
    watch: {
      usePolling: true,
    },
  },

  build: {

    outDir: '../dist',
    emptyOutDir: true,

    assetsDir: 'assets',

    rollupOptions: {

      input: {
        main: path.resolve(__dirname, 'src/index.html'),
      },

      output: {

        entryFileNames: 'assets/js/[name].js',
        chunkFileNames: 'assets/js/[name].js',

        assetFileNames: (assetInfo) => {

          if (/\.css$/.test(assetInfo.name))
            return 'assets/css/[name][extname]';

          if (/\.(png|jpe?g|gif|svg|webp|avif)$/.test(assetInfo.name))
            return 'assets/images/[name][extname]';

          return 'assets/[name][extname]';
        },
      },
    },

    assetsInlineLimit: 0,
  },
});