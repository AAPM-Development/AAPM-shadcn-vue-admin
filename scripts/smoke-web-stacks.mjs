import assert from 'node:assert/strict'
import { execFileSync, spawnSync } from 'node:child_process'
import { cpSync, mkdirSync, readdirSync, readFileSync, writeFileSync } from 'node:fs'
import { createServer } from 'node:http'
import { createRequire } from 'node:module'
import { homedir } from 'node:os'
import { join } from 'node:path'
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

const contentType = path => path.endsWith('.css') ? 'text/css' : path.endsWith('.js') ? 'text/javascript' : 'text/html'
const follow = (work, sub, file, content) => writeFileSync(join(work, sub, file), content)

function buildStackExamples({ work, packageDir, require }) {
  const examples = join(packageDir, 'examples/universal')
  const stacks = join(work, 'stacks')
  for (const name of ['react', 'svelte', 'angular'])
    mkdirSync(join(stacks, name, 'src'), { recursive: true })

  cpSync(join(examples, 'App.jsx'), join(stacks, 'react/src/App.jsx'))
  follow(stacks, 'react', 'main.jsx', `import React from 'react'
import { createRoot } from 'react-dom/client'
import App from './src/App.jsx'
createRoot(document.getElementById('app')).render(<App />)`)
  follow(stacks, 'react', 'index.html', htmlDocument('AAPM di React', '<div id="app"></div>', '<script type="module" src="./main.jsx"></script>'))

  cpSync(join(examples, 'App.svelte'), join(stacks, 'svelte/src/App.svelte'))
  follow(stacks, 'svelte', 'main.js', `import { mount } from 'svelte'
import App from './src/App.svelte'
mount(App, { target: document.getElementById('app') })`)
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
import { AapmExample } from './compiled/aapm-example.component.js'
await bootstrapApplication(AapmExample)`)
  follow(stacks, 'angular', 'index.html', htmlDocument('AAPM di Angular', '<aapm-example></aapm-example>', '<script type="module" src="./main.js"></script>'))

  // In a process of its own: Windows cannot delete the native bundler of this folder while the smoke itself has it open.
  follow(work, 'stacks', 'build.mjs', `import { svelte } from '@sveltejs/vite-plugin-svelte'
import { build } from 'vite'
for (const name of ['react', 'svelte', 'angular'])
  await build({ root: name, configFile: false, base: \`/\${name}/\`, plugins: name === 'svelte' ? [svelte()] : [], logLevel: 'warn' })`)
  node(stacks, ['build.mjs'])

  const assets = new Map()
  for (const name of ['react', 'svelte', 'angular'])
    tree(join(stacks, name, 'dist'), `/${name}`, assets)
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
    const names = [['react', 'React'], ['svelte', 'Svelte'], ['angular', 'Angular'], ['php', 'PHP']]
    for (const [path, label] of names) {
      if (!assets.has(`/${path}/index.html`))
        continue
      const page = await browser.newPage()
      const errors = []
      page.on('pageerror', error => errors.push(error.message))
      page.on('response', (response) => {
        if (response.status() >= 400)
          errors.push(`${response.status()} ${response.url()}`)
      })
      await page.goto(`${origin}/${path}/index.html`)
      await page.getByRole('heading', { name: `AAPM di ${label}`, level: 1 }).waitFor()
      await interactions(page)
      assert.deepEqual(errors, [])
      await page.close()
      console.log(`${label}: real consumer styles, keyboard tabs, modal focus and Escape passed`)
    }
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
