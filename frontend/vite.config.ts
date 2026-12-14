import { defineConfig, loadEnv } from 'vite'
import react from '@vitejs/plugin-react'
import path from 'path'

const LOCAL_BACKEND_PATTERN =
  /^https?:\/\/(localhost|127\.0\.0\.1|0\.0\.0\.0|\[::1\])(:\d+)?(\/|$)/i;

// https://vitejs.dev/config/
export default defineConfig(({ command, mode }) => {
  const env = loadEnv(mode, process.cwd(), '');
  const apiBase = (process.env.VITE_API_BASE_URL ?? env.VITE_API_BASE_URL ?? '').trim();

  if (command === 'build' && mode === 'production' && apiBase && LOCAL_BACKEND_PATTERN.test(apiBase)) {
    throw new Error(
      `Invalid production build configuration: VITE_API_BASE_URL ("${apiBase}") must not target localhost or 127.0.0.1.`
    );
  }

  return {
    plugins: [react()],
    resolve: {
      alias: {
        '@': path.resolve(__dirname, './src'),
      },
    },
    build: {
      chunkSizeWarningLimit: 600,
    },
    server: {
      port: 5173,
      proxy: {
        '/api': {
          target: 'http://127.0.0.1:8000',
          changeOrigin: true,
          secure: false,
        },
      },
    },
  };
})
