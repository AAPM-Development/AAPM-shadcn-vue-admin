// @vitest-environment happy-dom
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'

import { connection, retry, setStatus, setSync, stages, swapSkeleton, taskList, threshold } from '..'

/* ---------- A page that can be measured: happy-dom has no layout and no animations ---------- */

interface Run { el: Element, frames: Keyframe[] | PropertyIndexedKeyframes, options: KeyframeAnimationOptions, end: () => void, cancelled: boolean }
let runs: Run[] = []
/** Where an element is seen the next times it is measured, first entry first. */
const seenAt = new Map<Element, DOMRect[]>()
let tabHidden = false
let cable = true
const rect = (x: number, y: number, w: number, h: number) => ({ left: x, top: y, width: w, height: h, right: x + w, bottom: y + h, x, y, toJSON() {} }) as DOMRect
const tick = () => new Promise(resolve => setTimeout(resolve))
const $ = <T extends HTMLElement>(selector: string) => document.querySelector<T>(selector)!
const framesOf = (el: Element) => runs.filter(run => run.el === el).map(run => run.frames as PropertyIndexedKeyframes)
const endAll = () => runs.forEach(run => run.end())
const calm = () => (document.documentElement.dataset.aapmAnimation = 'off')
const live = () => [...document.querySelectorAll('[role=status]')].map(el => el.textContent)
function hideTab(hidden: boolean) {
  tabHidden = hidden
  document.dispatchEvent(new Event('visibilitychange'))
}

beforeEach(() => {
  runs = []
  tabHidden = false
  cable = true
  Object.defineProperty(document, 'hidden', { configurable: true, get: () => tabHidden })
  Object.defineProperty(navigator, 'onLine', { configurable: true, get: () => cable })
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
  // Siblings stand under each other, 40 px each, unless a test says where something is seen.
  vi.spyOn(HTMLElement.prototype, 'getBoundingClientRect').mockImplementation(function (this: HTMLElement) {
    const next = seenAt.get(this)?.shift()
    if (next)
      return next
    return rect(0, [...(this.parentElement?.children ?? [])].indexOf(this) * 40, 200, 40)
  })
})
afterEach(() => {
  vi.useRealTimers()
  vi.restoreAllMocks()
  seenAt.clear()
  document.body.replaceChildren()
  delete document.documentElement.dataset.aapmAnimation
})

describe('skeleton swap', () => {
  const page = () => {
    document.body.innerHTML = '<div class="mw-skeleton-swap" aria-busy="true"><div id="s" aria-hidden="true">…</div><div id="c" hidden>27.450</div></div><p id="after">Flock 24-07</p>'
    return [$('#s'), $('#c'), $('#after')] as const
  }

  it('fades the skeleton out and the content in, and lets what follows glide from where it stood', async () => {
    const [skeleton, content, below] = page()
    seenAt.set(below, [rect(0, 100, 200, 40), rect(0, 164, 200, 40)])
    const done = swapSkeleton(skeleton, content)
    expect(swapSkeleton(skeleton, content)).toBe(done)
    expect([skeleton.dataset.mwLeaving, content.hidden, skeleton.parentElement!.getAttribute('aria-busy')]).toEqual(['', false, 'true'])
    expect(framesOf(skeleton)).toEqual([{ opacity: [1, 0] }])
    expect(framesOf(content)).toEqual([{ opacity: [0, 1] }])
    expect(framesOf(below)).toEqual([{ transform: ['translateY(-64px)', 'none'] }])
    endAll()
    await done
    expect(document.body.innerHTML).toBe('<div class="mw-skeleton-swap"><div id="s" aria-hidden="true" hidden="">…</div><div id="c">27.450</div></div><p id="after">Flock 24-07</p>')
    expect(runs.find(run => run.el === skeleton)!.cancelled).toBe(true)
  })

  it('crossfades without travel in calm mode, and does nothing when the content already shows', async () => {
    calm()
    const [skeleton, content, below] = page()
    seenAt.set(below, [rect(0, 100, 200, 40), rect(0, 164, 200, 40)])
    const done = swapSkeleton(skeleton, content)
    expect(runs.map(run => [run.el.id, run.options.duration])).toEqual([['s', 160], ['c', 160]])
    endAll()
    await done
    runs = []
    await swapSkeleton(skeleton, content)
    expect(runs).toHaveLength(0)
  })

  it('gives way when the page asks for the skeleton again while it leaves', async () => {
    const [skeleton, content] = page()
    const done = swapSkeleton(skeleton, content)
    content.hidden = true
    endAll()
    await done
    expect([skeleton.hidden, skeleton.dataset.mwLeaving, skeleton.parentElement!.getAttribute('aria-busy')]).toEqual([false, undefined, 'true'])
  })
})

