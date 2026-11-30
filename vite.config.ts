import { defineConfig, loadEnv } from 'vite'
import react from '@vitejs/plugin-react'
import { fileURLToPath, URL } from 'node:url'

export default defineConfig(({ mode }) => {
  const env = loadEnv(mode, process.cwd(), '')
  // Бэкенда пока нет. Когда появится — задайте API_PROXY_TARGET в .env,
  // и все запросы фронта на /api уйдут на него (см. src/api/client.ts).
  const proxyTarget = env.API_PROXY_TARGET

  return {
    plugins: [react()],
    resolve: {
      alias: {
        '@': fileURLToPath(new URL('./src', import.meta.url)),
      },
    },
    server: {
      host: '0.0.0.0',
      port: 5173,
      strictPort: true,
      // в Docker на macOS нативные файловые события не доходят до контейнера
      watch: { usePolling: true, interval: 300 },
      proxy: proxyTarget
        ? { '/api': { target: proxyTarget, changeOrigin: true } }
        : undefined,
    },
    preview: { host: '0.0.0.0', port: 4173, strictPort: true },
    build: { outDir: 'dist', sourcemap: mode !== 'production' },
  }
})
