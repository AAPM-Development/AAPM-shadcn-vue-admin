/**
 * packages/aapm-theme/dist/native: the theme for apps that do not render HTML. Every value comes from the sources the
 * web uses (tokens, motion-words/*.json, the outlines and the spring solver); each platform gets them in its own
 * language and units. The kits in packages/aapm-theme/src/native are ordinary source files and are copied as they are.
 */
import { readdirSync, readFileSync } from 'node:fs'
import { join } from 'node:path'

import { compose } from './native/compose.mjs'
import { flutter } from './native/flutter.mjs'
import { reactNative } from './native/react-native.mjs'
import { swiftui } from './native/swiftui.mjs'
import { wpf } from './native/wpf.mjs'
import { parseLength } from './theme-values.mjs'

const PLATFORMS = { compose, flutter, 'react-native': reactNative, swiftui, wpf }

/** Sizes in px (= dp, pt) of the text steps, from the app's `@theme` and Tailwind's own scale. */
function typeScale(css) {
  const px = (name) => {
    const value = new RegExp(String.raw`--text-${name}:\s*([^;]+);`).exec(css)?.[1]
    if (!value)
      throw new Error(`no --text-${name}`)
    return parseLength(value)
  }
  return Object.fromEntries(['micro', 'xs', 'sm', 'base', 'lg', 'xl', 'page', 'page-lg'].map((name) => {
    const size = px(name)
    const line = px(`${name}--line-height`)
    // Tailwind writes the line height as a ratio of the size, the app as a length.
    return [name === 'page-lg' ? 'pageLg' : name, { size, line: Math.round(line < 4 ? line * size : line) }]
  }))
}

export async function buildNative({ root, read, model, banner }) {
  const { runnerImport } = await import('vite')
  const load = async rel => (await runnerImport(join(root, rel), { configFile: false, root, logLevel: 'error' })).module
  const words = 'src/components/aapm/motion/words'
  const [{ springLinear, springDuration }, { parsePath }, { GLYPHS, SHAPES }, { WAIT_MARK }] = await Promise.all(
    [`${words}/spring.ts`, `${words}/shape.ts`, `${words}/glyphs.ts`, 'src/components/aapm/kit/wait-mark.ts'].map(load),
  )
  const spec = {
    ...model,
    type: typeScale(`${read('src/assets/index.css')}\n${read('node_modules/tailwindcss/theme.css')}`),
    motion: JSON.parse(read('packages/aapm-theme/src/motion-words/motion.json')),
    kit: JSON.parse(read('packages/aapm-theme/src/motion-words/kit.json')),
    glyphs: GLYPHS,
    shapes: SHAPES,
    mark: WAIT_MARK,
  }
  const tools = { banner, read, parsePath, springLinear, springDuration }

  const source = join(root, 'packages/aapm-theme/src/native')
  const files = {}
  for (const entry of readdirSync(source, { recursive: true, withFileTypes: true })) {
    if (entry.isFile()) {
      const rel = join(entry.parentPath, entry.name).slice(source.length + 1).replaceAll('\\', '/')
      files[`native/${rel}`] = rel.endsWith('.webp') ? readFileSync(join(source, rel)) : read(`packages/aapm-theme/src/native/${rel}`)
    }
  }
  for (const [name, generate] of Object.entries(PLATFORMS)) {
    for (const [file, body] of Object.entries(generate(spec, tools)))
      files[`native/${name}/${file}`] = body
  }
  return files
}
