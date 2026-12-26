// @vitest-environment happy-dom
import { readFileSync } from 'node:fs'
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'

import { dotGrid } from '../dots'
import { envFrame } from '../env'
import { printReceipt, stamp } from '../marks'
import { scrim, spotOn } from '../spot'
import { ambientFrom, inkOn, luminance, rgbOf, setTone } from '../tone'

/* ---------- A page that can be measured: happy-dom has no layout, no animations and no canvas ---------- */

interface Run { el: Element, frames: Keyframe[] | PropertyIndexedKeyframes, options: KeyframeAnimationOptions, end: () => void, cancelled: boolean }
let runs: Run[] = []
let box = { left: 10, top: 20, width: 200, height: 100 }
/** What the browser would report for a pseudo-element: `'::after opacity'` and the like. */
let painted: Record<string, string> = {}
const rect = (x: number, y: number, w: number, h: number) => ({ left: x, top: y, width: w, height: h, right: x + w, bottom: y + h, x, y, toJSON() {} }) as DOMRect
const tick = () => new Promise(resolve => setTimeout(resolve))
const $ = <T extends HTMLElement>(selector: string) => document.querySelector<T>(selector)!
const pointer = (el: Element, type: string, x: number, y: number, pointerType = 'mouse') => el.dispatchEvent(new PointerEvent(type, { bubbles: type !== 'pointerenter' && type !== 'pointerleave', clientX: x, clientY: y, pointerType }))
const runOf = (el: Element) => runs.filter(run => run.el === el)
const calm = () => (document.documentElement.dataset.aapmAnimation = 'off')

beforeEach(() => {
  runs = []
  painted = {}
  box = { left: 10, top: 20, width: 200, height: 100 }
  vi.spyOn(Element.prototype, 'animate').mockImplementation(function (this: Element, frames, options) {
    let end!: () => void
    const finished = new Promise<void>(resolve => (end = resolve))
    const run = { el: this, frames: frames!, options: options as KeyframeAnimationOptions, end, cancelled: false, finished, cancel: () => {
      run.cancelled = true
      end()
    }, finish: () => end() }
    runs.push(run)
    return run as unknown as Animation
  })
  vi.spyOn(HTMLElement.prototype, 'getBoundingClientRect').mockImplementation(() => rect(box.left, box.top, box.width, box.height))
  const real = globalThis.getComputedStyle
  vi.spyOn(globalThis, 'getComputedStyle').mockImplementation((el: Element, pseudo?: string | null) => {
    if (!pseudo)
      return real(el)
    return { opacity: painted[`${pseudo} opacity`] ?? '', backgroundColor: painted[`${pseudo} backgroundColor`] ?? '' } as CSSStyleDeclaration
  })
})
afterEach(() => {
  vi.useRealTimers()
  vi.restoreAllMocks()
  document.body.replaceChildren()
  delete document.documentElement.dataset.aapmAnimation
})

