import vue from '@vitejs/plugin-vue'
import assert from 'node:assert/strict'
import { Buffer } from 'node:buffer'
import { execFileSync } from 'node:child_process'
import { constants, copyFileSync, cpSync, existsSync, mkdirSync, mkdtempSync, readdirSync, rmSync, writeFileSync } from 'node:fs'
import { createRequire } from 'node:module'
import { tmpdir } from 'node:os'
import { basename, dirname, join } from 'node:path'
import process from 'node:process'
import { fileURLToPath } from 'node:url'
import { build } from 'vite'

import { smokeWebStacks } from './smoke-web-stacks.mjs'

const ROOT = fileURLToPath(new URL('../', import.meta.url))
const require = createRequire(import.meta.url)
const work = mkdtempSync(join(process.env.AAPM_SMOKE_TMP ?? tmpdir(), 'aapm-consumer-'))
const write = (file, content) => writeFileSync(join(work, file), content)
const json = (file, data) => write(file, `${JSON.stringify(data, null, 2)}\n`)
const node = args => execFileSync(process.execPath, args, { cwd: work, stdio: 'inherit' })

function npm(args, cwd) {
  const options = { cwd, encoding: 'utf8', stdio: ['ignore', 'pipe', 'inherit'] }
  if (process.platform !== 'win32')
    return execFileSync('npm', args, options)

  // npm.cmd needs a shell on Windows. Run the installed CLI with Node instead.
  const cli = join(dirname(process.execPath), 'node_modules', 'npm', 'bin', 'npm-cli.js')
  assert.ok(existsSync(cli), `npm CLI not found next to Node: ${cli}`)
  return execFileSync(process.execPath, [cli, ...args], options)
}

function pack(name) {
  const result = npm(['pack', '--json', '--ignore-scripts', '--pack-destination', work, `./packages/${name}`], ROOT)
  const [{ filename }] = JSON.parse(result)
  const archive = `./${basename(filename)}`
  assert.ok(existsSync(join(work, archive)), `Missing archive: ${archive}`)
  console.log(`Packed ${name}: ${basename(archive)}`)
  return archive
}

function consumerFiles() {
  const examples = join(ROOT, 'src/pages/ui-kit/components/package-docs/examples')
  const files = readdirSync(examples).filter(file => file.endsWith('.vue')).sort()
  assert.ok(files.length, 'No catalog Vue examples to verify')
  const names = files.map((_, i) => `Demo${i}`)
  cpSync(examples, join(work, 'examples'), { recursive: true })
  write('index.html', '<!doctype html><html lang="id"><meta name="viewport" content="width=device-width, initial-scale=1"><title>AAPM consumer</title><link rel="icon" href="data:,"><div id="app"></div><script type="module" src="/main.ts"></script></html>\n')
  write('main.ts', `import { createApp, h } from 'vue'
import '@aapm/theme/tokens'
import '@aapm/theme/web'
import '@aapm/ui-vue/styles.css'
${files.map((file, i) => `import ${names[i]} from './examples/${file}'`).join('\n')}
const demos = [${names.join(', ')}]
createApp({ render: () => h('main', demos.map(Demo => h(Demo))) }).mount('#app')
`)
  const compilerOptions = { strict: true, skipLibCheck: true, noEmit: true, noUncheckedSideEffectImports: true, types: [] }
  json('tsconfig.vue.json', {
    compilerOptions: { ...compilerOptions, module: 'ESNext', moduleResolution: 'Bundler', target: 'ES2022' },
    include: ['main.ts', 'examples/*.vue'],
  })
  json('tsconfig.node.json', {
    compilerOptions: { ...compilerOptions, module: 'NodeNext' },
    include: ['contract.mts', 'contract.cts'],
  })
  write('contract.mts', `import { Button, buttonVariants, type ButtonVariants } from '@aapm/ui-vue'
import { aapmTheme } from '@aapm/theme/js'
import { mountRibbon, type RibbonState, startAapmWords } from '@aapm/theme/words'
import '@aapm/theme/web'
import '@aapm/theme/web-init'
import '@aapm/theme/words.css'
import '@aapm/ui-vue/styles.css'
const size: ButtonVariants['size'] = 'sm'
const button: string = buttonVariants({ size })
const color: string = aapmTheme('dark').primary
// @ts-expect-error an undocumented size must not typecheck
buttonVariants({ size: 'giant' } satisfies ButtonVariants)
const states: RibbonState[] = []
const ribbon = (canvas: HTMLCanvasElement): () => void => mountRibbon(canvas, { tone: '--chart-3', onState: state => states.push(state) }).stop
const stop: () => void = startAapmWords()
void [Button, button, color, ribbon, stop]
`)
  write('contract.cts', `import theme = require('@aapm/theme/js')
const color: string = theme.aapmTheme('light').primary
void color
`)
  write('runtime.mjs', `import assert from 'node:assert/strict'
import { readFileSync } from 'node:fs'
import { createRequire } from 'node:module'
import { createSSRApp, h } from 'vue'
import { renderToString } from 'vue/server-renderer'
import { Button, buttonVariants } from '@aapm/ui-vue'
import { aapm, aapmTheme } from '@aapm/theme/js'
import '@aapm/theme/web-init'
import { GLYPHS, morph, startAapmWords } from '@aapm/theme/words'
import native from '@aapm/theme/native-tokens' with { type: 'json' }
import dtcg from '@aapm/theme/design-tokens' with { type: 'json' }
import recipes from '@aapm/theme/web-recipes' with { type: 'json' }

const html = await renderToString(createSSRApp({ render: () => h(Button, { type: 'button' }, () => 'AAPM') }))
assert.match(html.replace(/<!--.*?-->/g, ''), /<button\\b[^>]*data-slot="button"[^>]*>AAPM<\\/button>/)
assert.match(buttonVariants({ variant: 'outline' }), /\\bborder\\b/)
assert.equal(aapmTheme('light').primary, aapm.colors.light.primary)
assert.notEqual(aapmTheme('dark').background, aapmTheme('light').background)
assert.equal(morph(GLYPHS.play, GLYPHS.pause)(1), GLYPHS.pause)
startAapmWords()()
const require = createRequire(import.meta.url)
assert.deepEqual(require('@aapm/theme/js').aapm, aapm)
assert.equal(native.colors.dark.primary, aapmTheme('dark').primary)
assert.equal(dtcg.light.color.primary.$value.colorSpace, 'srgb')
const asset = name => readFileSync(new URL(import.meta.resolve(name)), 'utf8')
assert.match(asset('@aapm/theme/web'), /\\.aapm-web-button/)
assert.match(asset('@aapm/theme/tokens'), /--primary:/)
assert.match(asset('@aapm/theme/bootstrap'), /--bs-primary:/)
assert.match(asset('@aapm/theme/json'), /"\\$value"/)
assert.ok(recipes.length > 0)
for (const { id } of recipes) {
  const snippet = asset('@aapm/theme/web-examples/' + id + '.html').trim()
  assert.ok(snippet.length > 0)
  assert.ok(asset('@aapm/theme/web-examples/index.html').includes(snippet), id)
}
console.log('Node ESM/CJS, Vue SSR, and ' + recipes.length + ' packed HTML recipes passed')
`)
  return files.length
}

