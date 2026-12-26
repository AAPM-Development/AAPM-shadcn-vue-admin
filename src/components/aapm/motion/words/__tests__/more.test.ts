// @vitest-environment happy-dom
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'

import { spoken } from '../aria'
import { dropZone } from '../files'
import { revealFrom } from '../flip'
import { holdToConfirm, pullToRefresh } from '../hold'
import { delta, flash, liveList } from '../live'
import { moveChild, reorder } from '../reorder'
import { raiseBar, scrollEdges } from '../scroll'
import { sparkPath } from '../spark'
import { countdown, rotateWords, routeProgress, whenTimed } from '../time'
import { zoom } from '../zoom'

/* ---------- A page that can be measured: happy-dom has no layout and no animations ---------- */

interface Run { el: Element, frames: Keyframe[] | PropertyIndexedKeyframes, options: KeyframeAnimationOptions, end: () => void, currentTime: number }
let runs: Run[] = []
/** Where an element is seen the next time it is measured: in the middle of a glide, say. */
const seenAt = new Map<Element, DOMRect>()
const rect = (x: number, y: number, w: number, h: number) => ({ left: x, top: y, width: w, height: h, right: x + w, bottom: y + h, x, y, toJSON() {} }) as DOMRect
const tick = () => new Promise(resolve => setTimeout(resolve))
const $ = <T extends HTMLElement>(selector: string) => document.querySelector<T>(selector)!
const names = (list: Element) => [...list.children].map(el => el.textContent)
const key = (el: Element, name: string, type = 'keydown') => el.dispatchEvent(new KeyboardEvent(type, { key: name, bubbles: true, cancelable: true }))
const pointer = (el: Element, type: string, y = 0) => el.dispatchEvent(new PointerEvent(type, { bubbles: true, pointerId: 1, clientX: 5, clientY: y }))
const transformOf = (run: Run) => (run.frames as PropertyIndexedKeyframes).transform as string[] | undefined

beforeEach(() => {
  runs = []
  vi.spyOn(Element.prototype, 'animate').mockImplementation(function (this: Element, frames, options) {
    let end!: () => void
    const finished = new Promise<void>(resolve => (end = resolve))
    const run = { el: this, frames: frames!, options: options as KeyframeAnimationOptions, end, currentTime: 0, finished, cancel: () => end(), finish: () => end() }
    runs.push(run)
    return run as unknown as Animation
  })
  // Children of a list stand under each other, 40 px each; what is taken out of the flow takes no room.
  vi.spyOn(HTMLElement.prototype, 'getBoundingClientRect').mockImplementation(function (this: HTMLElement) {
    const once = seenAt.get(this)
    if (once) {
      seenAt.delete(this)
      return once
    }
    if (this.style.position === 'absolute' || this.style.position === 'fixed')
      return rect(Number.parseFloat(this.style.left) || 0, Number.parseFloat(this.style.top) || 0, 200, 40)
    const flow = [...(this.parentElement?.children ?? [])].filter(el => (el as HTMLElement).style.position !== 'absolute')
    return this.matches('ul, ol, main') ? rect(0, 0, 200, 400) : rect(0, flow.indexOf(this) * 40, 200, 40)
  })
})
afterEach(() => {
  vi.useRealTimers()
  vi.restoreAllMocks()
  document.body.replaceChildren()
  delete document.documentElement.dataset.aapmAnimation
})