describe('tone shift', () => {
  const banner = () => {
    document.body.innerHTML = '<header class="mw-tone">Produksi</header>'
    return $('header')
  }

  it('fades the upper layer in over what was there, and never animates the background', async () => {
    const el = banner()
    const done = setTone(el, '--chart-2')
    expect(el.style.getPropertyValue('--mw-tone-to')).toBe('var(--chart-2)')
    expect(el.style.getPropertyValue('--mw-tone-from')).toBe('transparent')
    expect(runs).toHaveLength(1)
    expect(runs[0]!.frames).toEqual({ opacity: [0, 1] })
    expect(runs[0]!.options).toMatchObject({ pseudoElement: '::after', duration: 220 })
    runs[0]!.end()
    await done
    // At rest both layers name the token, so a theme switch moves them together.
    expect(el.style.getPropertyValue('--mw-tone-from')).toBe('var(--chart-2)')
  })

  it('continues a second call from the mix that is on screen', async () => {
    const el = banner()
    const first = setTone(el, '#204060')
    painted['::after opacity'] = '0.4'
    painted['::before backgroundColor'] = 'rgb(13, 26, 38)'
    void setTone(el, '#f0e0d0')
    await first
    expect(runs[0]!.cancelled).toBe(true)
    // The mix is flattened to the one colour the browser computed, so interruptions do not nest.
    expect(el.style.getPropertyValue('--mw-tone-from')).toBe('rgb(13, 26, 38)')
    expect(el.style.getPropertyValue('--mw-tone-to')).toBe('#f0e0d0')
    expect(runs[1]!.frames).toEqual({ opacity: [0, 1] })
  })

  it('writes the mix itself where the browser cannot flatten it', () => {
    const el = banner()
    void setTone(el, '--chart-1')
    painted['::after opacity'] = '0.25'
    void setTone(el, '--chart-4')
    expect(el.style.getPropertyValue('--mw-tone-from')).toBe('color-mix(in srgb, var(--chart-1) 25.0%, transparent)')
  })

  it('picks the ink from the luminance of the tone', () => {
    const el = banner()
    void setTone(el, '#204060')
    expect(el.dataset.mwInk).toBe('light')
    void setTone(el, 'rgb(240 224 208)')
    expect(el.dataset.mwInk).toBe('dark')
    // A token is read from what the browser painted.
    painted['::after backgroundColor'] = 'rgb(12, 80, 40)'
    void setTone(el, '--chart-1')
    expect(el.dataset.mwInk).toBe('light')
  })

  it('gives every grey an ink of at least 4.5:1', () => {
    for (let v = 0; v <= 255; v++) {
      const l = luminance([v, v, v])
      const ratio = inkOn([v, v, v]) === 'light' ? 1.05 / (l + 0.05) : (l + 0.05) / 0.05
      expect(ratio).toBeGreaterThanOrEqual(4.5)
    }
    expect(rgbOf('#fff')).toEqual([255, 255, 255])
    expect(rgbOf('var(--primary)')).toBeUndefined()
  })

  it('keeps the crossfade in calm mode, shorter and straight', () => {
    calm()
    void setTone(banner(), '--chart-3')
    expect(runs[0]!.options).toMatchObject({ duration: 160, easing: 'linear' })
  })

  it('gives the surface back as it was found', async () => {
    const el = banner()
    const before = el.outerHTML
    void setTone(el, '#204060')
    runs[0]!.end()
    await tick()
    const cleared = setTone(el, '')
    expect(el.dataset.mwInk).toBeUndefined()
    runs[1]!.end()
    await cleared
    expect(el.outerHTML).toBe(before)
    // The same tone twice is no work at all.
    await setTone(el, '')
    expect(runs).toHaveLength(2)
  })
})

describe('dot grid', () => {
  const panel = () => {
    document.body.innerHTML = '<div class="mw-dots"></div>'
    return $('div')
  }

  it('says where the pointer is, once per frame, and forgets it after the light has faded', () => {
    vi.useFakeTimers({ toFake: ['setTimeout', 'clearTimeout', 'requestAnimationFrame', 'cancelAnimationFrame'] })
    const el = panel()
    const before = el.outerHTML
    const stop = dotGrid(el)
    pointer(el, 'pointerenter', 60, 50)
    expect(el.dataset.mwNear).toBe('')
    expect([el.style.getPropertyValue('--mw-x'), el.style.getPropertyValue('--mw-y')]).toEqual(['50px', '30px'])
    const frames = vi.spyOn(globalThis, 'requestAnimationFrame')
    pointer(el, 'pointermove', 80, 50)
    pointer(el, 'pointermove', 110, 70)
    expect(frames).toHaveBeenCalledTimes(1)
    expect(el.style.getPropertyValue('--mw-x')).toBe('50px')
    vi.advanceTimersToNextFrame()
    expect([el.style.getPropertyValue('--mw-x'), el.style.getPropertyValue('--mw-y')]).toEqual(['100px', '50px'])
    pointer(el, 'pointerleave', 0, 0)
    expect(el.dataset.mwNear).toBeUndefined()
    expect(el.style.getPropertyValue('--mw-x')).toBe('100px')
    vi.advanceTimersByTime(300)
    expect(el.outerHTML).toBe(before)
    stop()
  })

  it('stays a plain grid for a finger and in calm mode', () => {
    const el = panel()
    const stop = dotGrid(el)
    pointer(el, 'pointerenter', 60, 50, 'touch')
    pointer(el, 'pointermove', 70, 50, 'touch')
    expect(el.dataset.mwNear).toBeUndefined()
    calm()
    pointer(el, 'pointerenter', 60, 50)
    expect(el.dataset.mwNear).toBeUndefined()
    expect(el.getAttribute('style')).toBeNull()
    stop()
  })

  it('leaves nothing behind when stopped under the pointer', () => {
    const el = panel()
    const before = el.outerHTML
    const stop = dotGrid(el)
    pointer(el, 'pointerenter', 60, 50)
    stop()
    expect(el.outerHTML).toBe(before)
    pointer(el, 'pointermove', 90, 50)
    expect(el.outerHTML).toBe(before)
  })
})