/** A folder that cannot be deleted (a virus scanner still reads it) must neither fail a good run nor hide a real error. */
function cleanUp() {
  try {
    rmSync(work, { recursive: true, force: true, maxRetries: 10, retryDelay: 300 })
  }
  catch (error) {
    console.warn(`Could not delete ${work}: ${error.message}`)
  }
}

try {
  const archives = ['aapm-theme', 'aapm-ui-vue'].map(pack)
  const vueVersion = require('vue/package.json').version
  json('package.json', { name: 'aapm-external-consumer', private: true, type: 'module' })
  npm(['install', '--save=false', '--package-lock=false', '--ignore-scripts', '--no-audit', '--no-fund', '--prefer-offline', `vue@${vueVersion}`, ...archives], work)
  assert.ok(!existsSync(join(work, 'node_modules', 'tailwindcss')), 'Consumer should not need Tailwind')
  npm(['exec', '--offline', '--', 'aapm-kit', 'web', 'vendor-aapm'], work)
  npm(['exec', '--offline', '--', 'aapm-kit', 'tokens', 'vendor-tokens'], work)
  assert.ok(existsSync(join(work, 'vendor-aapm/web/index.html')), 'Installed bin did not copy the offline catalog')
  assert.ok(existsSync(join(work, 'vendor-tokens/aapm-design-tokens.json')), 'Installed bin did not copy design tokens')
  const demoCount = consumerFiles()
  node(['runtime.mjs'])
  node([require.resolve('typescript/bin/tsc'), '-p', 'tsconfig.node.json'])
  node([require.resolve('vue-tsc/bin/vue-tsc.js'), '-p', 'tsconfig.vue.json'])
  const result = await build({ root: work, configFile: false, plugins: [vue()], logLevel: 'warn' })
  const css = (Array.isArray(result) ? result : [result])
    .flatMap(item => 'output' in item ? item.output : [])
    .filter(item => item.type === 'asset' && item.fileName.endsWith('.css'))
    .map(item => typeof item.source === 'string' ? item.source : Buffer.from(item.source).toString('utf8'))
    .join('\n')
  assert.match(css, /\.aapm-web-button/)
  assert.match(css, /\.bg-primary/)
  console.log(`Consumer Vue production build + types passed (${demoCount} catalog examples, no Tailwind or app aliases)`)
  if (process.argv.includes('--stacks'))
    await smokeWebStacks({ work, archives, npm, vueVersion })
  const artifacts = process.env.AAPM_ARTIFACT_DIR
  if (artifacts) {
    mkdirSync(artifacts)
    for (const archive of archives)
      copyFileSync(join(work, archive), join(artifacts, basename(archive)), constants.COPYFILE_EXCL)
    cpSync(join(work, 'vendor-aapm'), join(artifacts, 'web-kit'), { recursive: true })
    cpSync(join(work, 'vendor-tokens'), join(artifacts, 'tokens'), { recursive: true })
    console.log(`Release files: ${artifacts}`)
  }
}
finally {
  if (process.env.AAPM_SMOKE_KEEP === '1')
    console.log(`Consumer fixture and tarballs: ${work}`)
  else
    cleanUp()
}
