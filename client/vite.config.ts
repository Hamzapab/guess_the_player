import { defineConfig } from 'vite'
import react from '@vitejs/plugin-react'
import tailwindcss from '@tailwindcss/vite'

// https://vite.dev/config/
export default defineConfig({
  plugins: [react(), tailwindcss()],
  build: {
    target: 'es2022',
    // Source maps: required to pass the Lighthouse "large JS without
    // source maps" audit. Trade-off: your original source becomes
    // readable in browser devtools. Remove this line if you'd rather
    // keep the source private and lose those Best Practices points.
    sourcemap: true,
    cssCodeSplit: true,
    modulePreload: { polyfill: false },
    chunkSizeWarningLimit: 600,
  },
})