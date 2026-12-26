import assert from 'node:assert/strict'
import { execFileSync, spawnSync } from 'node:child_process'
import { cpSync, mkdirSync, readdirSync, readFileSync, writeFileSync } from 'node:fs'
import { createServer } from 'node:http'
import { createRequire } from 'node:module'
import { homedir } from 'node:os'
import { extname, join } from 'node:path'
import process from 'node:process'
import { pathToFileURL } from 'node:url'

const angular = '22.3.2'
const dependencies = [
  'react@19.3.1',
  'react-dom@19.3.1',
  'svelte@5.60.2',
  '@sveltejs/vite-plugin-svelte@7.3.3',
  'vite@8.3.5',
  'typescript@6.0.3',
  'rxjs@7.8.2',
  'tslib@2.9.1',
  ...['core', 'common', 'compiler', 'compiler-cli', 'platform-browser'].map(name => `@angular/${name}@${angular}`),
  'playwright-core@1.65.2',
  '@axe-core/playwright@4.14.1',
  'style-dictionary@5.8.0',
]

/** `playwright install` deletes every browser it does not know from its folder, so the smoke never uses a shared one. */
const BROWSERS = join(process.env.LOCALAPPDATA ?? process.env.XDG_CACHE_HOME ?? join(homedir(), '.cache'), 'aapm-smoke-browsers')

const htmlDocument = (title, body, script = '') => `<!doctype html><html lang="id"><meta charset="utf-8"><meta name="viewport" content="width=device-width, initial-scale=1"><title>${title}</title><link rel="icon" href="data:,"><body>${body}${script}</body></html>`
const read = filename => readFileSync(filename, 'utf8')
const tscJson = data => JSON.stringify(data, null, 2)
const node = (cwd, args) => execFileSync(process.execPath, args, { cwd, stdio: 'inherit' })

function tree(dir, prefix, assets) {
  for (const item of readdirSync(dir, { withFileTypes: true })) {
    const file = join(dir, item.name)
    const url = `${prefix}/${item.name}`
    if (item.isDirectory())
      tree(file, url, assets)
    else if (item.isFile())
      assets.set(url, readFileSync(file))
  }
}

const types = { '.css': 'text/css', '.js': 'text/javascript', '.svg': 'image/svg+xml', '.woff2': 'font/woff2' }
const contentType = path => types[extname(path)] ?? 'text/html'
const follow = (work, sub, file, content) => writeFileSync(join(work, sub, file), content)

/** The same page for a plain <script> and for a bundler: ribbon, a line of text and an icon, by attribute and from code. */
const wordsPage = `<div style="position:relative;isolation:isolate;min-height:20rem">
<canvas data-aapm-ribbon data-tone="--chart-3" aria-hidden="true"></canvas>
<h1 data-aapm-word="reveal-lines">Produksi telur minggu ini</h1>
<svg viewBox="0 0 24 24" width="24" height="24" fill="none" stroke="currentColor" aria-hidden="true"><path d="M4 7H20M4 12H20M4 17H20"/></svg>
<main id="isi"></main></div>`