describe('sync', () => {
  const box = () => {
    document.body.innerHTML = '<div class="mw-sync"></div>'
    return $('.mw-sync')
  }

  it('builds its icon and words once, and says each state', () => {
    const el = box()
    setSync(el, 'syncing')
    setSync(el, 'error')
    expect([el.getAttribute('role'), el.dataset.state, el.querySelectorAll('svg').length, el.querySelector('[data-mw-sync-label]')!.textContent]).toEqual(['status', 'error', 1, 'Gagal menyinkronkan'])
    expect(el.querySelector('[data-mw-sync-icon]')!.getAttribute('aria-hidden')).toBe('true')
    setSync(el, 'offline', 'Luring, 12 catatan menunggu')
    expect(el.textContent).toBe('Luring, 12 catatan menunggu')
  })

  it('draws the check when done and goes back to rest after two seconds, with the resting words it was given', () => {
    vi.useFakeTimers()
    const el = box()
    setSync(el, 'idle', 'Tersimpan di perangkat')
    setSync(el, 'syncing')
    runs = []
    setSync(el, 'done', 'Terkirim 14.02')
    expect(framesOf(el.querySelector('[data-mw-glyph="done"] path')!)).toEqual([{ strokeDashoffset: [1, 0] }])
    vi.advanceTimersByTime(1999)
    expect(el.dataset.state).toBe('done')
    vi.advanceTimersByTime(1)
    expect([el.dataset.state, el.textContent]).toEqual(['idle', 'Tersimpan di perangkat'])
  })

  it('does not fall back to rest when another state came in the meantime', () => {
    vi.useFakeTimers()
    const el = box()
    setSync(el, 'done')
    vi.advanceTimersByTime(1000)
    setSync(el, 'syncing')
    vi.advanceTimersByTime(5000)
    expect(el.dataset.state).toBe('syncing')
  })

  it('rests the turning while the tab is hidden, and only as long as it syncs', () => {
    const el = box()
    setSync(el, 'syncing')
    hideTab(true)
    expect(el.hasAttribute('data-mw-paused')).toBe(true)
    hideTab(false)
    expect(el.hasAttribute('data-mw-paused')).toBe(false)
    setSync(el, 'done')
    hideTab(true)
    expect(el.hasAttribute('data-mw-paused')).toBe(false)
  })

  it('lets go of a syncing element that left the page', () => {
    const el = box()
    setSync(el, 'syncing')
    el.remove()
    hideTab(true)
    expect(el.hasAttribute('data-mw-paused')).toBe(false)
  })

  it('swaps the words with a short fade in calm mode instead of nothing', () => {
    calm()
    const el = box()
    setSync(el, 'done')
    expect(runs.map(run => [run.frames, run.options.duration])).toEqual([[{ opacity: [0, 1] }, 160], [{ opacity: [0, 1] }, 160]])
  })
})