describe('live list', () => {
  const list = () => {
    document.body.innerHTML = '<ul><li id="a" data-aapm-word="flash">A</li><li>B</li><li>C</li></ul>'
    return $('ul')
  }

  it('fades a new child in and lets the others glide from where they stood', async () => {
    const ul = list()
    const stop = liveList(ul)
    const fresh = document.createElement('li')
    ul.prepend(fresh)
    await tick()
    expect(runs.find(run => run.el === fresh)?.frames).toMatchObject({ opacity: [0, 1] })
    expect(runs.filter(run => run.el !== fresh).map(transformOf)).toEqual(Array.from({ length: 3 }, () => ['translate(0px, -40px)', 'none']))
    stop()
  })

  it('leaves a copy of a removed child in its old place until it has faded, without its id or its words', async () => {
    const ul = list()
    liveList(ul)
    ul.firstElementChild!.remove()
    await tick()
    const ghost = ul.firstElementChild as HTMLElement
    expect(ghost.textContent).toBe('A')
    expect([ghost.id, ghost.dataset.aapmWord, ghost.getAttribute('aria-hidden'), ghost.style.top]).toEqual(['', undefined, 'true', '0px'])
    expect(ul.style.position).toBe('relative')
    runs.find(run => run.el === ghost)!.end()
    await tick()
    expect(names(ul)).toEqual(['B', 'C'])
  })

  it('continues a change during a glide from where things are, not from where they were going', async () => {
    const ul = list()
    liveList(ul)
    ul.append(ul.firstElementChild!) // B C A: A glides down 80
    await tick()
    const a = $('#a')
    runs = []
    ul.prepend(a) // back to the top, while it is still 50 px short of the bottom
    seenAt.set(a, rect(0, -50, 200, 40))
    await tick()
    expect(transformOf(runs.find(run => run.el === a)!)).toEqual(['translate(0px, 30px)', 'none'])
  })

  it('changes at once in calm mode, in a list that is too long, and after stop', async () => {
    const ul = list()
    const stop = liveList(ul, { limit: 2 })
    ul.append(ul.firstElementChild!)
    await tick()
    expect(runs).toHaveLength(0)
    stop()
    ul.firstElementChild!.remove()
    await tick()
    expect(names(ul)).toEqual(['C', 'A'])
  })
})

describe('flash and delta', () => {
  it('tints with the token and ends in the element\'s own background', () => {
    document.body.innerHTML = '<p>Stok</p>'
    flash($('p'), '--success')
    const [from, , to] = runs[0]!.frames as Keyframe[]
    expect(from!.backgroundColor).toBe('color-mix(in oklab, var(--success) 18%, transparent)')
    expect(to).toEqual({})
  })

  it('says the direction for a moment, and the last change wins', () => {
    vi.useFakeTimers()
    document.body.innerHTML = '<b>27.450</b>'
    const el = $('b')
    delta(el, 150)
    expect(el.dataset.mwDelta).toBe('up')
    vi.advanceTimersByTime(1000)
    delta(el, -300)
    vi.advanceTimersByTime(1000)
    expect(el.dataset.mwDelta).toBe('down')
    vi.advanceTimersByTime(900)
    expect(el.dataset.mwDelta).toBeUndefined()
  })
})

describe('hold to confirm', () => {
  let button: HTMLButtonElement
  const confirm = vi.fn()
  let stop: () => void
  beforeEach(() => {
    vi.useFakeTimers()
    confirm.mockClear()
    document.body.innerHTML = '<button aria-describedby="catatan">Hapus</button>'
    button = $('button')
    stop = holdToConfirm(button, confirm)
  })

  it('acts when held to the end, and not when let go early', () => {
    pointer(button, 'pointerdown')
    vi.advanceTimersByTime(600)
    pointer(button, 'pointerup')
    vi.advanceTimersByTime(600)
    expect(confirm).not.toHaveBeenCalled()
    pointer(button, 'pointerdown')
    vi.advanceTimersByTime(900)
    expect(confirm).toHaveBeenCalledTimes(1)
  })

  it('does nothing on the click that ends a press', () => {
    pointer(button, 'pointerdown')
    pointer(button, 'pointerup')
    const click = new MouseEvent('click', { bubbles: true, cancelable: true })
    button.dispatchEvent(click)
    expect(click.defaultPrevented).toBe(true)
    expect(button.dataset.mwArmed).toBeUndefined()
    expect(confirm).not.toHaveBeenCalled()
  })

  it('takes the keyboard: Space held, not Space repeated', () => {
    key(button, ' ')
    button.dispatchEvent(new KeyboardEvent('keydown', { key: ' ', repeat: true, bubbles: true }))
    vi.advanceTimersByTime(900)
    expect(confirm).toHaveBeenCalledTimes(1)
  })

  it('gives an activation without a press a second step, said aloud, for five seconds', () => {
    button.click()
    expect(confirm).not.toHaveBeenCalled()
    expect(button.querySelector('[role=status]')!.textContent).toContain('sekali lagi')
    vi.advanceTimersByTime(5100)
    button.click()
    expect(confirm).not.toHaveBeenCalled()
    button.click()
    expect(confirm).toHaveBeenCalledTimes(1)
  })

  it('stops when the pointer walks away, and leaves the button as it found it', () => {
    pointer(button, 'pointerdown')
    button.dispatchEvent(new PointerEvent('pointermove', { clientX: 400, clientY: 400 }))
    vi.advanceTimersByTime(1000)
    expect(confirm).not.toHaveBeenCalled()
    expect(button.getAttribute('aria-describedby')).toMatch(/^catatan mw-hold-\d+$/)
    stop()
    expect(button.outerHTML).toBe('<button aria-describedby="catatan" class="">Hapus</button>')
  })
})