function buildStackExamples({ work, packageDir, require }) {
  const examples = join(packageDir, 'examples/universal')
  const stacks = join(work, 'stacks')
  for (const name of ['react', 'svelte', 'angular', 'module'])
    mkdirSync(join(stacks, name, 'src'), { recursive: true })

  cpSync(join(examples, 'App.jsx'), join(stacks, 'react/src/App.jsx'))
  follow(stacks, 'react', 'main.jsx', `import React, { StrictMode } from 'react'
import { createRoot } from 'react-dom/client'
import App from './src/App.jsx'
const root = createRoot(document.getElementById('app'))
root.render(<StrictMode><App /></StrictMode>)
window.unmountExample = () => root.unmount()`)
  follow(stacks, 'react', 'index.html', htmlDocument('AAPM di React', '<div id="app"></div>', '<script type="module" src="./main.jsx"></script>'))

  cpSync(join(examples, 'App.svelte'), join(stacks, 'svelte/src/App.svelte'))
  follow(stacks, 'svelte', 'main.js', `import { mount, unmount } from 'svelte'
import App from './src/App.svelte'
const app = mount(App, { target: document.getElementById('app') })
window.unmountExample = () => unmount(app)`)
  follow(stacks, 'svelte', 'index.html', htmlDocument('AAPM di Svelte', '<div id="app"></div>', '<script type="module" src="./main.js"></script>'))

  cpSync(join(examples, 'aapm-example.component.ts'), join(stacks, 'angular/src/aapm-example.component.ts'))
  follow(stacks, 'angular', 'tsconfig.json', tscJson({
    compilerOptions: {
      target: 'ES2022',
      module: 'ESNext',
      moduleResolution: 'Bundler',
      experimentalDecorators: true,
      rootDir: 'src',
      outDir: 'compiled',
      strict: true,
      skipLibCheck: true,
      types: [],
      noUncheckedSideEffectImports: true,
    },
    angularCompilerOptions: { strictTemplates: true },
    include: ['src/**/*.ts'],
  }))
  const angularDir = join(stacks, 'angular')
  const compiler = join(work, 'node_modules/@angular/compiler-cli')
  const { bin } = JSON.parse(read(join(compiler, 'package.json')))
  node(angularDir, [join(compiler, bin.ngc), '-p', 'tsconfig.json'])
  follow(stacks, 'angular', 'main.js', `import '@angular/compiler'
import { bootstrapApplication } from '@angular/platform-browser'
import '@aapm/theme/tokens'
import '@aapm/theme/web'
import '@aapm/theme/words.css'
import { AapmExample } from './compiled/aapm-example.component.js'
const app = await bootstrapApplication(AapmExample)
window.unmountExample = () => app.destroy()`)
  follow(stacks, 'angular', 'index.html', htmlDocument('AAPM di Angular', '<aapm-example></aapm-example>', '<script type="module" src="./main.js"></script>'))

  follow(stacks, 'module', 'main.js', `import '@aapm/theme/tokens'
import '@aapm/theme/words.css'
import * as AapmWords from '@aapm/theme/words'
window.AapmWords = AapmWords
AapmWords.startAapmWords()`)
  follow(stacks, 'module', 'index.html', htmlDocument('AAPM dengan bundler', wordsPage, '<script type="module" src="./main.js"></script>'))

  // In a process of its own: Windows cannot delete the native bundler of this folder while the smoke itself has it open.
  follow(work, 'stacks', 'build.mjs', `import { svelte } from '@sveltejs/vite-plugin-svelte'
import { build } from 'vite'
for (const name of ['react', 'svelte', 'angular', 'module'])
  await build({ root: name, configFile: false, base: \`/\${name}/\`, plugins: name === 'svelte' ? [svelte()] : [], logLevel: 'warn' })`)
  node(stacks, ['build.mjs'])

  const assets = new Map()
  for (const name of ['react', 'svelte', 'angular', 'module'])
    tree(join(stacks, name, 'dist'), `/${name}`, assets)
  assets.set('/html/index.html', readFileSync(join(examples, 'sign-in.html')))
  assets.set('/html/words.html', htmlDocument('AAPM tanpa bundler', wordsPage, '<script src="./aapm/aapm-words.js"></script>').replace('<body>', '<link rel="stylesheet" href="./aapm/aapm-tokens.css"><link rel="stylesheet" href="./aapm/aapm-words.css"><body>'))
  tree(join(work, 'vendor-aapm'), '/html/aapm', assets)
  const php = spawnSync('php', ['--version'], { encoding: 'utf8' })
  if (php.status === 0) {
    const root = join(stacks, 'php')
    mkdirSync(root)
    const template = join(root, 'index.php')
    cpSync(join(work, 'vendor-aapm'), join(root, 'aapm'), { recursive: true })
    cpSync(join(examples, 'index.php'), template)
    assets.set('/php/index.html', execFileSync('php', [template], { encoding: 'utf8' }))
    tree(join(root, 'aapm'), '/php/aapm', assets)
  }
  else {
    console.log('PHP CLI absent; PHP template smoke skipped')
  }
  assert.ok(require.resolve('@aapm/theme/web-init').includes('aapm-web.js'))
  return assets
}