describe('offline banner', () => {
  const HTML = '<div class="mw-offline"><div><p data-mw-text=""></p></div></div>'
  const banner = () => {
    document.body.innerHTML = HTML
    return $('.mw-offline')
  }

  it('unfolds when the connection drops, takes the good news for 2,4 s when it is back, then folds', () => {
    vi.useFakeTimers()
    const el = banner()
    const seen: boolean[] = []
    connection(el, { onChange: online => seen.push(online) })
    expect(el.dataset.state).toBeUndefined()
    cable = false
    window.dispatchEvent(new Event('offline'))
    expect([el.dataset.state, $('[data-mw-text]').textContent]).toEqual(['offline', 'Tidak ada koneksi. Perubahan disimpan di perangkat ini.'])
    expect(live()).toEqual(['Tidak ada koneksi. Perubahan disimpan di perangkat ini.'])
    cable = true
    window.dispatchEvent(new Event('online'))
    expect([el.dataset.state, $('[data-mw-text]').textContent]).toEqual(['back', 'Tersambung lagi'])
    vi.advanceTimersByTime(2399)
    expect(el.dataset.state).toBe('back')
    vi.advanceTimersByTime(1)
    expect(el.dataset.state).toBeUndefined()
    expect(seen).toEqual([false, true])
  })

  it('starts in the state the page is in, and a new drop during the good news keeps it open', () => {
    vi.useFakeTimers()
    cable = false
    const el = banner()
    connection(el, { offline: 'Luring', back: 'Daring' })
    expect([el.dataset.state, $('[data-mw-text]').textContent]).toEqual(['offline', 'Luring'])
    cable = true
    window.dispatchEvent(new Event('online'))
    vi.advanceTimersByTime(1000)
    cable = false
    window.dispatchEvent(new Event('offline'))
    vi.advanceTimersByTime(5000)
    expect(el.dataset.state).toBe('offline')
  })

  it('believes the probe, not the browser: it asks again until the server answers', async () => {
    vi.useFakeTimers()
    const el = banner()
    let reachable = false
    const probe = vi.fn(() => reachable)
    connection(el, { probe, every: 1000 })
    await vi.advanceTimersByTimeAsync(0)
    expect(el.dataset.state).toBe('offline')
    window.dispatchEvent(new Event('online'))
    await vi.advanceTimersByTimeAsync(0)
    expect(el.dataset.state).toBe('offline')
    reachable = true
    await vi.advanceTimersByTimeAsync(1000)
    expect(el.dataset.state).toBe('back')
    const asked = probe.mock.calls.length
    await vi.advanceTimersByTimeAsync(10000)
    expect(probe.mock.calls.length).toBe(asked)
    reachable = false
    el.dispatchEvent(new CustomEvent('mw-check'))
    await vi.advanceTimersByTimeAsync(0)
    expect(el.dataset.state).toBe('offline')
  })

  it('makes its own row when the banner is empty, and leaves the banner as it was found', () => {
    document.body.innerHTML = '<div class="mw-offline"></div>'
    const bare = $('.mw-offline')
    const stopBare = connection(bare)
    cable = false
    window.dispatchEvent(new Event('offline'))
    expect(bare.querySelector('div > p[data-mw-text]')!.textContent).toContain('Tidak ada koneksi')
    stopBare()
    expect(document.body.innerHTML).toBe('<div class="mw-offline"></div>')

    cable = true
    const el = banner()
    const stop = connection(el)
    cable = false
    window.dispatchEvent(new Event('offline'))
    stop()
    expect(document.body.innerHTML).toBe(HTML)
    cable = true
    window.dispatchEvent(new Event('online'))
    expect(document.body.innerHTML).toBe(HTML)
  })
})

