import { defineConfig } from 'vite';
import { resolve } from 'path';
import { copyFileSync, mkdirSync, existsSync } from 'fs';

export default defineConfig({
  resolve: {
    alias: {
      '@': resolve(__dirname, './src'),
      '@/types': resolve(__dirname, './src/types'),
      '@/utils': resolve(__dirname, './src/utils'),
      '@/storage': resolve(__dirname, './src/storage'),
      '@/platform': resolve(__dirname, './src/platform'),
    },
  },
  build: {
    outDir: 'dist',
    sourcemap: process.env.NODE_ENV === 'development',
    minify: process.env.NODE_ENV === 'production',
    target: 'esnext',
    emptyOutDir: true,
    rollupOptions: {
      input: {
        // Popup
        'popup/popup': resolve(__dirname, 'src/popup/popup.html'),
        // Background worker
        'background/service-worker': resolve(__dirname, 'src/background/service-worker.ts'),
        // Content scripts
        'content/claude': resolve(__dirname, 'src/content/claude.ts'),
        'content/chatgpt': resolve(__dirname, 'src/content/chatgpt.ts'),
        'content/gemini': resolve(__dirname, 'src/content/gemini.ts'),
        'content/grok': resolve(__dirname, 'src/content/grok.ts'),
      },
      output: {
        entryFileNames: (chunkInfo) => {
          // Keep the directory structure
          return `${chunkInfo.name}.js`;
        },
        chunkFileNames: 'chunks/[name]-[hash].js',
        assetFileNames: (assetInfo) => {
          // Handle CSS and other assets
          const name = assetInfo.name || '';
          if (name.endsWith('.css')) {
            return 'popup/[name][extname]';
          }
          return '[name][extname]';
        },
      },
    },
  },
  test: {
    globals: true,
    environment: 'happy-dom',
    setupFiles: ['./src/test/setup.ts'],
    coverage: {
      provider: 'v8',
      reporter: ['text', 'json', 'html'],
      exclude: ['node_modules/', 'src/test/', 'dist/'],
    },
  },
  plugins: [
    {
      name: 'copy-files',
      closeBundle() {
        // Copy manifest.json
        const distDir = resolve(__dirname, 'dist');
        if (!existsSync(distDir)) {
          mkdirSync(distDir, { recursive: true });
        }
        copyFileSync(
          resolve(__dirname, 'src/manifest.json'),
          resolve(distDir, 'manifest.json')
        );

        // Copy icons
        const iconsDir = resolve(distDir, 'icons');
        if (!existsSync(iconsDir)) {
          mkdirSync(iconsDir, { recursive: true });
        }
        const sizes = [16, 32, 48, 128];
        sizes.forEach(size => {
          const iconFile = `icon-${size}.png`;
          const srcPath = resolve(__dirname, 'public/icons', iconFile);
          if (existsSync(srcPath)) {
            copyFileSync(srcPath, resolve(iconsDir, iconFile));
          }
        });
      },
    },
  ],
});