describe('pull to refresh', () => {
  const touch = (el: Element, type: string, y: number) => el.dispatchEvent(Object.assign(new Event(type, { bubbles: true, cancelable: true }), { touches: [{ clientY: y }] }))

  it('refreshes after a long pull from the top, and only then', async () => {
    document.body.innerHTML = '<main></main>'
    const box = $('main')
    let finish!: () => void
    const reload = vi.fn(() => new Promise<void>(resolve => (finish = resolve)))
    const stop = pullToRefresh(box, reload)
    const mark = box.querySelector<HTMLElement>('.mw-pull')!

    touch(box, 'touchstart', 100)
    touch(box, 'touchmove', 140)
    expect(mark.dataset.state).toBe('pulling')
    touch(box, 'touchend', 140)
    expect(reload).not.toHaveBeenCalled()

    touch(box, 'touchstart', 100)
    touch(box, 'touchmove', 320)
    expect(mark.dataset.state).toBe('ready')
    touch(box, 'touchend', 320)
    expect(reload).toHaveBeenCalledTimes(1)
    expect([mark.dataset.state, mark.getAttribute('aria-label')]).toEqual(['busy', 'Memuat ulang'])
    touch(box, 'touchstart', 100) // a second pull while it loads is ignored
    touch(box, 'touchmove', 320)
    touch(box, 'touchend', 320)
    expect(reload).toHaveBeenCalledTimes(1)
    finish()
    await tick()
    expect(mark.hasAttribute('aria-label')).toBe(false)

    box.scrollTop = 30 // in the middle of the list a pull is ordinary scrolling
    touch(box, 'touchstart', 100)
    touch(box, 'touchmove', 320)
    touch(box, 'touchend', 320)
    expect(reload).toHaveBeenCalledTimes(1)
    stop()
    expect(box.querySelector('.mw-pull')).toBeNull()
    expect(box.style.overscrollBehaviorY).toBe('')
  })
})