describe('status change', () => {
  const chip = () => {
    document.body.innerHTML = '<span class="mw-status" data-tone="warning"><i></i><span data-mw-label="">Menunggu persetujuan</span></span>'
    return $('.mw-status')
  }

  it('crossfades the label, pulses the dot and clips a copy of the surface from the old size to the new', async () => {
    const el = chip()
    // Right-aligned: the chip shrinks from 160 to 60 px, its left edge moves.
    seenAt.set(el, [rect(40, 0, 160, 24), rect(140, 0, 60, 24)])
    const done = setStatus(el, 'success', 'Lunas')
    expect([el.dataset.tone, el.querySelector('[data-mw-label]')!.textContent, el.dataset.mwResizing]).toEqual(['success', 'Lunas', ''])
    const ghost = el.querySelector<HTMLElement>('[data-mw-ghost]')!
    const surface = el.querySelector<HTMLElement>('[data-mw-surface]')!
    expect([ghost.textContent, ghost.getAttribute('aria-hidden')]).toEqual(['Menunggu persetujuan', 'true'])
    expect([surface.style.left, surface.style.width]).toEqual(['-100px', '160px'])
    expect(framesOf(surface)[0]!.clipPath).toEqual(['inset(0px 0px 0px 0px round 0px)', 'inset(0px 0px 0px 100px round 0px)'])
    expect(framesOf(ghost)).toEqual([{ opacity: [1, 0] }])
    expect(framesOf(el.querySelector('i')!)).toEqual([{ transform: ['scale(1)', 'scale(1.7)', 'scale(1)'] }])
    endAll()
    await done
    expect(document.body.innerHTML).toBe('<span class="mw-status" data-tone="success"><i></i><span data-mw-label="">Lunas</span></span>')
  })

  it('does nothing for the state it is in, and makes its parts from a chip that only holds text', async () => {
    const el = chip()
    await setStatus(el, 'warning', 'Menunggu persetujuan')
    expect(runs).toHaveLength(0)
    document.body.innerHTML = '<span class="mw-status" data-tone="info">Disetujui</span>'
    const bare = $('.mw-status')
    const done = setStatus(bare, 'info', 'Dikirim')
    expect(framesOf(bare.querySelector('i')!)).toHaveLength(0)
    endAll()
    await done
    expect(bare.outerHTML).toBe('<span class="mw-status" data-tone="info"><i aria-hidden="true"></i><span data-mw-label="">Dikirim</span></span>')
  })

  it('starts again from what is left of a change that was still running, and leaves one copy at most', async () => {
    const el = chip()
    seenAt.set(el, [rect(0, 0, 160, 24), rect(0, 0, 60, 24)])
    const first = setStatus(el, 'success', 'Lunas')
    const old = el.querySelector<HTMLElement>('[data-mw-surface]')!
    // Half way: the copy is 160 px wide and 50 px of it are clipped away.
    seenAt.set(old, [rect(0, 0, 160, 24)])
    vi.spyOn(window, 'getComputedStyle').mockImplementation(node => ({ clipPath: node === old ? 'inset(0px 50px 0px 0px round 12px)' : 'none', borderRadius: '12px' }) as CSSStyleDeclaration)
    seenAt.set(el, [rect(0, 0, 90, 24)])
    const second = setStatus(el, 'danger', 'Jatuh tempo')
    await first
    expect(el.querySelectorAll('[data-mw-surface]')).toHaveLength(1)
    expect(el.querySelectorAll('[data-mw-ghost]')).toHaveLength(1)
    expect(framesOf(el.querySelector('[data-mw-surface]')!)[0]!.clipPath).toEqual(['inset(0px 0px 0px 0px round 12px)', 'inset(0px 20px 0px 0px round 12px)'])
    endAll()
    await second
    expect(el.outerHTML).toBe('<span class="mw-status" data-tone="danger"><i></i><span data-mw-label="">Jatuh tempo</span></span>')
  })

  it('only fades the label in calm mode: no travelling surface, no pulse', async () => {
    calm()
    const el = chip()
    seenAt.set(el, [rect(0, 0, 160, 24), rect(0, 0, 60, 24)])
    const done = setStatus(el, 'success', 'Lunas')
    expect(el.querySelector('[data-mw-surface]')).toBeNull()
    expect(runs.map(run => [run.frames, run.options.duration])).toEqual([[{ opacity: [1, 0] }, 160], [{ opacity: [0, 1] }, 160]])
    endAll()
    await done
    expect(el.querySelector('[data-mw-ghost]')).toBeNull()
  })
})

