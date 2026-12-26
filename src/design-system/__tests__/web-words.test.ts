// @vitest-environment happy-dom

import { execFileSync } from 'node:child_process'
import { readFileSync } from 'node:fs'
import { join } from 'node:path'
import { pathToFileURL } from 'node:url'
import { gzipSync } from 'node:zlib'
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'

import type * as Declared from '../../../packages/aapm-theme/src/runtime/aapm-words'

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
    for (const [file, engine] of [['aapm-words.mjs', './aapm-words-anime.mjs'], ['aapm-words.js', './aapm-words-anime.js']] as const) {
      // 106 words and the ribbon. A bundler ships only what a page imports; the classic script carries them all.
      expect(gzipSync(dist(file)).length, file).toBeLessThan(28_000)
      expect(dist(file).match(/import\([^)]*\)/g)?.map(call => call.slice(8, -2)), file).toEqual([engine])
      expect(dist(engine)).not.toMatch(/\bimport\s*[({"']/)
    }
  })

  it('styles the words without touching the rest of the page', () => {
    const css = dist('aapm-words.css')
    expect(css).toContain('[data-aapm-ribbon] {')
    expect(css).not.toMatch(/@(?:apply|import|tailwind|theme|utility)\b|:root|^\s*(?:body|html|\*)\s*[{,]/m)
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