function serve(assets) {
  const server = createServer((req, res) => {
    const path = req.url?.split('?')[0] ?? ''
    const file = assets.get(path)
    if (!file) {
      res.writeHead(404).end()
      return
    }
    res.writeHead(200, { 'content-type': `${contentType(path)}; charset=utf-8` }).end(file)
  })
  return new Promise(resolve => server.listen(0, '127.0.0.1', () => resolve({ server, origin: `http://127.0.0.1:${server.address().port}` })))
}

async function interactions(page) {
  const tablist = page.getByRole('tablist', { name: /Rincian/ })
  const first = tablist.getByRole('tab', { name: 'Ringkasan' })
  const next = tablist.getByRole('tab', { name: 'Riwayat' })
  await first.press('ArrowRight')
  assert.equal(await first.getAttribute('aria-selected'), 'false')
  assert.equal(await next.getAttribute('aria-selected'), 'true')
  assert.equal(await next.evaluate(el => el === el.ownerDocument.activeElement), true)
  await next.press('Home')
  assert.equal(await first.getAttribute('aria-selected'), 'true')
  const trigger = page.getByRole('button', { name: 'Buka konfirmasi' })
  await trigger.press('Enter')
  const dialog = page.getByRole('dialog', { name: 'Tinjau laporan stok' })
  await dialog.waitFor()
  await page.keyboard.press('Escape')
  await dialog.waitFor({ state: 'hidden' })
  await page.waitForFunction(() => document.activeElement?.textContent?.trim() === 'Buka konfirmasi')
  const metrics = await trigger.evaluate(el => ({ display: getComputedStyle(el).display, height: el.getBoundingClientRect().height }))
  assert.match(metrics.display, /^(?:inline-)?flex$/)
  assert.ok(metrics.height >= 40, 'Button CSS did not apply control size')
}

/** Everything that must stay empty while a page is used. */
function watch(page) {
  const errors = []
  page.on('pageerror', error => errors.push(error.message))
  page.on('console', message => message.type() === 'error' && errors.push(message.text()))
  page.on('response', response => response.status() >= 400 && errors.push(`${response.status()} ${response.url()}`))
  return errors
}

/** The one word of a framework example: it answers the pointer once, and no longer after the component is gone. */
async function checkWord(page, selector) {
  await page.evaluate((selector) => {
    window.answersPointer = async (el) => {
      el.removeAttribute('style')
      el.querySelectorAll('.mw-wave').forEach(wave => wave.remove())
      for (const type of ['pointerenter', 'pointermove', 'pointerdown'])
        el.dispatchEvent(new PointerEvent(type, { bubbles: true, clientX: 9, clientY: 9 }))
      const waves = el.querySelectorAll('.mw-wave').length
      await new Promise(resolve => requestAnimationFrame(() => requestAnimationFrame(resolve)))
      return waves + (el.getAttribute('style') ? 1 : 0)
    }
    window.wordElement = document.querySelector(selector)
  }, selector)
  await page.mouse.move(1, 1) // off the element: the browser's own resting pointer would leave it in the middle of the check
  assert.equal(await page.evaluate(() => window.answersPointer(window.wordElement)), 1, `${selector} answers the pointer once`)
  await page.evaluate(() => window.unmountExample())
  await page.waitForFunction(() => !window.wordElement.isConnected)
  assert.equal(await page.evaluate(() => window.answersPointer(window.wordElement)), 0, `${selector} is cleaned up on unmount`)
}

