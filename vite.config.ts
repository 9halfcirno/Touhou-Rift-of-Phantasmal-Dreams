import { defineConfig } from 'vite';
import path from 'path';
import { fileURLToPath } from 'url';

const __dirname = path.dirname(fileURLToPath(import.meta.url));

export default defineConfig({
  resolve: {
    alias: {
      '@': path.resolve(__dirname, 'src'),
      '@engine': path.resolve(__dirname, 'src/engine'),
      '@objects': path.resolve(__dirname, 'src/engine/objects'),
      '@graphics': path.resolve(__dirname, 'src/engine/graphics'),
      '@input': path.resolve(__dirname, 'src/engine/input'),
      '@math': path.resolve(__dirname, 'src/engine/math'),
      '@resources': path.resolve(__dirname, 'src/resources'),
      '@managers': path.resolve(__dirname, 'src/engine/managers'),
      '@utils': path.resolve(__dirname, 'src/engine/utils'),
      '@configs': path.resolve(__dirname, 'src/engine/configs'),
    },
  },

  // 当前目录作为静态资源根，/assets/* 和 /definitions/* 可直访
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
