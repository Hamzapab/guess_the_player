import { defineConfig, type Plugin } from 'vite'
import react from '@vitejs/plugin-react'
import tailwindcss from '@tailwindcss/vite'

// Inline the entry CSS into index.html so first paint needs no extra
// render-blocking stylesheet request.
const inlineEntryCss = (): Plugin => ({
  name: 'inline-entry-css',
  apply: 'build',
  enforce: 'post',
  transformIndexHtml(html, ctx) {
    if (!ctx.bundle) return html
    const cssAsset = Object.values(ctx.bundle).find(
      (item) => item.type === 'asset' && item.fileName.endsWith('.css')
        && html.includes(item.fileName)
    )
    if (!cssAsset || cssAsset.type !== 'asset') return html
    const css = String(cssAsset.source)
    return html.replace(
      new RegExp(`<link[^>]*href="[^"]*${cssAsset.fileName.split('/').pop()}"[^>]*>`),
      () => `<style>${css}</style>`
    )
  },
})

// https://vite.dev/config/
export default defineConfig({
  plugins: [react(), tailwindcss(), inlineEntryCss()],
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
