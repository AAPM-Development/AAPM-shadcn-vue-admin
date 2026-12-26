// @vitest-environment happy-dom

import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'

import { WORDS } from '../catalog'
import * as more from '../more'
import { matchWords } from '../typography/change'

const $ = <T extends HTMLElement = HTMLElement>(selector: string) => document.querySelector<T>(selector)!
const page = (html: string) => (document.body.innerHTML = html)
const key = (el: Element, name: string, more: KeyboardEventInit = {}) => el.dispatchEvent(new KeyboardEvent('keydown', { key: name, bubbles: true, cancelable: true, ...more }))
function type(el: HTMLInputElement | HTMLTextAreaElement, value: string) {
  el.value = value
  el.dispatchEvent(new Event('input', { bubbles: true }))
}
const tick = (ms = 0) => vi.advanceTimersByTimeAsync(ms)

beforeEach(() => {
  vi.useFakeTimers({ toFake: ['setTimeout', 'clearTimeout', 'setInterval', 'clearInterval', 'Date', 'performance', 'requestAnimationFrame', 'cancelAnimationFrame'] })
  vi.setSystemTime(new Date('2026-12-26T09:00:00+07:00'))
  // Every animation is over at once: what the words leave behind is what is tested here.
  Element.prototype.animate = vi.fn(() => ({ finished: Promise.resolve(), cancel() {}, finish() {} })) as never
  vi.stubGlobal('IntersectionObserver', undefined)
})
afterEach(() => {
  document.body.replaceChildren()
  vi.unstubAllGlobals()
  vi.restoreAllMocks()
  vi.useRealTimers()
})

describe('catalog', () => {
  it('has more than two hundred words, each with one id, a name, when to use it and when not', () => {
    expect(WORDS.length).toBeGreaterThanOrEqual(200)
    expect(new Set(WORDS.map(word => word.id)).size).toBe(WORDS.length)
    for (const word of WORDS) {
      expect(word.use.length, word.id).toBeGreaterThan(15)
      expect(word.avoid.length, word.id).toBeGreaterThan(5)
      expect(word.code, word.id).not.toBe('')
    }
  })
})

describe('text', () => {
  it('ends a split flap and a diff as plain text, also when a second one overtakes the first', async () => {
    page('<b>BA 1111 AA</b><p>dua karung mulai Senin</p>')
    void more.splitFlap($('b'), 'BA 2222 BB')
    const last = more.splitFlap($('b'), 'BM 7730 AU')
    expect($('b').querySelector('span')!.textContent).toBe('BM 7730 AU')
    await tick(1000)
    await last
    expect($('b').innerHTML).toBe('BM 7730 AU')
    const edit = more.diffText($('p'), 'satu karung mulai Rabu')
    await tick(1000)
    await edit
    expect($('p').innerHTML).toBe('satu karung mulai Rabu')
  })

  it('knows which words of an edited text stayed', () => {
    expect(matchWords(['a', 'b', 'c'], ['x', 'b', 'c', 'c'])).toEqual([-1, 1, 2, -1])
  })

  it('marks matches whatever the case or accents, and hands the text back untouched', () => {
    page('<ul><li>Kafé Pakan</li><li>PAKAN dan <b>pa</b>kan</li></ul>')
    const before = $('ul').innerHTML
    const marks = more.markMatches($('ul'), 'pakan')
    expect(marks.count).toBe(2)
    expect([...document.querySelectorAll('mark')].map(mark => mark.textContent)).toEqual(['Pakan', 'PAKAN'])
    expect(more.markMatches($('ul'), 'KAFE').count).toBe(1)
    more.markMatches($('ul'), '').clear()
    expect($('ul').innerHTML).toBe(before)
  })

  it('keeps a time true for as long as the page is open', async () => {
    page('<time datetime="2026-12-26T08:59:30+07:00"></time>')
    const stop = more.liveTime($<HTMLTimeElement>('time'))
    expect($('time').textContent).toBe('baru saja')
    await tick(31_000)
    expect($('time').textContent).toBe('1 menit lalu')
    await tick(60 * 60_000)
    expect($('time').textContent).toBe('1 jam lalu')
    await tick(25 * 60 * 60_000)
    expect($('time').textContent).toBe('kemarin')
    stop()
    expect(vi.getTimerCount()).toBe(0)
  })

  it('covers a secret again by itself, and never shows an answer that came too late', async () => {
    page('<span><b data-mw-secret>•••• 4821</b><button></button></span>')
    let answer = (_: string) => {}
    more.secret($('span'), () => new Promise(resolve => (answer = resolve)))
    $('button').click()
    window.dispatchEvent(new Event('blur'))
    answer('1400 4821')
    await tick()
    expect($('b').textContent).toBe('•••• 4821')
    $('button').click()
    answer('1400 4821')
    await tick()
    expect($('b').textContent).toBe('1400 4821')
    await tick(10_000)
    expect($('b').textContent).toBe('•••• 4821')
  })
})

