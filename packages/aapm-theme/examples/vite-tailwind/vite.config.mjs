import tailwindcss from '@tailwindcss/vite'
import { defineConfig } from 'vite'

// A plain Vite project (no Vue) using @aapm/theme through Tailwind 4.
export default defineConfig({
  root: import.meta.dirname,
  plugins: [tailwindcss()],
  build: { outDir: 'dist', emptyOutDir: true },
})