async function checkWords(browser, url, reducedMotion) {
  const context = await browser.newContext({ reducedMotion })
  const page = await context.newPage()
  const errors = watch(page)
  const engine = []
  page.on('request', request => request.url().includes('words-anime') && engine.push(request.url()))
  await page.addInitScript(() => {
    window.movedLines = 0
    const { animate } = Element.prototype
    Element.prototype.animate = function (...args) {
      if (this.parentElement?.closest('h1'))
        window.movedLines++
      return animate.apply(this, args)
    }
  })
  await page.goto(url)
  const calm = reducedMotion === 'reduce'
  await page.waitForFunction(() => document.querySelector('canvas').dataset.ribbon)
  assert.match(await page.locator('canvas').getAttribute('data-ribbon'), calm ? /^(?:still|none)$/ : /^(?:moving|resting|still|none)$/)
  // The title moves by its attribute and is plain text again afterwards; under reduced motion it only stands there.
  if (!calm)
    await page.waitForFunction(() => window.movedLines > 0)
  await page.waitForFunction(() => {
    const title = document.querySelector('h1')
    return title.innerHTML === 'Produksi telur minggu ini' && getComputedStyle(title).visibility === 'visible' && getComputedStyle(title).opacity === '1'
  })

  const seen = await page.evaluate(async () => {
    const { GLYPHS, morphPath, startAapmWords } = window.AapmWords
    const path = document.querySelector('svg path')
    const shapes = new Set()
    const drawn = new MutationObserver(() => shapes.add(path.getAttribute('d')))
    drawn.observe(path, { attributes: true })
    await morphPath(path, GLYPHS.check)
    drawn.disconnect()

    const waves = async (html) => {
      if (html)
        document.querySelector('#isi').innerHTML = html
      await new Promise(resolve => setTimeout(resolve))
      const button = document.querySelector('#isi button')
      button.querySelectorAll('.mw-wave').forEach(wave => wave.remove())
      button.dispatchEvent(new PointerEvent('pointerdown', { bubbles: true }))
      return button.querySelectorAll('.mw-wave').length
    }
    const swapped = await waves('<button type="button" data-aapm-word="ripple">Simpan</button>')
    // A word of the third set comes from its own file or chunk, wherever this stack put that.
    document.querySelector('#isi').innerHTML = '<ul data-aapm-word="tree"><li><div aria-expanded="false">Blok A</div><ul><li><div>Kandang 1</div></li></ul></li></ul>'
    for (let tries = 0; tries < 100 && !document.querySelector('[role="treeitem"]'); tries++)
      await new Promise(resolve => setTimeout(resolve, 50))
    const fetched = document.querySelectorAll('[role="treeitem"]').length
    document.querySelector('#isi').innerHTML = '<button type="button" data-aapm-word="ripple">Simpan</button>'
    await new Promise(resolve => setTimeout(resolve))
    startAapmWords()()
    return { fetched, moved: window.movedLines, final: path.getAttribute('d') === GLYPHS.check, shapes: shapes.size, swapped, stopped: await waves() }
  })
  assert.equal(seen.moved > 0, !calm, 'Lines move, or stand still under reduced motion')
  assert.ok(seen.final, 'A morph ends on the exact path')
  assert.ok(calm ? seen.shapes <= 1 : seen.shapes > 2, 'A morph passes through other shapes, or jumps under reduced motion')
  assert.deepEqual([seen.swapped, seen.stopped], [calm ? 0 : 1, 0], 'A swapped-in word works once, and not after stop()')
  assert.ok(seen.fetched >= 1, 'A word of the third set is fetched when the page uses it')
  assert.equal(new Set(engine).size, calm ? 0 : 1, 'anime.js loads on first use only')
  assert.deepEqual(errors, [])
  await context.close()
}