describe('spot focus', () => {
  const page = () => {
    document.body.innerHTML = '<ul><li id="row">Faktur 0412</li><li>Faktur 0411</li></ul>'
    return $('#row')
  }
  const layer = () => document.querySelector<HTMLElement>('.mw-spot')

  it('dims the page around a hole on the target and takes neither pointer nor focus', () => {
    const row = page()
    const stop = spotOn(row)
    expect(layer()?.getAttribute('aria-hidden')).toBe('true')
    // Box 10,20 200x100 with 6 px of room: the hole starts at 4,14 and is 212 wide.
    expect(layer()!.style.clipPath).toContain('path(evenodd, "M-9 -9H99999V99999H-9Z M10 14h200')
    expect(row.dataset.mwSpot).toBe('')
    expect(runOf(layer()!)[0]).toMatchObject({ frames: { opacity: [0, 1] }, options: { duration: 200 } })
    expect(document.activeElement).toBe(document.body)
    stop()
  })

  it('follows the target while the page scrolls, and lets go once it has moved more than a screen', async () => {
    vi.useFakeTimers({ toFake: ['setTimeout', 'clearTimeout', 'requestAnimationFrame', 'cancelAnimationFrame'] })
    const row = page()
    spotOn(row)
    vi.advanceTimersToNextFrame()
    box.top = 120
    window.dispatchEvent(new Event('scroll'))
    vi.advanceTimersToNextFrame()
    expect(layer()!.style.clipPath).toContain(' M10 114h200')
    box.top = 120 + innerHeight + 30
    window.dispatchEvent(new Event('scroll'))
    vi.advanceTimersToNextFrame()
    const exit = runOf(layer()!).at(-1)!
    expect(exit.frames).toEqual({ opacity: [1, 0] })
    expect(exit.options.duration).toBeLessThan(200 * 0.7)
    exit.end()
    await vi.advanceTimersByTimeAsync(1)
    expect(layer()).toBeNull()
    expect(row.dataset.mwSpot).toBeUndefined()
  })

  it.each([['a key', () => window.dispatchEvent(new KeyboardEvent('keydown', { key: 'Tab' }))], ['a press', () => document.body.dispatchEvent(new PointerEvent('pointerdown', { bubbles: true }))]])('lets go on %s, once', async (_, act) => {
    const row = page()
    const before = document.body.innerHTML
    const released = vi.fn()
    spotOn(row, { onRelease: released })
    act()
    act()
    expect(runOf(layer()!)).toHaveLength(2)
    runOf(layer()!)[1]!.end()
    await tick()
    expect(released).toHaveBeenCalledTimes(1)
    expect(document.body.innerHTML).toBe(before)
  })

  it('lets go by itself after the hold, and says the label to a screen reader meanwhile', async () => {
    vi.useFakeTimers({ toFake: ['setTimeout', 'clearTimeout', 'requestAnimationFrame', 'cancelAnimationFrame'] })
    const row = page()
    const before = document.body.innerHTML
    spotOn(row, { hold: 900, label: 'Faktur 0412 dibuat' })
    const voice = document.querySelector('body > [role=status]')!
    expect(voice.textContent).toBe('')
    vi.advanceTimersToNextFrame()
    expect(voice.textContent).toBe('Faktur 0412 dibuat')
    vi.advanceTimersByTime(860)
    expect(runOf(layer()!)).toHaveLength(1)
    vi.advanceTimersByTime(40)
    runOf(layer()!)[1]!.end()
    await vi.advanceTimersByTimeAsync(1)
    expect(document.body.innerHTML).toBe(before)
  })

  it('outlines the target instead of dimming the page in calm mode', () => {
    vi.useFakeTimers({ toFake: ['setTimeout', 'clearTimeout', 'requestAnimationFrame', 'cancelAnimationFrame'] })
    calm()
    const row = page()
    const before = document.body.innerHTML
    spotOn(row, { hold: 500 })
    expect(layer()).toBeNull()
    expect(row.dataset.mwSpot).toBe('')
    expect(runs).toHaveLength(0)
    vi.advanceTimersByTime(500)
    vi.runAllTicks()
    return Promise.resolve().then(() => expect(document.body.innerHTML).toBe(before))
  })

  it('shows one light at a time, and stop() removes it at once', () => {
    const row = page()
    const before = document.body.innerHTML
    spotOn(row)
    const stop = spotOn(row.nextElementSibling!)
    expect(document.querySelectorAll('.mw-spot')).toHaveLength(1)
    expect(row.dataset.mwSpot).toBeUndefined()
    stop()
    stop()
    expect(document.body.innerHTML).toBe(before)
    // Nothing listens any more.
    window.dispatchEvent(new KeyboardEvent('keydown', { key: 'a' }))
    expect(runs.filter(run => (run.frames as PropertyIndexedKeyframes).opacity?.toString() === '1,0')).toHaveLength(0)
  })

  it('goes when the target is taken out of the page', () => {
    vi.useFakeTimers({ toFake: ['setTimeout', 'clearTimeout', 'requestAnimationFrame', 'cancelAnimationFrame'] })
    const row = page()
    spotOn(row)
    row.remove()
    window.dispatchEvent(new Event('resize'))
    vi.advanceTimersToNextFrame()
    expect(layer()).toBeNull()
  })
})