describe('reorder', () => {
  const setup = (onMove?: (from: number, to: number) => unknown) => {
    document.body.innerHTML = '<ol><li><button data-mw-handle>A</button></li><li><button data-mw-handle>B</button></li><li><button data-mw-handle>C</button></li></ol>'
    return { list: $('ol'), stop: reorder($('ol'), { onMove }) }
  }
  const said = () => document.querySelector('ol + [role=status]')!.textContent

  it('moves the child itself so that it ends at the given place', () => {
    document.body.innerHTML = '<ol><li>A</li><li>B</li><li>C</li></ol>'
    moveChild($('ol'), 0, 2)
    expect(names($('ol'))).toEqual(['B', 'C', 'A'])
    moveChild($('ol'), 2, 0)
    expect(names($('ol'))).toEqual(['A', 'B', 'C'])
  })

  it('lifts, moves and drops with the keyboard, says each step, and keeps the focus on the handle', async () => {
    const { list } = setup()
    const grip = list.querySelector<HTMLElement>('button')!
    grip.focus()
    key(grip, 'ArrowDown') // not lifted: an arrow is just an arrow
    expect(names(list)).toEqual(['A', 'B', 'C'])
    key(grip, ' ')
    expect(said()).toContain('Diangkat, posisi 1 dari 3')
    expect(grip.getAttribute('aria-pressed')).toBe('true')
    key(grip, 'ArrowDown')
    await tick()
    expect(names(list)).toEqual(['B', 'A', 'C'])
    expect(said()).toBe('Posisi 2 dari 3.')
    expect(document.activeElement).toBe(grip)
    key(grip, 'ArrowDown')
    await tick()
    key(grip, 'ArrowDown') // already last
    await tick()
    key(grip, 'Enter')
    expect(names(list)).toEqual(['B', 'C', 'A'])
    expect(said()).toBe('Diletakkan di posisi 3 dari 3.')
    expect(grip.closest('li')!.dataset.mwDragging).toBeUndefined()
  })

  it('puts it back on Escape', async () => {
    const { list } = setup()
    const grip = list.querySelector<HTMLElement>('button')!
    key(grip, ' ')
    key(grip, 'ArrowDown')
    await tick()
    key(grip, 'Escape')
    await tick()
    expect(names(list)).toEqual(['A', 'B', 'C'])
    expect(said()).toBe('Dibatalkan, kembali ke posisi 1 dari 3.')
  })

  it('drags by the handle only: the others step aside, the order changes once, at the drop', async () => {
    const onMove = vi.fn()
    const { list, stop } = setup(onMove)
    const [a, b, c] = [...list.children] as HTMLElement[]
    pointer(a!, 'pointerdown', 10) // the row, not its handle
    pointer(list, 'pointermove', 70)
    expect(list.dataset.mwSorting).toBeUndefined()
    pointer(list, 'pointerup', 70)

    pointer(a!.querySelector('button')!, 'pointerdown', 10)
    pointer(list, 'pointermove', 75) // the centre of A is now below the centre of B
    expect([a!.style.transform, b!.style.transform, c!.style.transform]).toEqual(['translateY(65px)', 'translateY(-40px)', ''])
    expect(onMove).not.toHaveBeenCalled()
    pointer(list, 'pointerup', 75)
    await tick()
    await tick()
    expect(onMove).toHaveBeenCalledExactlyOnceWith(0, 1)
    expect([a!.style.transform, b!.style.transform, list.dataset.mwSorting]).toEqual(['', '', undefined])
    stop()
    expect(document.querySelector('[role=status]')).toBeNull()
  })
})

describe('drop zone', () => {
  const file = (name: string, type: string) => new File(['x'], name, { type })
  const dragged = (el: Element, type: string, files: File[] | null, extra = {}) =>
    el.dispatchEvent(Object.assign(new Event(type, { bubbles: true, cancelable: true }), { dataTransfer: { types: files ? ['Files'] : ['text/plain'], files: files ?? [], dropEffect: '' }, ...extra }))

  it('counts enters and leaves of its children, ignores dragged text, and refuses the wrong kind', () => {
    vi.useFakeTimers()
    document.body.innerHTML = '<label><input type="file" accept="image/*,.pdf"><span>Seret</span></label>'
    const zone = $('label')
    const got = vi.fn()
    const stop = dropZone(zone, got)

    dragged(zone, 'dragenter', null)
    expect(zone.dataset.mwOver).toBeUndefined()
    dragged(zone, 'dragenter', [])
    expect([zone.dataset.mwOver, zone.dataset.mwNear]).toEqual(['', ''])
    dragged($('span'), 'dragenter', [])
    dragged($('span'), 'dragleave', [], { relatedTarget: zone })
    expect(zone.dataset.mwOver).toBe('')
    dragged(zone, 'dragleave', [], { relatedTarget: null })
    expect([zone.dataset.mwOver, zone.dataset.mwNear]).toEqual([undefined, undefined])

    dragged(zone, 'drop', [file('kandang.png', 'image/png'), file('nota.PDF', ''), file('virus.exe', 'application/x-msdownload')])
    expect(got).toHaveBeenCalledTimes(1)
    expect(got.mock.calls[0]![0].map((f: File) => f.name)).toEqual(['kandang.png']) // one file: the input is not `multiple`
    expect(zone.dataset.mwRefused).toBe('')
    vi.advanceTimersByTime(1300)
    expect(zone.dataset.mwRefused).toBeUndefined()
    stop()
    dragged(zone, 'dragenter', [])
    expect(zone.dataset.mwOver).toBeUndefined()
  })
})

