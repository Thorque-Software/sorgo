import { fileURLToPath, URL } from 'node:url'
import tailwindcss from '@tailwindcss/vite'
import react from '@vitejs/plugin-react'
import { defineConfig } from 'vite'

// https://vite.dev/config/
export default defineConfig({
  plugins: [react(), tailwindcss()],
  // El mismo alias que tsconfig.app.json: lo usan los componentes que genera el CLI de shadcn (components.json).
  resolve: { alias: { '@': fileURLToPath(new URL('./src', import.meta.url)) } },
  // El back permite este origen en CORS_ORIGIN (back/.env.example).
  server: { port: 5173, strictPort: true },
})
