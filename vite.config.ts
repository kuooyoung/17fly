import { defineConfig } from 'vite'
import react from '@vitejs/plugin-react'

// Relative base keeps assets working on both
// username.github.io/repo/ and a custom domain.
export default defineConfig({
  base: './',
  plugins: [react()],
  server: {
    port: 8899,
    strictPort: true,
  },
  preview: {
    port: 8899,
    strictPort: true,
  },
})