describe('fields', () => {
  it('adds, refuses and removes tags, and posts them', async () => {
    page('<form><div data-name="bahan"><input></div></form>')
    const changed = vi.fn()
    more.tagInput($('div'), { tags: ['Jagung'], onChange: changed })
    const field = $<HTMLInputElement>('input:not([type="hidden"])')
    type(field, 'Dedak, Konsentrat, jagung,')
    expect(new FormData($<HTMLFormElement>('form')).getAll('bahan')).toEqual(['Jagung', 'Dedak', 'Konsentrat'])
    key(field, 'Backspace')
    expect(document.querySelectorAll('.mw-tag')).toHaveLength(3)
    key(field, 'Backspace')
    await tick()
    expect(changed).toHaveBeenLastCalledWith(['Jagung', 'Dedak'])
    $('[aria-label="Hapus Jagung"]').click()
    expect(document.activeElement!.getAttribute('aria-label')).toBe('Hapus Dedak')
  })

  it('keeps one checkbox in step with many, and sets them all at once', () => {
    page('<input id="all" type="checkbox"><p><input type="checkbox" checked><input type="checkbox"><input type="checkbox" disabled></p>')
    const boxes = () => [...document.querySelectorAll<HTMLInputElement>('p input')]
    const changed = vi.fn()
    $('p').addEventListener('change', changed)
    more.selectAll($<HTMLInputElement>('#all'), boxes)
    const all = $<HTMLInputElement>('#all')
    expect(all.indeterminate).toBe(true)
    all.click()
    expect(boxes().map(box => box.checked)).toEqual([true, true, false])
    expect(changed).toHaveBeenCalledTimes(1)
    boxes()[0]!.click()
    expect([all.checked, all.indeterminate]).toEqual([false, true])
  })

  it('ties a server message to its field, and leaves nothing behind when idle', () => {
    page('<div class="mw-field"><input aria-describedby="bantuan"><span data-mw-slot></span></div>')
    const before = document.body.innerHTML
    more.fieldState($('div'), 'checking')
    more.fieldState($('div'), 'invalid', 'Kode sudah dipakai')
    const note = $('.mw-field-note')
    expect(note.textContent).toBe('Kode sudah dipakai')
    expect($('input').getAttribute('aria-describedby')).toBe(`bantuan ${note.id}`)
    expect($('input').getAttribute('aria-invalid')).toBe('true')
    more.fieldState($('div'), 'idle')
    expect(document.body.innerHTML).toBe(before)
  })

  it('covers a password when the form is sent', () => {
    page('<form><input type="password" value="rahasia"><button type="button"></button></form>')
    more.peekPassword($<HTMLInputElement>('input'), $<HTMLButtonElement>('button'))
    $('button').click()
    expect($<HTMLInputElement>('input').type).toBe('text')
    $('form').dispatchEvent(new Event('submit', { bubbles: true, cancelable: true }))
    expect($<HTMLInputElement>('input').type).toBe('password')
  })
})

