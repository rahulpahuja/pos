import { defineConfig } from 'vite'
import react from '@vitejs/plugin-react'

// https://vite.dev/config/
export default defineConfig({
  // Served under mobile1x.com/pos/ (proxied by the website repo).
  base: '/pos/',
  plugins: [react()],
})
