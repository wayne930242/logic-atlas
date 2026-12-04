import react from '@vitejs/plugin-react'
import { defineConfig } from 'vite'
import { buildDefines } from './vite.define.ts'

// `logic-atlas/ground` and `logic-atlas/ground/cases`, built on their own after the causal and modal
// builds, into the same dist/ (not emptied), like vite.lib.modal.config.ts: the shared source modules
// (Tex, the segmented control, the locale hooks, arrowheads) are bundled into ground.js, so no causal or
// modal entry changes. The cases entry imports no figure code, so the two share no chunk. Styles go to
// dist/ground.css.
export default defineConfig({
  plugins: [react()],
  define: buildDefines,
  publicDir: false,
  build: {
    outDir: 'dist',
    emptyOutDir: false,
    sourcemap: true,
    lib: {
      entry: {
        ground: 'src/ground/index.ts', 'ground-cases': 'src/ground/cases/index.ts',
        'ground-pairing': 'src/ground/pairing/index.ts', 'ground-pairing-cases': 'src/ground/pairing/cases/index.ts',
        'ground-spacetime': 'src/ground/spacetime/index.ts', 'ground-spacetime-cases': 'src/ground/spacetime/cases/index.ts',
      },
      formats: ['es'],
      cssFileName: 'ground',
    },
    rolldownOptions: {
      external: [/^react(\/.*)?$/, /^react-dom(\/.*)?$/, /^zod(\/.*)?$/, /^katex(\/.*)?$/],
      // Minified (mangled, compressed, no whitespace) to keep the ground entry budgets as the vocabulary grows;
      // PURE annotations stay for host tree shaking. The static-import checks parse minified ESM.
      output: { minify: true, comments: { annotation: true }, chunkFileNames: 'ground-chunks/[name]-[hash].js' },
    },
  },
})