describe('forms', () => {
  it('saves in place, stays open with the reason when that fails, and gives the old value back on Escape', async () => {
    page('<h1>Kandang B</h1>')
    const save = vi.fn(async (value: string) => {
      if (value === 'X')
        throw new Error('Terlalu pendek')
    })
    more.inlineEdit($('h1'), save)
    $('h1').click()
    $<HTMLInputElement>('input').value = 'X'
    key($('input'), 'Enter')
    await tick()
    expect($('.mw-edit-note').textContent).toBe('Terlalu pendek')
    key($('input'), 'Escape')
    expect($('h1').textContent).toBe('Kandang B')
    key($('h1'), 'F2')
    $<HTMLInputElement>('input').value = 'Kandang C'
    key($('input'), 'Enter')
    await tick()
    expect($('h1').textContent).toBe('Kandang C')
    expect(save).toHaveBeenCalledTimes(2)
  })

  it('does not post the fields of an answer that was not given, and keeps what was typed in them', () => {
    page('<form><input type="checkbox" name="lain"><div><input name="alamat" value="Jl. A"><input name="kota" disabled></div></form>')
    more.revealFields($<HTMLInputElement>('[name=lain]'), $('div'))
    const posted = () => [...new FormData($<HTMLFormElement>('form')).keys()]
    expect(posted()).toEqual([])
    $('[name=lain]').click()
    expect(posted()).toEqual(['lain', 'alamat'])
    expect($<HTMLInputElement>('[name=kota]').disabled).toBe(true)
  })

  it('stops a form with mistakes, goes to the first, and lets each message leave when its field is right', () => {
    page('<form><div data-mw-errors></div><label for="a">Nama</label><input id="a" required data-error="Isi namanya"><input id="b" required aria-label="Berat"></form>')
    const sent = vi.fn((event: Event) => event.preventDefault())
    more.firstError($<HTMLFormElement>('form'))
    $('form').addEventListener('submit', sent)
    const send = () => $('form').dispatchEvent(new Event('submit', { bubbles: true, cancelable: true }))
    send()
    expect(sent).not.toHaveBeenCalled()
    expect(document.activeElement).toBe($('#a'))
    expect([...document.querySelectorAll('[data-mw-errors] a')].map(link => link.textContent)[0]).toBe('Nama: Isi namanya')
    type($<HTMLInputElement>('#a'), 'UD')
    expect(document.querySelectorAll('.mw-error-note')).toHaveLength(1)
    type($<HTMLInputElement>('#b'), '5')
    expect($('[data-mw-errors]').hidden).toBe(true)
    send()
    expect(sent).toHaveBeenCalledTimes(1)
  })

  it('never saves twice at a time, saves what changed meanwhile, and guards the page until it is safe', async () => {
    page('<form><input name="catatan"><span data-mw-autosave>Draf</span></form>')
    const waiting: { resolve: () => void, reject: () => void, text: string }[] = []
    more.autosave($<HTMLFormElement>('form'), data => new Promise<void>((resolve, reject) => waiting.push({ resolve, reject, text: String(data.get('catatan')) })))
    const leave = () => {
      const event = new Event('beforeunload', { cancelable: true })
      window.dispatchEvent(event)
      return !event.defaultPrevented
    }
    expect(leave()).toBe(true)
    type($<HTMLInputElement>('input'), 'a')
    await tick(800)
    type($<HTMLInputElement>('input'), 'ab')
    await tick(800)
    expect(waiting.map(one => one.text)).toEqual(['a'])
    expect($('span').textContent).toBe('Menyimpan…')
    waiting[0]!.resolve()
    await tick()
    expect(waiting.map(one => one.text)).toEqual(['a', 'ab'])
    expect(leave()).toBe(false)
    waiting[1]!.reject()
    await tick()
    expect($('span').textContent).toBe('Gagal menyimpan Coba lagi')
    expect(leave()).toBe(false)
    $('span button').click()
    await tick()
    waiting[2]!.resolve()
    await tick()
    expect($('span').textContent).toMatch(/^Tersimpan \d\d\.\d\d$/)
    expect(leave()).toBe(true)
  })

  it('shows the bar only while something differs, and brings the old values back', async () => {
    page('<form><input name="jam" value="20.00"><input type="checkbox" name="ingat" checked></form><div><button data-mw-undo>Urungkan</button></div>')
    const bar = more.unsavedBar($<HTMLFormElement>('form'), $('div'))
    const [time, remind] = document.querySelectorAll('input')
    type(time!, '21.00')
    expect(bar.guard()).toBe(false)
    type(time!, '20.00')
    expect(bar.guard()).toBe(true)
    remind!.click()
    type(time!, '19.00')
    $('[data-mw-undo]').click()
    expect([time!.value, remind!.checked, bar.guard()]).toEqual(['20.00', true, true])
    type(time!, '18.00')
    bar.markSaved()
    expect(bar.guard()).toBe(true)
  })

  it('does not go on past a step that is not right', async () => {
    page('<form><ol data-mw-steps><li>1</li><li>2</li></ol><section data-mw-step><h2>Satu</h2><input name="a" required></section><section data-mw-step><h2>Dua</h2><input name="b" value="2"></section></form>')
    const flow = more.wizard($('form'))
    expect(flow.next()).toBe(false)
    $<HTMLInputElement>('[name=a]').value = '1'
    expect(flow.next()).toBe(true)
    await tick()
    const [one, two] = document.querySelectorAll<HTMLElement>('section')
    expect([one!.hidden, two!.hidden]).toEqual([true, false])
    expect(document.activeElement!.textContent).toBe('Dua')
    expect($('[aria-current="step"]').textContent).toBe('2')
    expect([...new FormData($<HTMLFormElement>('form')).keys()]).toEqual(['a', 'b'])
  })
})