describe('checklist', () => {
  const HTML = '<ol class="mw-tasks"><li>Membaca berkas</li><li>Memeriksa 1.240 baris</li><li data-state="done">Menyimpan</li></ol><p>Selesai dalam 2 menit</p>'
  const list = () => {
    document.body.innerHTML = HTML
    return $('ol')
  }
  const states = (ol: Element) => [...ol.children].map(li => [li.getAttribute('data-state'), li.getAttribute('aria-current')])

  it('gives every step a mark, marks the running one as current and draws the check of a finished one', async () => {
    const ol = list()
    const job = taskList(ol)
    expect(ol.querySelectorAll('li > [data-mw-mark][aria-hidden=true]')).toHaveLength(3)
    job.start(0)
    expect(states(ol)).toEqual([['running', 'step'], [null, null], ['done', null]])
    await tick()
    expect(live()).toEqual(['Membaca berkas: sedang berjalan'])
    job.done(0)
    job.start(1)
    expect(states(ol)).toEqual([['done', null], ['running', 'step'], ['done', null]])
    expect(framesOf(ol.children[0]!.querySelector('[data-mw-glyph=check]')!)).toEqual([{ strokeDashoffset: [1, 0] }])
    await tick()
    expect(live()).toEqual(['Membaca berkas: selesai. Memeriksa 1.240 baris: sedang berjalan'])
    job.done(0)
    await tick()
    expect(live()).toEqual(['Membaca berkas: selesai. Memeriksa 1.240 baris: sedang berjalan'])
  })

  it('writes the reason under a failed step, moves what follows aside for it, and takes it away on a new start', async () => {
    const ol = list()
    const job = taskList(ol)
    job.start(1)
    await tick()
    const [last, note] = [ol.children[2] as HTMLElement, $('p')]
    seenAt.set(last, [rect(0, 80, 200, 40), rect(0, 100, 200, 40)])
    seenAt.set(note, [rect(0, 120, 200, 40), rect(0, 140, 200, 40)])
    runs = []
    job.fail(1, 'Baris 318 tidak punya tanggal')
    const why = ol.children[1]!.querySelector('[data-mw-task-error]')!
    expect([why.textContent, ol.children[1]!.getAttribute('aria-current')]).toEqual(['Baris 318 tidak punya tanggal', null])
    expect(framesOf(last)).toEqual([{ transform: ['translateY(-20px)', 'none'] }])
    expect(framesOf(note)).toEqual([{ transform: ['translateY(-20px)', 'none'] }])
    expect(framesOf(ol.children[1]!.querySelector('[data-mw-glyph=cross]')!)).toHaveLength(1)
    await tick()
    expect(live()).toEqual(['Memeriksa 1.240 baris: gagal. Baris 318 tidak punya tanggal'])
    job.start(1)
    expect(ol.querySelector('[data-mw-task-error]')).toBeNull()
  })

  it('rests the waiting mark in a hidden tab only while a step runs, and says its news in the words it was given', async () => {
    const ol = list()
    const job = taskList(ol, { done: 'beres' })
    job.start(0)
    await tick()
    hideTab(true)
    expect(ol.hasAttribute('data-mw-paused')).toBe(true)
    hideTab(false)
    job.done(0)
    hideTab(true)
    expect(ol.hasAttribute('data-mw-paused')).toBe(false)
    await tick()
    expect(live()).toEqual(['Membaca berkas: beres'])
  })

  it('fades instead of drawing or gliding in calm mode', () => {
    calm()
    const ol = list()
    const job = taskList(ol)
    seenAt.set(ol.children[2] as HTMLElement, [rect(0, 80, 200, 40), rect(0, 100, 200, 40)])
    job.fail(1, 'Berkas rusak')
    expect(runs.map(run => [run.frames, run.options.duration])).toEqual([[{ opacity: [0, 1] }, 160], [{ opacity: [0, 1] }, 160]])
  })

  it('leaves the list as it was found', async () => {
    const ol = list()
    const job = taskList(ol)
    job.start(0)
    job.fail(1, 'Berkas rusak')
    job.done(2)
    job.stop()
    await tick()
    expect(document.body.innerHTML).toBe(HTML)
    hideTab(true)
    expect(document.body.innerHTML).toBe(HTML)
  })
})