/** The sign-in example, as Blade or CodeIgniter would serve it. */
async function checkSignIn(browser, url, AxeBuilder) {
  for (const webgl of [true, false]) {
    for (const [width, theme] of [[320, 'light'], [320, 'dark'], [1440, 'light'], [1440, 'dark']]) {
      const context = await browser.newContext({ viewport: { width, height: 850 } })
      const page = await context.newPage()
      const errors = watch(page)
      if (!webgl)
        await page.addInitScript(() => (HTMLCanvasElement.prototype.getContext = () => null))
      await page.addInitScript(() => addEventListener('submit', event => event.preventDefault())) // on window: after the page has seen it
      await page.goto(url)
      await page.evaluate(theme => (document.documentElement.dataset.theme = theme), theme)
      const canvas = page.locator('canvas')
      const pause = page.locator('[data-aapm-ribbon-pause]')
      const [state, offered] = await page.evaluate(() => [document.querySelector('canvas').dataset.ribbon, !document.querySelector('[data-aapm-ribbon-pause]').hidden])
      assert.ok(webgl ? state : state === 'none', `Ribbon is ${state}`)
      assert.equal(offered, state === 'moving' || state === 'resting', 'The pause button is there when something moves')
      const [scroll, viewport] = await page.evaluate(() => [document.documentElement.scrollWidth, document.documentElement.clientWidth])
      assert.ok(scroll <= viewport, `Sign-in ${width} ${theme} scrolls sideways`)
      assert.equal(await page.getByRole('img', { name: 'AAPM Cloud ERP' }).count(), 1)

      for (const [on, glyph] of [['true', 'play'], ['false', 'pause']]) {
        await pause.evaluate(button => button.click()) // a slow runner may still the ribbon, and with it hide the button
        await page.waitForFunction(([on, glyph]) => {
          const button = document.querySelector('[data-aapm-ribbon-pause]')
          return button.getAttribute('aria-pressed') === on && button.querySelector('path').getAttribute('d') === window.AapmWords.GLYPHS[glyph]
        }, [on, glyph])
      }

      await page.getByLabel('Nama pengguna').fill('pengguna')
      await page.getByLabel('Kata sandi').fill('contoh')
      await page.getByRole('button', { name: 'Masuk' }).press('Enter')
      const sending = page.getByRole('button', { name: 'Memeriksa' })
      await sending.waitFor()
      assert.equal(await sending.getAttribute('aria-busy'), 'true')
      assert.equal(await canvas.getAttribute('data-busy'), '')
      await page.waitForFunction(() => document.querySelector('form button').getAnimations({ subtree: true }).every(animation => animation.playState === 'finished'))
      const { violations } = await new AxeBuilder({ page }).withTags(['wcag2a', 'wcag2aa', 'wcag21a', 'wcag21aa']).analyze()
      assert.deepEqual(violations.map(rule => ({ id: rule.id, nodes: rule.nodes.map(item => item.target) })), [], `Sign-in ${width} ${theme} automated accessibility`)
      assert.deepEqual(errors, [])
      await context.close()
    }
  }
  const plain = await browser.newPage({ javaScriptEnabled: false })
  await plain.goto(url)
  assert.equal(await plain.getByRole('button').count(), 1)
  assert.equal(await plain.getByRole('button', { name: 'Masuk', exact: true }).count(), 1)
  await plain.close()
}

