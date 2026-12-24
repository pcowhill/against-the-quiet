import { defineConfig } from 'vite'
import react from '@vitejs/plugin-react'
export default defineConfig({
  plugins: [
    react(),
    {
      name: 'prototype-directory-index',
      configureServer(server) {
        // Vite dev falls back to the current app for a directory in public/.
        server.middlewares.use((req, _res, next) => {
          if (req.url) {
            const path = req.url.split('?')[0]
            if (/\/prototypes\/(?:\d{3}\/)?$/.test(path))
              req.url = req.url.replace(path, path + 'index.html')
          }
          next()
        })
      },
    },
  ],
  base: process.env.BASE_PATH || './',
  build: { rollupOptions: { output: { manualChunks: { three: ['three'] } } } },
})
