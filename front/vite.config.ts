import tailwindcss from '@tailwindcss/vite'
import react from '@vitejs/plugin-react'
import { defineConfig } from 'vite'

// https://vite.dev/config/
export default defineConfig({
  plugins: [react(), tailwindcss()],
  // El back permite este origen en CORS_ORIGIN (back/.env.example).
  server: { port: 3000, strictPort: true },
})