describe('scrim', () => {
  const card = () => {
    document.body.innerHTML = '<section class="mw-scrim"><form><input id="suhu"><button id="simpan">Simpan</button></form><span data-mw-scrim-mark></span></section><button id="lain">Lain</button>'
    return $('section')
  }

  it('veils the content at once and shows the waiting mark only after a moment', () => {
    vi.useFakeTimers()
    const region = card()
    scrim(region, true)
    expect(region.dataset.mwScrim).toBe('')
    expect(region.getAttribute('aria-busy')).toBe('true')
    expect($('form').hasAttribute('inert')).toBe(true)
    expect($('[data-mw-scrim-mark]').hasAttribute('inert')).toBe(false)
    vi.advanceTimersByTime(299)
    expect(region.dataset.mwScrim).toBe('')
    vi.advanceTimersByTime(1)
    expect(region.dataset.mwScrim).toBe('wait')
  })

  it('never shows the mark for work that ends sooner, and leaves the region as it was found', () => {
    vi.useFakeTimers()
    const region = card()
    const before = region.outerHTML
    scrim(region, true)
    scrim(region, true)
    vi.advanceTimersByTime(200)
    scrim(region, false)
    expect(region.outerHTML).toBe(before)
    vi.advanceTimersByTime(500)
    expect(region.outerHTML).toBe(before)
    scrim(region, false)
    expect(region.outerHTML).toBe(before)
  })

  it('keeps the focus on the region while it is veiled and returns it to where it was', () => {
    const region = card()
    const before = region.outerHTML
    $('#simpan').focus()
    scrim(region, true)
    expect(document.activeElement).toBe(region)
    scrim(region, false)
    expect(document.activeElement).toBe($('#simpan'))
    expect(region.outerHTML).toBe(before)
  })

  it('does not pull the focus back when the user has gone elsewhere, or was never inside', () => {
    const region = card()
    $('#lain').focus()
    scrim(region, true)
    expect(document.activeElement).toBe($('#lain'))
    expect(region.hasAttribute('tabindex')).toBe(false)
    scrim(region, false)
    $('#simpan').focus()
    scrim(region, true)
    $('#lain').focus()
    scrim(region, false)
    expect(document.activeElement).toBe($('#lain'))
    expect(region.hasAttribute('tabindex')).toBe(false)
  })

  it('veils what a framework renders during the wait, and finds a re-rendered control by its id', async () => {
    const region = card()
    $('#simpan').focus()
    scrim(region, true)
    $('form').remove()
    region.insertAdjacentHTML('afterbegin', '<form><button id="simpan">Simpan</button></form>')
    await tick()
    expect($('form').hasAttribute('inert')).toBe(true)
    scrim(region, false)
    expect($('form').hasAttribute('inert')).toBe(false)
    expect(document.activeElement).toBe($('#simpan'))
  })

  it('keeps the focus on the region when there is nothing to return to, until it leaves', async () => {
    const region = card()
    $('#suhu').focus()
    scrim(region, true)
    $('form').remove()
    await tick()
    scrim(region, false)
    expect(document.activeElement).toBe(region)
    $('#lain').focus()
    expect(region.hasAttribute('tabindex')).toBe(false)
  })

  it('keeps a busy mark and a disabled child the page had set itself', () => {
    document.body.innerHTML = '<section aria-busy="false" tabindex="0"><div inert></div><p>Isi</p></section>'
    const region = $('section')
    const before = region.outerHTML
    scrim(region, true)
    scrim(region, false)
    expect(region.outerHTML).toBe(before)
  })
})

