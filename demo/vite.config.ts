import { defineConfig } from 'vite'
import react from '@vitejs/plugin-react'

// Standalone build of the UI demos: npx vite build demo
export default defineConfig({
  base: './',
  plugins: [react()],
  build: {
    outDir: 'dist',
    emptyOutDir: true,
    // One script and one stylesheet, so the demo is easy to publish anywhere.
    rolldownOptions: { output: { codeSplitting: false, entryFileNames: 'app.js', assetFileNames: 'app[extname]' } },
  },
})
