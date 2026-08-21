import { defineConfig } from 'vite';
import path from 'path';
import { fileURLToPath } from 'url';

const __dirname = path.dirname(fileURLToPath(import.meta.url));

export default defineConfig({
  resolve: {
    alias: {
      '@': path.resolve(__dirname, 'src'),
      '@engine': path.resolve(__dirname, 'src/engine'),
      '@storage': path.resolve(__dirname, 'src/engine/storage'),
    },
  },

  publicDir: './public',

  server: {
    port: 3000,
    open: true,
  },

  build: {
    target: 'es2022',
    // 构建前应该neu create project
    outDir: './project/resources/',
    assetsDir: 'src',
    chunkSizeWarningLimit: 500
  },
});