describe('hands and lists', () => {
  it('moves a card to the next list with the keyboard, and back on Escape', async () => {
    page('<main><div data-mw-list aria-label="Rencana"><b data-mw-card>A</b><b data-mw-card>B</b></div><div data-mw-list aria-label="Selesai"></div></main>')
    more.dragBetween($('main'))
    const texts = () => [...document.querySelectorAll('[data-mw-list]')].map(list => list.textContent)
    const card = $('[data-mw-card]')
    card.focus()
    key(card, ' ')
    key(card, 'ArrowRight')
    await tick()
    expect(texts()).toEqual(['B', 'A'])
    key(card, 'Escape')
    await tick()
    expect(texts()).toEqual(['AB', ''])
    key(card, ' ')
    key(card, 'ArrowRight')
    await tick()
    key(card, ' ')
    await tick()
    expect(texts()).toEqual(['B', 'A'])
    expect($('[role=status]').textContent).toBe('Diletakkan di Selesai, posisi 1 dari 1.')
  })

  it('scrubs a number in steps, within its limits', () => {
    page('<label>Pakan</label><input type="number" value="100" min="90" max="112" step="0.5">')
    const input = $<HTMLInputElement>('input')
    const changed = vi.fn()
    input.addEventListener('change', changed)
    more.scrubNumber($('label'), input)
    const pointer = (name: string, clientX: number) => $('label').dispatchEvent(new PointerEvent(name, { bubbles: true, pointerId: 1, clientX }))
    pointer('pointerdown', 0)
    pointer('pointermove', 12)
    expect(input.value).toBe('101.5')
    pointer('pointermove', 900)
    pointer('pointerup', 900)
    expect(input.value).toBe('112')
    expect(changed).toHaveBeenCalledTimes(1)
  })

  it('selects with the keyboard as a list box does', () => {
    page('<div><i data-mw-item>1</i><i data-mw-item>2</i><i data-mw-item>3</i></div>')
    const chosen = vi.fn()
    more.dragSelect($('div'), { onChange: all => chosen(all.map(el => el.textContent).join('')) })
    const items = [...document.querySelectorAll<HTMLElement>('i')]
    items[0]!.focus()
    key(items[0]!, 'ArrowRight', { shiftKey: true })
    expect(chosen).toHaveBeenLastCalledWith('12')
    expect(document.activeElement).toBe(items[1])
    key(items[1]!, 'a', { ctrlKey: true })
    expect(chosen).toHaveBeenLastCalledWith('123')
    key(items[1]!, 'Escape')
    expect(chosen).toHaveBeenLastCalledWith('')
  })
})

describe('sensors', () => {
  it('says what it measures', () => {
    page('<b aria-label="Silo"></b><i></i><u aria-label="Baterai"></u>')
    more.setLevel($('b'), 0.14, { detail: '0,7 ton' })
    expect([$('b').getAttribute('aria-valuetext'), $('b').hasAttribute('data-low')]).toEqual(['14%, 0,7 ton', true])
    more.setSignal($('i'), 3)
    expect($('i').getAttribute('aria-label')).toBe('Sinyal 3 dari 4')
    more.setSignal($('i'), 0)
    expect($('i').querySelectorAll('[data-mw-on]')).toHaveLength(0)
    more.setBattery($('u'), 0.1, true)
    expect($('u').getAttribute('aria-valuetext')).toBe('10%, sedang diisi')
    expect($('u').hasAttribute('data-low')).toBe(false)
  })

  it('reads a recording from the clock, and says when a sensor went quiet', async () => {
    page('<b><i data-mw-time></i></b><p><i data-mw-dot></i><span data-mw-beat-text></span></p>')
    const stop = more.recording($('b'))
    const life = more.heartbeat($('p'))
    await tick(65_010)
    expect($('[data-mw-time]').textContent).toBe('01:05')
    await tick(5 * 60_000)
    expect($('[data-mw-beat-text]').textContent).toBe('Terakhir 6 menit lalu')
    life.beat()
    expect($('[data-mw-beat-text]').textContent).toBe('Aktif')
    stop()
    life.stop()
    await tick()
    expect(vi.getTimerCount()).toBe(0)
  })
})
