import { defineConfig } from 'vite'
import react from '@vitejs/plugin-react'
import tailwindcss from '@tailwindcss/vite'
import { viteSingleFile } from 'vite-plugin-singlefile'
import { seoPrerender } from './tools/seo-prerender.ts'

// `npm run build`          → normal production site in dist/ (deploy this)
// `npm run build:preview`  → single self-contained index.html in dist-preview/ (for sandboxed previews)
export default defineConfig(({ mode }) => ({
  // Relative base so the build works from any folder or sub-path.
  base: './',
  plugins: [react(), tailwindcss(), seoPrerender(process.cwd()), ...(mode === 'single' ? [viteSingleFile({ removeViteModuleLoader: true })] : [])],
  build: {
    target: 'es2020',
    chunkSizeWarningLimit: 4000,
    ...(mode === 'single' ? { outDir: 'dist-preview', assetsInlineLimit: 100_000_000, cssCodeSplit: false } : {}),
  },
}))