describe('progress in stages', () => {
  const HTML = '<div class="mw-stages" aria-label="Impor"><span>Unggah</span><span>Periksa</span><span style="color: red;">Simpan</span></div>'
  const bar = () => {
    document.body.innerHTML = HTML
    return $('.mw-stages')
  }
  const shares = (el: Element) => [...el.children].map(part => [(part as HTMLElement).style.getPropertyValue('--mw-share'), part.getAttribute('data-state')])
  const aria = (el: Element) => ['role', 'aria-valuemin', 'aria-valuemax', 'aria-valuenow', 'aria-valuetext'].map(name => el.getAttribute(name))

  it('fills the stages in turn and speaks of the whole and of the running stage', () => {
    const el = bar()
    const progress = stages(el)
    progress.set(1, 0.4)
    expect(shares(el)).toEqual([['1', 'done'], ['0.4', 'current'], ['0', null]])
    expect(aria(el)).toEqual(['progressbar', '0', '100', '47', 'Periksa, 40%'])
    expect([...el.children].map(part => (part as HTMLElement).style.getPropertyValue('--mw-delay'))).toEqual(['', '40ms', ''])
    progress.set(2, 1)
    expect(shares(el)).toEqual([['1', 'done'], ['1', 'done'], ['1', 'done']])
    expect(aria(el).slice(3)).toEqual(['100', 'Selesai'])
  })

  it('goes back from the far end, and keeps what it is given inside its bounds', () => {
    const el = bar()
    const progress = stages(el)
    progress.set(2, 0.5)
    progress.set(0, 0.5)
    expect([...el.children].map(part => (part as HTMLElement).style.getPropertyValue('--mw-delay'))).toEqual(['80ms', '40ms', ''])
    progress.set(9, 7)
    expect(aria(el).slice(3)).toEqual(['100', 'Selesai'])
    progress.set(-3, Number.NaN)
    expect(shares(el)).toEqual([['0', 'current'], ['0', null], ['0', null]])
    expect(aria(el).slice(3)).toEqual(['0', 'Unggah, 0%'])
  })

  it('leaves the bar as it was found', () => {
    const el = bar()
    const progress = stages(el)
    progress.set(1, 0.4)
    progress.stop()
    expect(document.body.innerHTML).toBe(HTML)
  })
})