describe('ambient', () => {
  let pixel = [200, 100, 50, 255]
  let tainted = false
  const scene = () => {
    document.body.innerHTML = '<div class="mw-ambient"><img alt=""></div>'
    const img = $<HTMLImageElement>('img')
    Object.defineProperty(img, 'naturalWidth', { value: 640 })
    Object.defineProperty(img, 'complete', { value: true })
    return [img, $('div')] as const
  }
  beforeEach(() => {
    pixel = [200, 100, 50, 255]
    tainted = false
    vi.spyOn(HTMLCanvasElement.prototype, 'getContext').mockImplementation((() => ({
      drawImage() {},
      getImageData(_x: number, _y: number, w: number, h: number) {
        if (tainted)
          throw new DOMException('tainted', 'SecurityError')
        return { data: Uint8ClampedArray.from({ length: w * h * 4 }, (_, i) => pixel[i % 4]!) }
      },
    })) as unknown as HTMLCanvasElement['getContext'])
  })

  it('writes the average colour of the photo and softens the surface toward the card', () => {
    const [img, surface] = scene()
    const seen = vi.fn()
    ambientFrom(img, surface, { onSample: seen })
    expect(surface.style.getPropertyValue('--mw-ambient')).toBe('rgb(200 100 50)')
    expect(surface.style.getPropertyValue('--mw-tone-to')).toBe('color-mix(in oklab, rgb(200 100 50) 18%, var(--card))')
    expect(surface.dataset.mwInk).toBeUndefined()
    expect(seen).toHaveBeenCalledWith('rgb(200 100 50)')
    expect(runs[0]!.options.pseudoElement).toBe('::after')
  })

  it('crossfades when another photo has loaded, and does nothing for the same colour', () => {
    const [img, surface] = scene()
    ambientFrom(img, surface, { share: 30 })
    img.dispatchEvent(new Event('load'))
    expect(runs).toHaveLength(1)
    pixel = [20, 60, 120, 255]
    img.dispatchEvent(new Event('load'))
    expect(runs).toHaveLength(2)
    expect(surface.style.getPropertyValue('--mw-tone-to')).toBe('color-mix(in oklab, rgb(20 60 120) 30%, var(--card))')
  })

  it('ignores see-through pixels when it averages', () => {
    const [img, surface] = scene()
    pixel = [90, 90, 90, 0]
    const seen = vi.fn()
    ambientFrom(img, surface, { onSample: seen })
    expect(seen).toHaveBeenCalledWith(null)
    expect(surface.getAttribute('style')).toBeNull()
  })

  it('leaves the token colour when the photo cannot be read', () => {
    const [img, surface] = scene()
    tainted = true
    const seen = vi.fn()
    ambientFrom(img, surface, { onSample: seen })
    expect(seen).toHaveBeenCalledWith(null)
    expect(surface.getAttribute('style')).toBeNull()
    expect(runs).toHaveLength(0)
  })

  it('waits for a photo that has not loaded, and cleans up completely', () => {
    document.body.innerHTML = '<div class="mw-ambient"><img alt=""></div>'
    const img = $<HTMLImageElement>('img')
    const surface = $('div')
    const before = surface.outerHTML
    const stop = ambientFrom(img, surface)
    expect(runs).toHaveLength(0)
    Object.defineProperty(img, 'naturalWidth', { value: 640 })
    img.dispatchEvent(new Event('load'))
    expect(surface.style.getPropertyValue('--mw-ambient')).toBe('rgb(200 100 50)')
    stop()
    expect(surface.outerHTML).toBe(before)
    pixel = [1, 2, 3, 255]
    img.dispatchEvent(new Event('load'))
    expect(surface.outerHTML).toBe(before)
  })
})