describe('clocks', () => {
  it('counts whole seconds down by the clock, calls back once, and starts again', () => {
    vi.useFakeTimers({ toFake: ['setTimeout', 'clearTimeout', 'performance'] })
    document.body.innerHTML = '<p><svg><circle data-mw-ring /></svg><b data-mw-seconds></b></p>'
    const done = vi.fn()
    const clock = countdown($('p'), 3, done)
    const shown = () => $('b').textContent
    expect([shown(), $('p').getAttribute('role')]).toEqual(['3', 'timer'])
    expect(runs[0]).toMatchObject({ frames: { strokeDashoffset: [0, 1] }, options: { duration: 3000, easing: 'linear' } })
    vi.advanceTimersByTime(1010)
    expect(shown()).toBe('2')
    vi.advanceTimersByTime(2100)
    expect(shown()).toBe('0')
    expect(done).toHaveBeenCalledTimes(1)
    expect($('p').dataset.mwDone).toBe('')
    clock.restart(5)
    expect([shown(), $('p').dataset.mwDone]).toEqual(['5', undefined])
    clock.stop()
    vi.advanceTimersByTime(6000)
    expect(done).toHaveBeenCalledTimes(1)
  })

  it('lets a timed toast leave by its bar, and by a timeout where there is no stylesheet', () => {
    vi.useFakeTimers()
    document.body.innerHTML = '<div class="mw-timed"><i class="mw-timer" style="--mw-time: 4s"></i></div>'
    const done = vi.fn()
    whenTimed($('div'), done)
    vi.advanceTimersByTime(3900)
    expect(done).not.toHaveBeenCalled()
    vi.advanceTimersByTime(200)
    expect(done).toHaveBeenCalledTimes(1)
  })

  it('turns through the words a set number of times, rests under the pointer, and tells a screen reader all of them', () => {
    vi.useFakeTimers()
    document.body.innerHTML = '<h1>Untuk <span>ERP</span></h1>'
    const el = $('span')
    const stop = rotateWords(el, ['ERP', 'SDM', 'Kandang'], { every: 1000, rounds: 1 })
    const shown = () => el.querySelector('[aria-hidden] > span')!.textContent
    expect(el.lastElementChild!.textContent).toBe('ERP, SDM, Kandang')
    vi.advanceTimersByTime(1000)
    expect(shown()).toBe('SDM')
    el.dispatchEvent(new PointerEvent('pointerenter'))
    vi.advanceTimersByTime(5000)
    expect(shown()).toBe('SDM')
    el.dispatchEvent(new PointerEvent('pointerleave'))
    vi.advanceTimersByTime(2000)
    expect(shown()).toBe('ERP')
    vi.advanceTimersByTime(5000)
    expect(shown()).toBe('ERP') // one round, then it rests for good
    stop()
    expect(el.innerHTML).toBe('ERP')
  })

  it('shows the route line only for a wait that lasts', () => {
    vi.useFakeTimers()
    document.body.innerHTML = '<i class="mw-route"></i>'
    const bar = $('i')
    const line = routeProgress(bar)
    line.start()
    vi.advanceTimersByTime(100)
    line.done() // answered at once
    vi.advanceTimersByTime(500)
    expect([bar.dataset.mwLoading, runs.length]).toEqual([undefined, 0])
    line.start()
    line.start()
    vi.advanceTimersByTime(200)
    expect([bar.dataset.mwLoading, runs.length]).toEqual(['', 1])
    line.done()
    expect(bar.dataset.mwLoading).toBeUndefined()
  })
})

describe('scroll', () => {
  const sized = (el: HTMLElement, sizes: Record<string, number>) => Object.entries(sizes).forEach(([name, value]) => Object.defineProperty(el, name, { value, configurable: true, writable: true }))

  it('marks the edges that hide more, sideways and upright', () => {
    vi.useFakeTimers()
    document.body.innerHTML = '<div><span></span></div>'
    const el = $('div')
    sized(el, { scrollWidth: 500, clientWidth: 200, scrollLeft: 0 })
    const stop = scrollEdges(el)
    expect([el.hasAttribute('data-mw-start'), el.hasAttribute('data-mw-end')]).toEqual([false, true])
    sized(el, { scrollLeft: 300 })
    el.dispatchEvent(new Event('scroll'))
    vi.advanceTimersToNextFrame()
    expect([el.hasAttribute('data-mw-start'), el.hasAttribute('data-mw-end')]).toEqual([true, false])
    stop()
    expect(el.hasAttribute('data-mw-start')).toBe(false)
  })

  it('raises a bar once the page has moved under it', () => {
    vi.useFakeTimers()
    document.body.innerHTML = '<main><header></header></main>'
    const stop = raiseBar($('header'), $('main'))
    expect($('header').hasAttribute('data-mw-raised')).toBe(false)
    $('main').scrollTop = 40
    $('main').dispatchEvent(new Event('scroll'))
    vi.advanceTimersToNextFrame()
    expect($('header').hasAttribute('data-mw-raised')).toBe(true)
    stop()
    expect($('header').hasAttribute('data-mw-raised')).toBe(false)
  })
})

