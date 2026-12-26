import { defineConfig, type Plugin } from 'vite';
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const root = path.dirname(fileURLToPath(import.meta.url));

function copyData(): Plugin {
  const sync = () => {
    const src = path.join(root, 'data');
    const dest = path.join(root, 'public/data');
    if (fs.existsSync(src)) {
      fs.mkdirSync(dest, { recursive: true });
      fs.cpSync(src, dest, { recursive: true });
    }
  };
  return { name: 'copy-data-assets', buildStart: sync, configureServer: sync };
}

export default defineConfig({
  base: './',
  plugins: [copyData()],
  server: {
    port: 5189,
    host: '127.0.0.1',
    strictPort: true,
    proxy: {
      '/ndbc': {
        target: 'https://www.ndbc.noaa.gov',
        changeOrigin: true,
        rewrite: (p) => p.replace(/^\/ndbc/, ''),
      },
    },
  },
  preview: { port: 5189, host: '127.0.0.1' },
  build: { target: 'es2022', chunkSizeWarningLimit: 2000 },
});
