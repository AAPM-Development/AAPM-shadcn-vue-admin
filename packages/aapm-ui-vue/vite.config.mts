import tailwindcss from '@tailwindcss/vite'
import vue from '@vitejs/plugin-vue'
import { fileURLToPath } from 'node:url'
import { defineConfig } from 'vite'

import manifest from './package.json' with { type: 'json' }

const packageRoot = fileURLToPath(new URL('.', import.meta.url))

export default defineConfig({
  root: packageRoot,
  publicDir: false,
  plugins: [vue(), tailwindcss()],
  resolve: {
    alias: { '@': fileURLToPath(new URL('../../src', import.meta.url)) },
  },
  build: {
    lib: {
      entry: fileURLToPath(new URL('./src/entry.ts', import.meta.url)),
      formats: ['es'],
      fileName: () => 'index.js',
      cssFileName: 'styles',
    },
    rolldownOptions: {
      external: [
        ...Object.keys(manifest.dependencies),
        ...Object.keys(manifest.peerDependencies),
      ],
    },
  },
})
