import tailwindcss from '@tailwindcss/vite';
import react from '@vitejs/plugin-react';
import path from 'path';
import {defineConfig, loadEnv} from 'vite';

export default defineConfig(({mode}) => {
  loadEnv(mode, '.', '');
  // GEMINI_API_KEY is intentionally NOT defined here - it never reaches the
  // browser bundle. Only server/index.js reads it. See README.md.
  return {
    plugins: [react(), tailwindcss()],
    resolve: {
      alias: {
        '@': path.resolve(__dirname, '.'),
      },
    },
    server: {
      // HMR is disabled in AI Studio via DISABLE_HMR env var.
      // Do not modify - file watching is disabled to prevent flickering during agent edits.
      hmr: process.env.DISABLE_HMR !== 'true',
      proxy: {
        // Forwards to `npm run server` (Express on PORT, default 8787) during local dev.
        '/api': {
          target: `http://localhost:${process.env.PORT || 8787}`,
          changeOrigin: true,
        },
      },
    },
  };
});
