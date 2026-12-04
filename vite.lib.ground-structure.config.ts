import react from '@vitejs/plugin-react'
import { defineConfig } from 'vite'
import { buildDefines } from './vite.define.ts'

// `logic-atlas/ground/structure` and `logic-atlas/ground/structure/cases` (grounding-structure pictures and
// parthood Hasse diagrams), built on their own after the ground build, into the same dist/ (not emptied):
// the shared source modules (Tex, the locale hooks, arrowheads, relations) are bundled into
// ground-structure.js, so no causal, modal or ground entry changes. The cases entry imports no figure code.
// Styles go to dist/ground-structure.css.
export default defineConfig({
  plugins: [react()],
  define: buildDefines,
  publicDir: false,
  build: {
    outDir: 'dist',
    emptyOutDir: false,
    sourcemap: true,
    lib: {
      entry: { 'ground-structure': 'src/ground/structure/index.ts', 'ground-structure-cases': 'src/ground/structure/cases/index.ts' },
      formats: ['es'],
      cssFileName: 'ground-structure',
    },
    rolldownOptions: {
      external: [/^react(\/.*)?$/, /^react-dom(\/.*)?$/, /^zod(\/.*)?$/, /^katex(\/.*)?$/],
      output: { chunkFileNames: 'ground-structure-chunks/[name]-[hash].js' },
    },
  },
})
