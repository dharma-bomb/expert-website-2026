import { defineConfig } from 'vite'
import react from '@vitejs/plugin-react'
import tailwindcss from '@tailwindcss/vite'
import { viteSingleFile } from 'vite-plugin-singlefile'

// `npm run build`          → normal production site in dist/ (deploy this)
// `npm run build:preview`  → single self-contained index.html in dist-preview/ (for sandboxed previews)
export default defineConfig(({ mode }) => ({
  // Absolute base: pages live at /products/... so asset paths must start at the site root.
  base: mode === 'single' ? './' : '/',
  plugins: [react(), tailwindcss(), ...(mode === 'single' ? [viteSingleFile({ removeViteModuleLoader: true })] : [])],
  build: {
    target: 'es2020',
    chunkSizeWarningLimit: 4000,
    ...(mode === 'single' ? { outDir: 'dist-preview', assetsInlineLimit: 100_000_000, cssCodeSplit: false } : {}),
  },
}))