describe('retry', () => {
  const HTML = '<button id="before">Saring</button><div id="panel"><p data-mw-countdown="">Gagal dimuat</p><button data-mw-retry=""><span data-mw-retry-icon=""></span>Coba sekarang</button><button data-mw-cancel="">Batal</button></div><button id="after">Ekspor</button>'
  const clock = () => vi.useFakeTimers({ toFake: ['setTimeout', 'clearTimeout', 'performance'] })
  const panel = () => {
    document.body.innerHTML = HTML
    return $('#panel')
  }
  const note = () => $('[data-mw-countdown]').textContent

  it('counts down in sight, tries, and waits longer after each failure until only the button is left', async () => {
    clock()
    const el = panel()
    const attempt = vi.fn(() => Promise.reject(new Error('timeout')))
    retry(el, attempt)
    expect([note(), el.dataset.state, $('[data-mw-cancel]').hidden]).toEqual(['Mencoba lagi dalam 2 detik', 'waiting', false])
    await vi.advanceTimersByTimeAsync(1010)
    expect(note()).toBe('Mencoba lagi dalam 1 detik')
    expect(attempt).not.toHaveBeenCalled()
    await vi.advanceTimersByTimeAsync(1010)
    expect(attempt).toHaveBeenCalledTimes(1)
    expect(note()).toBe('Mencoba lagi dalam 5 detik')
    expect(live()).toEqual(['Belum berhasil. Mencoba lagi dalam 5 detik'])
    await vi.advanceTimersByTimeAsync(5020)
    expect([attempt.mock.calls.length, note()]).toEqual([2, 'Mencoba lagi dalam 15 detik'])
    await vi.advanceTimersByTimeAsync(15020)
    expect([attempt.mock.calls.length, note(), el.dataset.state, $('[data-mw-cancel]').hidden]).toEqual([3, 'Belum berhasil. Coba lagi nanti.', 'failed', true])
    await vi.advanceTimersByTimeAsync(60000)
    expect(attempt).toHaveBeenCalledTimes(3)
  })

  it('never tries twice at once: the button, now() and the countdown all meet one attempt', async () => {
    clock()
    const el = panel()
    let settle!: () => void
    const attempt = vi.fn(() => new Promise<void>((_, reject) => (settle = () => reject(new Error('no')))))
    const word = retry(el, attempt)
    $('[data-mw-retry]').click()
    await vi.advanceTimersByTimeAsync(0)
    expect([el.dataset.state, el.getAttribute('aria-busy'), $('[data-mw-retry]').getAttribute('aria-disabled'), note()]).toEqual(['trying', 'true', 'true', 'Mencoba lagi'])
    expect(framesOf($('[data-mw-retry-icon]'))).toEqual([{ transform: ['rotate(0deg)', 'rotate(360deg)'] }])
    word.now()
    $('[data-mw-retry]').click()
    await vi.advanceTimersByTimeAsync(3000)
    expect(attempt).toHaveBeenCalledTimes(1)
    settle()
    await vi.advanceTimersByTimeAsync(0)
    expect([el.getAttribute('aria-busy'), $('[data-mw-retry]').getAttribute('aria-disabled'), note()]).toEqual([null, null, 'Mencoba lagi dalam 5 detik'])
  })

  it('rests the countdown while the tab is hidden and goes on with what was left', async () => {
    clock()
    const attempt = vi.fn(() => Promise.reject(new Error('no')))
    retry(panel(), attempt)
    await vi.advanceTimersByTimeAsync(500)
    hideTab(true)
    await vi.advanceTimersByTimeAsync(60000)
    expect(attempt).not.toHaveBeenCalled()
    hideTab(false)
    await vi.advanceTimersByTimeAsync(1400)
    expect(attempt).not.toHaveBeenCalled()
    await vi.advanceTimersByTimeAsync(150)
    expect(attempt).toHaveBeenCalledTimes(1)
  })

  it('can be cancelled: no more automatic tries, the focus stays on a button, the button still works', async () => {
    clock()
    const el = panel()
    const attempt = vi.fn(() => Promise.reject(new Error('no')))
    retry(el, attempt)
    $('[data-mw-cancel]').focus()
    $('[data-mw-cancel]').click()
    expect([el.dataset.state, note(), $('[data-mw-cancel]').hidden, document.activeElement]).toEqual(['idle', 'Percobaan otomatis dihentikan', true, $('[data-mw-retry]')])
    await vi.advanceTimersByTimeAsync(30000)
    expect(attempt).not.toHaveBeenCalled()
    $('[data-mw-retry]').click()
    await vi.advanceTimersByTimeAsync(0)
    expect([attempt.mock.calls.length, el.dataset.state, note()]).toEqual([1, 'failed', 'Belum berhasil'])
  })

  it('fades the panel out on success, hides it, and hands the focus to the next control', async () => {
    clock()
    const el = panel()
    vi.spyOn(HTMLElement.prototype, 'getClientRects').mockReturnValue([rect(0, 0, 10, 10)] as unknown as DOMRectList)
    const onSuccess = vi.fn()
    retry(el, () => Promise.resolve('ok'), { onSuccess })
    $('[data-mw-retry]').focus()
    $('[data-mw-retry]').click()
    await vi.advanceTimersByTimeAsync(0)
    expect(framesOf(el)).toEqual([{ opacity: [1, 0] }])
    expect([el.hidden, onSuccess.mock.calls.length]).toEqual([false, 0])
    endAll()
    await vi.advanceTimersByTimeAsync(0)
    expect([el.hidden, onSuccess.mock.calls.length, document.activeElement?.id, live()]).toEqual([true, 1, 'after', ['Berhasil']])
  })

  it('makes the countdown line when the panel has none, and leaves the panel as it was found', async () => {
    clock()
    document.body.innerHTML = '<div id="panel"><button>Coba lagi</button></div>'
    const bare = $('#panel')
    const stopBare = retry(bare, () => Promise.reject(new Error('no'))).stop
    expect(bare.querySelector('p[data-mw-countdown]')!.textContent).toBe('Mencoba lagi dalam 2 detik')
    stopBare()
    expect(document.body.innerHTML).toBe('<div id="panel"><button>Coba lagi</button></div>')

    const el = panel()
    const attempt = vi.fn(() => Promise.resolve())
    const word = retry(el, attempt, { auto: false })
    expect(el.dataset.state).toBe('idle')
    word.now()
    word.stop()
    endAll()
    await vi.advanceTimersByTimeAsync(60000)
    expect(document.body.innerHTML).toBe(HTML)
    $('[data-mw-retry]').click()
    hideTab(true)
    await vi.advanceTimersByTimeAsync(0)
    expect(attempt).toHaveBeenCalledTimes(1)
  })
})

