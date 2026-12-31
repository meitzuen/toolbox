import { defineConfig } from 'vite'
import react from '@vitejs/plugin-react'

// Standalone build of the UI demos: npx vite build demo [--mode round2]
export default defineConfig(({ mode }) => ({
  base: './',
  plugins: [react()],
  build: {
    outDir: mode === 'round2' ? 'dist/round2' : 'dist/round1',
    emptyOutDir: true,
    // One script and one stylesheet, so the demo is easy to publish anywhere.
    rolldownOptions: { output: { codeSplitting: false, entryFileNames: 'app.js', assetFileNames: 'app[extname]' } },
  },
}))