async function checkBrowser({ work, assets, require }) {
  const channel = process.env.AAPM_BROWSER_CHANNEL
  if (!channel && process.env.AAPM_INSTALL_BROWSER !== '0') {
    process.env.PLAYWRIGHT_BROWSERS_PATH = BROWSERS // for the install and for playwright-core below
    const root = join(work, 'node_modules/playwright-core')
    const { bin } = JSON.parse(read(join(root, 'package.json')))
    const args = process.env.AAPM_INSTALL_BROWSER === 'with-deps' ? ['--with-deps'] : []
    node(work, [join(root, bin['playwright-core']), 'install', ...args, 'chromium'])
  }
  const { AxeBuilder } = require('@axe-core/playwright')
  const { chromium } = require('playwright-core')
  const browser = await chromium.launch(channel ? { channel } : {})
  const { server, origin } = await serve(assets)
  try {
    const names = [['react', 'React', '.mw-ripple'], ['svelte', 'Svelte', '[data-aapm-show-dialog]'], ['angular', 'Angular', '.mw-spotlight'], ['php', 'PHP']]
    for (const [path, label, word] of names) {
      if (!assets.has(`/${path}/index.html`))
        continue
      const page = await browser.newPage()
      const errors = watch(page)
      // A headless runner may report no mouse; words that follow the pointer attach only where there is one.
      await page.addInitScript(() => {
        const ask = window.matchMedia.bind(window)
        window.matchMedia = query => query.includes('pointer: fine') ? { matches: true } : ask(query)
      })
      await page.goto(`${origin}/${path}/index.html`)
      await page.getByRole('heading', { name: `AAPM di ${label}`, level: 1 }).waitFor()
      await interactions(page)
      if (word)
        await checkWord(page, word)
      assert.deepEqual(errors, [])
      await page.close()
      console.log(`${label}: real consumer styles, keyboard tabs, modal focus and Escape${word ? ', motion word and its cleanup' : ''} passed`)
    }
    for (const path of ['html/words.html', 'module/index.html']) {
      for (const motion of ['no-preference', 'reduce'])
        await checkWords(browser, `${origin}/${path}`, motion)
    }
    console.log('Ribbon and MotionWords: classic script and bundler, lazy anime.js, exact morph, swap and stop, reduced motion passed')
    await checkSignIn(browser, `${origin}/html/index.html`, AxeBuilder)
    console.log('Sign-in example: 320 and 1440px, light and dark, with and without WebGL, busy state, no JS, axe scans passed')
    const local = pathToFileURL(join(work, 'vendor-aapm/web/index.html')).href
    const recipes = require('@aapm/theme/web-recipes')
    const screenshots = process.env.AAPM_SCREENSHOT_DIR
    const widths = [320, 375, 768, 1440]
    for (const width of widths) {
      const context = await browser.newContext({ viewport: { width, height: 850 }, colorScheme: 'light' })
      const page = await context.newPage()
      await page.goto(local)
      const yes = page.getByRole('searchbox', { name: 'Cari komponen' })
      await yes.waitFor()
      assert.equal(await page.locator('[data-recipe]').count(), recipes.length)
      await yes.fill('tidak-mungkin-ditemukan')
      assert.equal(await page.locator('[data-recipe]:visible').count(), 0)
      await yes.press('Escape')
      assert.equal(await page.locator('[data-recipe]:visible').count(), recipes.length)
      if (width === 1440)
        await interactions(page)
      await page.evaluate(() => window.scrollTo(0, 0))
      for (const mode of ['light', 'dark']) {
        if (mode === 'dark')
          await page.getByRole('button', { name: 'Mode gelap' }).click()
        assert.equal(await page.locator('html').getAttribute('data-theme'), mode)
        const [scroll, viewport] = await page.evaluate(() => [document.documentElement.scrollWidth, document.documentElement.clientWidth])
        assert.ok(scroll <= viewport + 1, `${width} ${mode} has horizontal page overflow: ${scroll} > ${viewport}`)
        if (width === 375 || width === 1440) {
          const { violations } = await new AxeBuilder({ page }).withTags(['wcag2a', 'wcag2aa', 'wcag21a', 'wcag21aa']).analyze()
          assert.deepEqual(violations.map(rule => ({ id: rule.id, nodes: rule.nodes.map(item => item.target) })), [], `${width} ${mode} automated accessibility`)
          if (screenshots && mode === (width === 1440 ? 'light' : 'dark'))
            await page.screenshot({ path: join(screenshots, `aapm-web-${width}-${mode}.png`) })
        }
      }
      await context.close()
    }
    const offline = await browser.newPage({ javaScriptEnabled: false })
    await offline.goto(local)
    assert.equal(await offline.locator('[data-aapm-panel]:visible').count(), 3)
    assert.equal(await offline.locator('[data-aapm-show-dialog]:visible').count(), 0)
    await offline.locator('.aapm-web-summary').press('Enter')
    assert.equal(await offline.locator('.aapm-web-disclosure').getAttribute('open'), '')
    console.log(`${recipes.length} recipes: offline search and keyboard, no-JS fallback, light/dark 320–1440px, axe scans passed`)
  }
  finally {
    await browser.close()
    await new Promise(resolve => server.close(resolve))
  }
}

export async function smokeWebStacks({ work, archives, npm, vueVersion }) {
  npm(['install', '--save=false', '--package-lock=false', '--ignore-scripts', '--no-audit', '--no-fund', '--prefer-offline', ...dependencies, `vue@${vueVersion}`, ...archives], work)
  const require = createRequire(join(work, 'package.json'))
  const module = name => import(pathToFileURL(require.resolve(name)).href)
  const packageDir = join(work, 'node_modules/@aapm/theme')
  const assets = buildStackExamples({ work, packageDir, require })
  const { default: StyleDictionary } = await module('style-dictionary')
  const sd = new StyleDictionary({ source: [join(work, 'vendor-tokens/aapm-design-tokens.json').replaceAll('\\', '/')], usesDtcg: true, platforms: { css: { transformGroup: 'css' } } })
  const { allTokens } = await sd.getPlatformTokens('css')
  assert.ok(allTokens.some(token => token.name === 'light-color-primary' && /^#[\da-f]{6}$/i.test(token.$value)))
  console.log(`Style Dictionary transformed ${allTokens.length} DTCG tokens`)
  await checkBrowser({ work, assets, require })
}