describe('stamp', () => {
  const mark = () => {
    document.body.innerHTML = '<span class="mw-stamp">Lunas</span>'
    return $('span')
  }

  it('lands from 1.6 times its size in 240 ms, with one ring of ink that is taken away again', async () => {
    const el = mark()
    const before = el.outerHTML
    stamp(el)
    const land = runOf(el)[0]!
    expect((land.frames as Keyframe[])[0]).toEqual({ opacity: 0, transform: 'scale(1.6)' })
    expect((land.frames as Keyframe[]).at(-1)).toEqual({ opacity: 1, transform: 'none' })
    expect(land.options.duration).toBe(240)
    const ring = el.querySelector('.mw-stamp-ring')!
    expect(ring.getAttribute('aria-hidden')).toBe('true')
    const spread = runOf(ring)[0]!
    expect(Number(spread.options.delay) + Number(spread.options.duration)).toBe(240)
    expect(el.textContent).toBe('Lunas')
    spread.end()
    await tick()
    expect(el.outerHTML).toBe(before)
  })

  it('starts again cleanly when it is stamped twice in a row', async () => {
    const el = mark()
    stamp(el)
    stamp(el)
    expect(runOf(el)[0]!.cancelled).toBe(true)
    expect(el.querySelectorAll('.mw-stamp-ring')).toHaveLength(1)
    runs.forEach(run => run.end())
    await tick()
    expect(el.querySelectorAll('.mw-stamp-ring')).toHaveLength(0)
  })

  it('fades in without travel or ring in calm mode', async () => {
    calm()
    const el = mark()
    stamp(el)
    expect(runs).toHaveLength(1)
    expect(runs[0]).toMatchObject({ frames: { opacity: [0, 1] }, options: { duration: 160 } })
    await tick()
    expect(el.querySelector('.mw-stamp-ring')).toBeNull()
  })
})

describe('receipt', () => {
  const slip = () => {
    document.body.innerHTML = '<div class="mw-receipt">Total</div>'
    return $('div')
  }

  it('feeds the paper down at one speed past a slot line that stays put', () => {
    const el = slip()
    const before = el.outerHTML
    printReceipt(el)
    const feed = runs[0]!
    expect(feed.frames).toMatchObject({ transform: ['translateY(-100%)', 'none'] })
    const clip = (feed.frames as PropertyIndexedKeyframes).clipPath as string[]
    expect([clip[0]!.startsWith('inset(100% '), clip[1]!.startsWith('inset(0% ')]).toEqual([true, true])
    expect(feed.options.easing).toBe('linear')
    expect(el.outerHTML).toBe(before)
  })

  it('takes longer for a longer slip, never more than 420 ms', () => {
    const el = slip()
    box.height = 60
    printReceipt(el)
    box.height = 150
    printReceipt(el)
    box.height = 900
    printReceipt(el)
    const times = runs.map(run => Number(run.options.duration))
    expect(times[0]).toBeLessThan(times[1]!)
    expect(times[2]).toBe(420)
    expect(runs.slice(0, 2).every(run => run.cancelled)).toBe(true)
  })

  it('fades in calm mode', () => {
    calm()
    printReceipt(slip())
    expect(runs[0]).toMatchObject({ frames: { opacity: [0, 1] }, options: { duration: 160 } })
  })
})

