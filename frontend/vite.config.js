import react from '@vitejs/plugin-react'
import { defineConfig } from 'vite'
import tailwindcss from '@tailwindcss/vite'

// https://vite.dev/config/
export default defineConfig({
  plugins: [react(), tailwindcss(),],
  // Di Vercel frontend dan backend beda proyek, alamat API-nya diisi lewat VITE_API_URL.
  // Saat npm run dev tanpa VITE_API_URL, /api diteruskan ke backend lokal (port default server.js).
  server: {
    proxy: {
      '/api': 'http://localhost:9000',
    },
  },
  test: {
    environment: 'jsdom',
    setupFiles: './tests/setup.jsx',
    // Supaya tes tidak ikut memakai alamat API di .env.local.
    env: { VITE_API_URL: '/api/v1' },
  },
})
