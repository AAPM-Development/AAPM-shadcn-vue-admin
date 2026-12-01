// A Tailwind CSS 3 project (React 18 + Vite, Laravel Mix, Capacitor www) using @aapm/theme.
// In a real project: presets: [require('@aapm/theme/tailwind-preset')]
const path = require('node:path')

module.exports = {
  presets: [require('../../dist/tailwind-preset.cjs')],
  content: [path.join(__dirname, 'index.html')],
}