describe('environment frame', () => {
  it('frames the viewport, names the state in a status tab and takes no part in the page', async () => {
    const stop = envFrame('Mode uji coba', { tone: 'info', at: 'bottom' })
    const frame = $('.mw-env')
    const tab = frame.querySelector('[role=status]')!
    expect(frame.parentElement).toBe(document.body)
    expect([frame.dataset.tone, frame.dataset.at]).toEqual(['info', 'bottom'])
    // The label arrives after the live region, so it is spoken.
    expect(tab.textContent).toBe('')
    await new Promise(resolve => requestAnimationFrame(resolve))
    expect(tab.textContent).toBe('Mode uji coba')
    expect(runOf(frame)[0]).toMatchObject({ frames: { opacity: [0, 1] }, options: { duration: 200 } })
    stop()
  })

  it('leaves with the shorter exit and is gone afterwards, however often it is stopped', async () => {
    const stop = envFrame('Luring')
    const frame = $('.mw-env')
    expect(frame.dataset.tone).toBe('warning')
    stop()
    stop()
    const exit = runOf(frame)
    expect(exit).toHaveLength(2)
    expect(exit[1]!.frames).toEqual({ opacity: [1, 0] })
    expect(Number(exit[1]!.options.duration) / 200).toBeGreaterThanOrEqual(0.55)
    expect(Number(exit[1]!.options.duration) / 200).toBeLessThanOrEqual(0.7)
    exit[1]!.end()
    await tick()
    expect(document.body.children).toHaveLength(0)
  })

  it('fades in and out in calm mode as well: the state must not be missed', async () => {
    calm()
    const stop = envFrame('Data latihan')
    expect(runs[0]).toMatchObject({ frames: { opacity: [0, 1] }, options: { duration: 160 } })
    stop()
    expect(runs[1]!.frames).toEqual({ opacity: [1, 0] })
    runs[1]!.end()
    await tick()
    expect(document.querySelector('.mw-env')).toBeNull()
  })
})

describe('the sheet of the set', () => {
  const rules = readFileSync('src/assets/motion/words/backdrop.css', 'utf8').replace(/\/\*[\s\S]*?\*\//g, '')
  const moving = rules.slice(rules.indexOf('@media (prefers-reduced-motion: no-preference)'), rules.indexOf('html[data-aapm-animation'))

  it('takes every colour from a token', () => {
    // `#000` and `transparent` inside a mask are shapes, not colours.
    expect(rules.replace(/#000/g, '').match(/#[\da-f]{3,8}\b|rgba?\(|hsla?\(/gi)).toBeNull()
  })

  it('moves only inside the motion gate, never forever, and leaves no will-change', () => {
    const rest = rules.replace(moving, '')
    expect(rest).not.toMatch(/transition:|animation:(?! none)/)
    expect(rules).not.toMatch(/infinite|will-change/)
    expect(moving).toMatch(/\[data-mw-on\]::after \{\s*animation: mw-sheen 420ms/)
  })

  it('dims siblings from the parent alone, with the pointer part behind (hover: hover)', () => {
    expect(rules).toMatch(/:has\(:focus-visible\) > :not\(:focus-visible, :has\(:focus-visible\)\)/)
    // A `:has()` inside a `:has()` is invalid and would switch the whole rule off.
    expect(rules).not.toMatch(/:has\([^)]*:has\(/)
    const hover = rules.slice(rules.indexOf('@media (hover: hover)'))
    expect(hover.slice(0, hover.indexOf('}\n}'))).toContain(':has(> :hover)')
    expect(rules.replace(/@media \(hover: hover\) \{[\s\S]*?\}\n\}/, '')).not.toContain(':hover')
  })

  it('lets the sheen play on the mark alone, so a card that is chosen on load stays still', () => {
    expect(rules).not.toMatch(/mw-sheen[^{]*:(hover|checked)/)
    expect(rules).toMatch(/html\[data-aapm-animation='off'\] :is\(\.mw-sheen[^{]*\{\s*animation: none/)
  })
})
