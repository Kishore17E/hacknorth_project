import react from '@vitejs/plugin-react'
import tailwindcss from '@tailwindcss/vite'
import { defineConfig } from 'vite'

export default defineConfig({
  plugins: [react(), tailwindcss()],
  server: { host: true, port: 5173 },
  // charts (Recharts) and maps (Leaflet) are large; pages are lazy-loaded so this is fine
  build: { chunkSizeWarningLimit: 800 },
})