describe('reveal from, zoom and the rest', () => {
  it('just changes the page where there are no view transitions, and in calm mode', async () => {
    const update = vi.fn()
    await revealFrom({ x: 10, y: 10 }, update)
    expect(update).toHaveBeenCalledTimes(1)
    const start = vi.fn()
    Object.assign(document, { startViewTransition: start })
    document.documentElement.dataset.aapmAnimation = 'off'
    await revealFrom(document.body, update)
    expect(start).not.toHaveBeenCalled()
    expect(update).toHaveBeenCalledTimes(2)
    delete (document as Partial<Document>).startViewTransition
  })

  it('opens the new page as a circle that reaches the far corner, and tidies up when the browser skips it', async () => {
    Object.assign(window, { innerWidth: 1000, innerHeight: 600 })
    const update = vi.fn()
    const transition = (ready: Promise<void>) => (run: () => void) => {
      run()
      return { ready, finished: Promise.resolve() }
    }
    Object.assign(document, { startViewTransition: transition(Promise.resolve()) })
    await revealFrom({ x: 100, y: 100 }, update)
    const reach = Math.hypot(900, 500)
    expect(runs[0]).toMatchObject({ el: document.documentElement, frames: { clipPath: ['circle(0px at 100px 100px)', `circle(${reach}px at 100px 100px)`] }, options: { pseudoElement: '::view-transition-new(root)' } })
    Object.assign(document, { startViewTransition: transition(Promise.reject(new Error('skipped'))) })
    await revealFrom({ x: 0, y: 0 }, update)
    expect(update).toHaveBeenCalledTimes(2)
    expect(document.documentElement.dataset.aapmRevealing).toBeUndefined()
    delete (document as Partial<Document>).startViewTransition
  })

  it('zooms a picture in a dialog and hands everything back on Escape', async () => {
    document.body.innerHTML = '<img src="/kandang.webp" alt="Kandang A">'
    const img = $<HTMLImageElement>('img')
    const stop = zoom(img)
    expect([img.getAttribute('role'), img.tabIndex]).toEqual(['button', 0])
    key(img, 'Enter')
    const layer = $<HTMLDialogElement>('dialog.mw-zoom')
    expect([layer.open, layer.getAttribute('aria-label'), layer.querySelector('img')!.alt, layer.querySelector('button')!.getAttribute('aria-label')]).toEqual([true, 'Kandang A', 'Kandang A', 'Tutup'])
    expect(img.style.visibility).toBe('hidden')
    img.click() // already open
    expect(document.querySelectorAll('dialog')).toHaveLength(1)
    const cancel = new Event('cancel', { cancelable: true })
    layer.dispatchEvent(cancel)
    expect(cancel.defaultPrevented).toBe(true)
    runs.forEach(run => run.end())
    await tick()
    expect([document.querySelector('dialog'), img.style.visibility]).toEqual([null, ''])
    stop()
    expect([img.getAttribute('role'), img.hasAttribute('tabindex'), img.hasAttribute('aria-haspopup'), img.className]).toEqual([null, false, false, ''])
    key(img, 'Enter')
    expect(document.querySelector('dialog')).toBeNull()
  })

  it('draws a sparkline inside its box, and a flat series through the middle', () => {
    expect(sparkPath([0, 10, 5], 100, 30, 0)).toEqual({ d: 'M0 30L50 0L100 15', end: [100, 15] })
    expect(sparkPath([7, 7], 100, 30)).toEqual({ d: 'M3 15L97 15', end: [97, 15] })
    expect(sparkPath([])).toEqual({ d: '', end: [0, 0] })
  })

  it('keeps text for screen readers out of sight without help from a stylesheet', () => {
    const text = spoken('Aktifkan sekali lagi', true)
    expect([text.getAttribute('role'), text.className, text.style.clipPath, text.style.position]).toEqual(['status', '', 'inset(50%)', 'absolute'])
  })
})
