// @vitest-environment happy-dom

import { execFileSync } from 'node:child_process'
import { readFileSync } from 'node:fs'
import { join } from 'node:path'
import { pathToFileURL } from 'node:url'
import { gzipSync } from 'node:zlib'
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'

import { WORDS } from '@/components/aapm/motion/words/catalog'

import type * as Declared from '../../../packages/aapm-theme/src/runtime/aapm-words'

import { loadMoreWords, MORE_WORDS } from '../../../packages/aapm-theme/src/runtime/word-attributes'
import * as words from '../../../packages/aapm-theme/src/runtime/words'

const pkg = join(process.cwd(), 'packages/aapm-theme')
const dist = (file: string) => readFileSync(join(pkg, 'dist', file), 'utf8')
/** The build fails here when a hand-written type no longer fits its word. */
const typed: typeof Declared = words

describe('@aapm/theme/words bundle', () => {
  it('declares exactly what it exports', () => {
    const names = [...readFileSync(join(pkg, 'src/runtime/aapm-words.d.ts'), 'utf8').matchAll(/^export declare (?:const|function) (\w+)/gm)].map(m => m[1])
    expect(names.sort()).toEqual(Object.keys(typed).sort())
  })

  it('imports on a server without touching the page', () => {
    const url = pathToFileURL(join(pkg, 'dist/aapm-words.mjs')).href
    const run = execFileSync(process.execPath, ['--input-type=module', '-e', `
      const words = await import(${JSON.stringify(url)})
      words.startAapmWords()()
      console.log(Object.keys(words).sort().join())
    `], { encoding: 'utf8' })
    expect(run.trim()).toBe(Object.keys(words).sort().join())
  })

  it('stays small: anime.js is a file of its own beside the module and beside the classic script', () => {
    for (const [file, type] of [['aapm-words.mjs', 'mjs'], ['aapm-words.js', 'js']] as const) {
      const parts = ['anime', 'more'].map(part => `./aapm-words-${part}.${type}`)
      expect(dist(file).match(/import\([^)]*\)/g)?.map(call => call.slice(8, -2)).sort(), file).toEqual(parts)
      parts.forEach(part => expect(dist(part), part).not.toMatch(/\bimport\s*[({"']/))
    }
    // The classic script carries the ribbon and the first two sets and fetches the third when a page uses one of its
    // words. A bundler ships only what a page imports.
    expect(gzipSync(dist('aapm-words.js')).length).toBeLessThan(28_000)
    expect(gzipSync(dist('aapm-words-more.js')).length).toBeLessThan(68_000)
  })

  it('styles the words without touching the rest of the page', () => {
    const css = dist('aapm-words.css')
    expect(css).toContain('[data-aapm-ribbon] {')
    expect(css).not.toMatch(/@(?:apply|import|tailwind|theme|utility)\b|:root|^\s*(?:body|html|\*)\s*[{,]/m)
  })
})

describe('the third set by attribute', () => {
  const page: Record<string, string> = {
    'live-time': '<time datetime="2026-10-12T08:30:00Z">12 Okt</time>',
    'compare': '<div><img data-mw-before alt=""><img data-mw-after alt=""><span data-mw-handle></span></div>',
    'lens': '<img src="/foto.png" alt="Kandang">',
    'details': '<details><summary>Kapan?</summary><p>Pagi.</p></details>',
    'nudge': '<dialog><button>Ya</button></dialog>',
    'sort-rows': '<table><thead><tr><th data-mw-sort><button>Nama</button></th></tr></thead><tbody><tr><td>B</td></tr><tr><td>A</td></tr></tbody></table>',
    'col-resize': '<table><thead><tr><th>A</th><th>B</th></tr></thead><tbody><tr><td>1</td><td>2</td></tr></tbody></table>',
    'row-expand': '<table><tbody><tr><td><button data-mw-expand>Buka</button></td></tr><tr data-mw-detail hidden><td><div><div>Isi</div></div></td></tr></tbody></table>',
    'tree': '<ul><li><div aria-expanded="true">A</div><ul><li><div>B</div></li></ul></li></ul>',
    'rating': '<fieldset><label><input type="radio" name="n" value="1"><svg></svg></label><label><input type="radio" name="n" value="2" checked><svg></svg></label></fieldset>',
    'tag-input': '<div data-tags="Jagung | Dedak"><input></div>',
    'placeholder-type': '<input placeholder="Cari" data-examples="faktur | kandang">',
    'char-limit': '<textarea maxlength="40">Halo</textarea>',
    'auto-grow': '<textarea>Halo</textarea>',
    'clearable': '<input value="B">',
    'scrub-number': '<label for="pakan">Pakan</label>',
    'peek-password': '<button data-for="#sandi"></button>',
    'conditional': '<div data-for="#kirim"><input name="alamat"></div>',
    'check-mixed': '<input type="checkbox" data-for=".baris">',
    'first-error': '<form><div data-mw-errors></div><input required></form>',
    'carousel': '<div><div data-mw-track><i></i><i></i></div></div>',
    'kanban': '<div><div data-mw-list aria-label="A"><b data-mw-card>1</b></div><div data-mw-list aria-label="B"></div></div>',
    'resize-panels': '<hr>',
    'flip-card': '<div><div data-mw-face="front"><button data-mw-flip>Balik</button></div><div data-mw-face="back"><button data-mw-flip>Balik</button></div></div>',
    'fab-menu': '<div><button data-mw-dial>Tambah</button><button data-mw-dial-item>Panen</button></div>',
    'jump-to': '<nav><a href="#bab">Bab</a></nav>',
    'tab-bar': '<nav><a href="/a" aria-current="page"><svg></svg>A</a><a href="/b"><svg></svg>B</a></nav>',
    'tab-overflow': '<div role="tablist"><button role="tab" aria-selected="true">A</button><button role="tab">B</button></div>',
    'scroll-steps': '<div><div data-mw-step-pin><img data-mw-step-layer alt=""></div><div data-mw-step-item>1</div></div>',
    'large-title': '<header><div data-mw-title-bar><span data-mw-title-small>A</span></div><p data-mw-title-big>A</p></header>',
    'legend-toggle': '<div><i data-mw-series="a"></i><button data-mw-for="a">A</button></div>',
    'wheel-picker': '<ul><li>06.00</li><li>07.00</li></ul>',
    'drag-select': '<div><i data-mw-item>1</i><i data-mw-item>2</i></div>',
  }
  const around = '<input id="sandi" type="password"><input id="kirim" type="checkbox"><input id="pakan" type="number"><input class="baris" type="checkbox" checked><input class="baris" type="checkbox"><section id="bab"></section>'

  afterEach(() => document.body.replaceChildren())

  it('knows the name of every word it can fetch', async () => {
    const { ATTRIBUTES } = await loadMoreWords()
    expect(Object.keys(ATTRIBUTES)).toEqual(MORE_WORDS)
    expect(MORE_WORDS.filter(id => !WORDS.some(word => word.id === id))).toEqual([])
  })

  it.each(MORE_WORDS)('%s takes back everything it wrote on the page', async (word) => {
    const { ATTRIBUTES } = await loadMoreWords()
    document.body.innerHTML = `<main>${page[word] ?? '<div><button>Satu</button><button>Dua</button></div>'}${around}</main>`
    const before = document.body.innerHTML
    const el = document.querySelector('main')!.firstElementChild as HTMLElement
    const stop = ATTRIBUTES[word]!(el)
    stop()
    await new Promise(resolve => setTimeout(resolve))
    expect(document.body.innerHTML).toBe(before)
    // A second start and stop finds the page as the first one did.
    ATTRIBUTES[word]!(el)()
    await new Promise(resolve => setTimeout(resolve))
    expect(document.body.innerHTML).toBe(before)
  })

  it('fetches a word when the page uses it, and lets go of it with the element', async () => {
    document.body.innerHTML = '<form><input id="s" data-aapm-word="clearable" value="Kandang B"></form>'
    const stop = words.startAapmWords()
    await vi.waitFor(() => expect(document.querySelector('button')?.getAttribute('aria-label')).toBe('Kosongkan'))
    stop()
    expect(document.querySelector('button')).toBeNull()
  })
})

describe('ribbon and words by attribute', () => {
  const $ = <T extends HTMLElement>(selector: string) => document.querySelector<T>(selector)!
  const settle = () => vi.advanceTimersByTimeAsync(0)
  /** How many mounts answer one touch. */
  function waves(button: HTMLElement) {
    button.querySelectorAll('.mw-wave').forEach(wave => wave.remove())
    button.dispatchEvent(new PointerEvent('pointerdown', { bubbles: true }))
    return button.querySelectorAll('.mw-wave').length
  }
  function send(form: HTMLFormElement, submitter: HTMLElement | null = null) {
    const event = new Event('submit', { bubbles: true, cancelable: true })
    form.dispatchEvent(Object.assign(event, { submitter }))
  }
  const signIn = `
    <div id="page">
      <canvas data-aapm-ribbon></canvas>
      <form id="masuk"><button data-aapm-word="morph-button"><span data-state-for="idle">Masuk</span><span data-state-for="busy" hidden>Memeriksa</span></button></form>
      <button type="button" data-aapm-ribbon-pause hidden><svg><path d="${words.GLYPHS.pause}" /></svg></button>
    </div>
    <form id="cari"></form>`

  let stop = () => {}
  beforeEach(() => {
    vi.useFakeTimers()
    vi.spyOn(HTMLCanvasElement.prototype, 'getContext').mockReturnValue(null)
  })
  afterEach(() => {
    stop()
    document.body.replaceChildren()
    vi.restoreAllMocks()
    vi.useRealTimers()
  })

  it('mounts once, however often it is started', () => {
    document.body.innerHTML = '<button data-aapm-word="ripple">Simpan</button>'
    stop = words.startAapmWords()
    expect(words.startAapmWords()).toBe(stop)
    expect(waves($('button'))).toBe(1)
  })

  it('mounts what a swap brings in, cleans up what it takes out, and leaves alone what only moves', async () => {
    document.body.innerHTML = '<main><button data-aapm-word="ripple">Lama</button></main><aside></aside>'
    stop = words.startAapmWords()
    const old = $('button')
    $('aside').append(old)
    await settle()
    expect(waves(old)).toBe(1)
    await settle()
    document.body.innerHTML = '<main><section><button data-aapm-word="ripple">Baru</button></section></main>'
    await settle()
    expect(waves($('button'))).toBe(1)
    expect(waves(old)).toBe(0)
  })

  it('follows the attribute itself, and lets go of everything on stop', async () => {
    document.body.innerHTML = '<button>Simpan</button>'
    stop = words.startAapmWords()
    const button = $('button')
    button.dataset.aapmWord = 'magnetic ripple'
    await settle()
    expect(waves(button)).toBe(1)
    await settle()
    delete button.dataset.aapmWord
    await settle()
    expect(waves(button)).toBe(0)
    button.dataset.aapmWord = 'ripple'
    await settle()
    stop()
    expect(waves(button)).toBe(0)
    expect(words.startAapmWords()).not.toBe(stop)
    expect(waves(button)).toBe(1)
    words.startAapmWords()()
  })

  it('shows the wait while a form of the ribbon page is sent, and gives up when no page comes', async () => {
    document.body.innerHTML = signIn
    stop = words.startAapmWords()
    const canvas = $('canvas')
    const button = $<HTMLButtonElement>('#masuk button')
    expect(canvas.dataset.ribbon).toBe('none')
    send($('#cari'))
    expect(canvas.hasAttribute('data-busy')).toBe(false)

    send($('#masuk'), button)
    await settle()
    expect(canvas.hasAttribute('data-busy')).toBe(true)
    expect(button.dataset.state).toBe('busy')
    expect($('[data-state-for="busy"]').hidden).toBe(false)
    const again = new MouseEvent('click', { bubbles: true, cancelable: true })
    button.dispatchEvent(again)
    expect(again.defaultPrevented).toBe(true)

    await vi.advanceTimersByTimeAsync(20_000)
    expect(canvas.hasAttribute('data-busy')).toBe(false)
    expect(button.dataset.state).toBe('idle')
  })

  it('leaves the wait to the page when its own script sends the form', () => {
    document.body.innerHTML = signIn
    stop = words.startAapmWords()
    $('#masuk').addEventListener('submit', event => event.preventDefault())
    send($('#masuk'), $('#masuk button'))
    expect($('canvas').hasAttribute('data-busy')).toBe(false)
  })

  it('offers the pause button only when there is something to pause', async () => {
    document.body.innerHTML = signIn
    stop = words.startAapmWords()
    const pause = $('[data-aapm-ribbon-pause]')
    expect(pause.hidden).toBe(true)
    pause.click()
    await settle()
    expect($('canvas').hasAttribute('data-paused')).toBe(true)
    expect(pause.getAttribute('aria-pressed')).toBe('true')
  })

  it('stands at the end at once in Safari, where a leaving page moves no more', () => {
    document.body.innerHTML = signIn
    stop = words.startAapmWords()
    const button = $<HTMLButtonElement>('#masuk button')
    const animation = (endTime: number) => ({ effect: { getComputedTiming: () => ({ endTime }) }, finish: vi.fn() })
    const [label, spinner] = [animation(200), animation(Infinity)]
    button.getAnimations = vi.fn(() => [label, spinner] as unknown as Animation[])
    const vendor = vi.spyOn(navigator, 'vendor', 'get').mockReturnValue('Google Inc.')
    send($('#masuk'), button)
    expect(label.finish).not.toHaveBeenCalled()
    delete button.dataset.state
    vendor.mockReturnValue('Apple Computer, Inc.')
    send($('#masuk'), button)
    expect(label.finish).toHaveBeenCalled()
    expect(spinner.finish).not.toHaveBeenCalled()
  })

  it('lets a held button tell the page, and sends its form unless the page says no', () => {
    document.body.innerHTML = '<form><button data-aapm-word="hold" data-ms="300">Hapus</button></form>'
    stop = words.startAapmWords()
    const button = $<HTMLButtonElement>('button')
    const sent = vi.fn((event: Event) => event.preventDefault())
    $('form').addEventListener('submit', sent)
    const hold = () => {
      button.dispatchEvent(new PointerEvent('pointerdown', { bubbles: true }))
      vi.advanceTimersByTime(300)
      button.dispatchEvent(new PointerEvent('pointerup', { bubbles: true }))
      vi.advanceTimersByTime(100)
    }
    button.dispatchEvent(new PointerEvent('pointerdown', { bubbles: true }))
    vi.advanceTimersByTime(200)
    button.dispatchEvent(new PointerEvent('pointerup', { bubbles: true }))
    vi.advanceTimersByTime(400)
    expect(sent).not.toHaveBeenCalled()
    hold()
    expect(sent).toHaveBeenCalledTimes(1)
    document.addEventListener('aapm-confirm', event => event.preventDefault(), { once: true })
    hold()
    expect(sent).toHaveBeenCalledTimes(1)
  })

  it('moves a row with the keyboard and tells the page where it went', async () => {
    document.body.innerHTML = '<ol data-aapm-word="reorder"><li tabindex="0">A</li><li tabindex="0">B</li><li tabindex="0">C</li></ol>'
    stop = words.startAapmWords()
    const moved = vi.fn()
    document.addEventListener('aapm-reorder', event => moved((event as CustomEvent).detail), { once: true })
    const row = $('li')
    for (const key of [' ', 'ArrowDown']) {
      row.dispatchEvent(new KeyboardEvent('keydown', { key, bubbles: true, cancelable: true }))
      await settle()
    }
    expect([...$('ol').children].map(el => el.textContent)).toEqual(['B', 'A', 'C'])
    expect(moved).toHaveBeenCalledExactlyOnceWith({ from: 0, to: 1 })
  })

  it('pops a badge when its figure changes, hands dropped files to the page, and hides a toast whose time is up', async () => {
    document.body.innerHTML = `
      <b data-aapm-word="bump">3</b>
      <label class="mw-drop" data-aapm-word="drop-zone"><input type="file" accept=".pdf"></label>
      <div class="mw-timed" data-aapm-word="timed"><i class="mw-timer" style="--mw-time: 2s"></i></div>`
    const animate = vi.spyOn(Element.prototype, 'animate')
    stop = words.startAapmWords()
    $('b').textContent = '4'
    await settle()
    expect(animate.mock.contexts).toEqual([$('b')])

    const got = vi.fn()
    document.addEventListener('aapm-files', event => got((event as CustomEvent).detail.files.map((file: File) => file.name)), { once: true })
    const files = [new File(['x'], 'nota.pdf'), new File(['x'], 'foto.png')]
    $('label').dispatchEvent(Object.assign(new Event('drop', { bubbles: true, cancelable: true }), { dataTransfer: { types: ['Files'], files } }))
    expect(got).toHaveBeenCalledExactlyOnceWith(['nota.pdf'])

    await vi.advanceTimersByTimeAsync(1900)
    expect($('.mw-timed').hidden).toBe(false)
    await vi.advanceTimersByTimeAsync(200)
    expect($('.mw-timed').hidden).toBe(true)
  })

  it('runs the page line for a link that leaves, gives up when no page comes, and stays away for a link that stays', async () => {
    document.body.innerHTML = '<i class="mw-route" data-aapm-word="route-progress"></i><a id="pergi" href="/laporan">Laporan</a><a id="tetap" href="#atas">Ke atas</a><a id="unduh" href="/ekspor.xlsx" download>Ekspor</a>'
    stop = words.startAapmWords()
    const line = $('.mw-route')
    const press = (id: string) => $(id).dispatchEvent(new MouseEvent('click', { bubbles: true, cancelable: true }))
    for (const id of ['#tetap', '#unduh']) {
      press(id)
      await vi.advanceTimersByTimeAsync(400)
      expect(line.dataset.mwLoading, id).toBeUndefined()
    }
    press('#pergi')
    await vi.advanceTimersByTimeAsync(400)
    expect(line.dataset.mwLoading).toBe('')
    await vi.advanceTimersByTimeAsync(20_000)
    expect(line.dataset.mwLoading).toBeUndefined()
  })

  it('keeps the pause button when a Livewire update writes the page as the server knows it', async () => {
    vi.spyOn(HTMLCanvasElement.prototype, 'getContext').mockReturnValue(null)
    document.body.innerHTML = signIn
    $('canvas').toggleAttribute('data-paused', true)
    stop = words.startAapmWords()
    const pause = $('[data-aapm-ribbon-pause]')
    expect(pause.hidden).toBe(false)
    $('canvas').removeAttribute('data-ribbon')
    pause.hidden = true
    await settle()
    expect(pause.hidden).toBe(false)
  })
})
