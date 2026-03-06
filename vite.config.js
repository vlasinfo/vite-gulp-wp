import { defineConfig } from 'vite';
import includeHtml from 'vite-include-html-plugin';
import path from 'path';
import fs from 'fs';

// Auto-inject main.scss into HTML
function injectSCSS() {
  return {
    name: 'inject-scss',
    transformIndexHtml(html) {
      const scssPath = './scss/main.scss';
      // Check if main.scss exists
      if (fs.existsSync(path.resolve(__dirname, 'src', scssPath))) {
        // Inject a <link> tag for main.scss before </head>
        return html.replace(
          '</head>',
          `<link rel="stylesheet" href="${scssPath}"></head>`
        );
      }
      return html;
    },
  };
}

export default defineConfig({
  root: 'src', // Project root folder
  plugins: [
    includeHtml(), // Plugin to include HTML partials
    injectSCSS()   // Our custom SCSS injector
  ],
  resolve: {
    alias: {
      '@': path.resolve(__dirname, 'src'), // '@' shortcut to /src
    },
  },
  server: {
    port: 3000,       // Dev server port
    open: true,       // Open browser on start
    host: true,       // Allow network access (LAN)
    watch: {
      usePolling: true, // Use polling (needed for Windows & network drives)
    },
  },
  build: {
    outDir: '../dist',    // Output folder for production build
    emptyOutDir: true,    // Clean the output folder before build
  },
});