describe('threshold', () => {
  const card = () => {
    document.body.innerHTML = '<div id="card"><b>28,4</b><p data-mw-reason=""></p></div>'
    return $('#card')
  }
  const reason = () => $('[data-mw-reason]')

  it('sets the state it finds without a sound, pulses once on the crossing and stands still while it stays outside', () => {
    const el = card()
    threshold(el, 28.4, { max: 30 }, { unit: '°C' })
    expect([el.dataset.mwBreach, reason().textContent, reason().getAttribute('role'), runs.length]).toEqual([undefined, '', 'status', 0])
    threshold(el, 31.2, { max: 30 }, { unit: '°C' })
    expect([el.dataset.mwBreach, reason().textContent]).toEqual(['max', 'Di atas 30 °C'])
    expect(framesOf(el)).toEqual([{ transform: ['scale(1)', 'scale(1.03)', 'scale(1)'] }])
    expect(framesOf(reason())).toEqual([{ opacity: [0, 1] }])
    threshold(el, 31.6, { max: 30 }, { unit: '°C' })
    threshold(el, 33, { max: 30 }, { unit: '°C' })
    expect(runs).toHaveLength(2)
    threshold(el, 29.1, { max: 30 }, { unit: '°C' })
    expect([el.dataset.mwBreach, reason().textContent, runs.length]).toEqual([undefined, '', 2])
  })

  it('knows the lower limit, writes limits the Indonesian way, and a card that starts outside does not pulse', () => {
    const el = card()
    threshold(el, 80.2, { min: 85.5, max: 1250.5 }, { unit: '%' })
    expect([el.dataset.mwBreach, reason().textContent, runs.length]).toEqual(['min', 'Di bawah 85,5 %', 0])
    threshold(el, 1300, { min: 85.5, max: 1250.5 }, { above: limit => `Lebih dari ${limit}` })
    expect([el.dataset.mwBreach, reason().textContent, runs.length]).toEqual(['max', 'Lebih dari 1.250,5', 2])
  })

  it('makes the line of the reason when the card has none, and keeps the reason without the pulse in calm mode', () => {
    calm()
    document.body.innerHTML = '<div id="card"><b>28,4</b></div>'
    const el = $('#card')
    threshold(el, 28.4, { max: 30 })
    expect(el.innerHTML).toBe('<b>28,4</b><p data-mw-reason="" role="status"></p>')
    threshold(el, 30.5, { max: 30 })
    expect([reason().textContent, el.dataset.mwBreach]).toEqual(['Di atas 30', 'max'])
    expect(runs.map(run => [run.el, run.frames, run.options.duration])).toEqual([[reason(), { opacity: [0, 1] }, 160]])
  })
})
