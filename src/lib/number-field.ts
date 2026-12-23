/**
 * The number field of every AAPM stack: what is shown and what is sent are two things.
 *
 * The field shows `1.000.000,00` (period thousands, comma decimals); the app and the server read `1000000`. Pure text in,
 * pure text out, so the Vue inputs, the HTML kit (`aapm-web.js`) and a test share one behaviour. Digits are never read
 * through a float: a typed amount keeps every digit it was given.
 */

export interface NumberFieldOptions {
  /** Most decimals the field takes. 0 is a whole number. */
  digits: number
  /** An amount of money: once the field is left it shows all its decimals (`,00`). */
  pad?: boolean
  negative?: boolean
}

export interface NumberFieldView {
  text: string
  caret: number
  /** A "." typed as the decimal mark, until a third digit behind it shows that it stood for thousands. */
  dot?: boolean
  /** A "," typed in a whole-number field: the digits behind it are decimals and stay out. */
  skip?: boolean
}

export type NumberKind = 'currency' | 'quantity' | 'percent' | 'integer'

/** One place decides how each kind of figure behaves. */
export function numberFieldOptions(kind: NumberKind, digits?: number, negative = false): NumberFieldOptions {
  const standard = { currency: 2, quantity: 2, percent: 2, integer: 0 }[kind]
  const most = kind === 'integer' ? 0 : digits ?? standard
  return { digits: most, pad: kind === 'currency' && most > 0, negative }
}

function group(digits: string) {
  return digits.replace(/^0+(?=\d)/, '').replace(/\B(?=(?:\d{3})+(?!\d))/g, '.')
}

/** `-1500000,5` (no periods) → `-1.500.000,5`; a lone comma waits for its decimals. */
function paint(raw: string, options: NumberFieldOptions) {
  const minus = options.negative && raw.startsWith('-') ? '-' : ''
  const [whole = '', ...rest] = raw.replace(/[^\d,]/g, '').split(',')
  const decimals = rest.join('').slice(0, options.digits)
  const mark = rest.length && options.digits > 0 ? ',' : ''
  return `${minus}${group(whole || (mark ? '0' : ''))}${mark}${decimals}`
}

/** The caret stays behind the same digits, whatever happens to the periods around them. */
function caretBehind(text: string, marks: number) {
  let seen = 0
  for (let i = 0; i < text.length; i++) {
    if (seen === marks)
      return i
    if (text[i] !== '.')
      seen++
  }
  return text.length
}

/**
 * Pasted text comes from anywhere: this page, a spreadsheet in either notation, or a plain figure. The last mark is the
 * decimal one, unless it stands before a group of three that can only be thousands: `1.500`, or `1,500` where three
 * decimals do not fit.
 */
export function readPasted(text: string, options: NumberFieldOptions): string {
  const figure = text.replace(/[^\d.,-]/g, '').replace(/(?!^)-/g, '')
  const last = Math.max(figure.lastIndexOf(','), figure.lastIndexOf('.'))
  const mark = figure[last]
  const single = !(figure.includes(',') && figure.includes('.'))
  const thousands = single && /^-?[1-9]\d{0,2}[.,]\d{3}$/.test(figure) && (mark === '.' || options.digits < 3)
  if (last < 0 || thousands || figure.indexOf(mark!) !== last)
    return figure.replace(/[.,]/g, '')
  const whole = figure.slice(0, last).replace(/[.,]/g, '')
  return options.digits > 0 ? `${whole},${figure.slice(last + 1)}` : whole
}

/**
 * One edit. `before` is what the field showed, `text`/`caret` what the browser made of it. Works from the difference
 * between the two, so it does not care whether the edit came from a key, a phone keyboard, a paste or a drop.
 */
export function editNumber(before: NumberFieldView, text: string, caret: number, options: NumberFieldOptions, backward = true): NumberFieldView {
  const old = before.text
  let end = 0
  const room = Math.min(old.length, text.length - caret)
  while (end < room && old[old.length - 1 - end] === text[text.length - 1 - end])
    end++
  let start = 0
  const most = Math.min(old.length - end, text.length - end)
  while (start < most && old[start] === text[start])
    start++
  const added = text.slice(start, text.length - end)
  const removed = old.slice(start, old.length - end)
  let left = old.slice(0, start).replaceAll('.', '')
  let right = old.slice(old.length - end).replaceAll('.', '')

  // Only one of our own periods was deleted: the digit beside it goes, or the key seems dead.
  if (!added && removed === '.') {
    if (backward)
      left = left.slice(0, -1)
    else
      right = right.slice(1)
  }

  let put = added
  let dot = false
  let skip = false
  if (/^[.,]$/.test(added)) {
    const has = (left + right).includes(',')
    put = options.digits > 0 && !has ? ',' : ''
    dot = added === '.' && put === ','
    skip = options.digits === 0 && added === ','
  }
  else if (/^\d$/.test(added)) {
    if (before.skip && !right)
      return { text: old, caret: Math.min(before.caret, old.length), skip: true }
    const decimals = /,(\d*)$/.exec(left)?.[1]
    if (before.dot && !right && decimals !== undefined) {
      if (decimals.length === 2) {
        left = left.replace(',', '')
      }
      else {
        dot = true
      }
    }
  }
  else if (added !== '-') {
    put = added ? readPasted(added, options) : ''
    if (put.includes(',') && (left + right).includes(','))
      put = put.replace(',', '')
  }

  const raw = `${left}${put}${right}`
  const next = paint(put === '-' ? `-${raw.replaceAll('-', '')}` : raw, options)
  const kept = (put === '-' && !left.startsWith('-') ? '-' : '') + left + put.replace('-', '')
  const zeros = /^-?0+(?=\d)/.exec(kept.replace(',', ' '))?.[0].replace('-', '').length ?? 0
  const lead = next.startsWith('0,') && kept.startsWith(',') ? 1 : 0
  const marks = kept.replace(options.negative ? /[^\d,-]/g : /[^\d,]/g, '').length - zeros + lead
  return { text: next, caret: caretBehind(next, marks), ...(dot && { dot }), ...(skip && { skip }) }
}

/** What the field shows once it is left: `1500,` → `1.500,00` for money, `1.500` for a quantity. */
export function leaveNumber(text: string, options: NumberFieldOptions): string {
  if (!/\d/.test(text))
    return ''
  const [whole = '', decimals = ''] = paint(text.replaceAll('.', ''), options).split(',')
  const end = options.pad ? decimals.padEnd(options.digits, '0') : decimals
  const shown = end ? `${whole},${end}` : whole
  return /[1-9]/.test(shown) ? shown : shown.replace('-', '')
}

/** What is sent: `1.500.000,50` → `1500000.5`. Empty stays empty, and `,00` that is only painted is not sent. */
export function plainNumber(shown: string): string {
  if (!/\d/.test(shown))
    return ''
  const [whole = '', decimals = ''] = shown.replace(/[^\d,]/g, '').split(',')
  const end = decimals.replace(/0+$/, '')
  const figure = `${whole.replace(/^0+(?=\d)/, '') || '0'}${end && `.${end}`}`
  return shown.trim().startsWith('-') && figure !== '0' ? `-${figure}` : figure
}

/** A value of the app or the server (`1500000.5`, `"1500000.50"`) as the field shows it. More decimals than the field takes are kept. */
export function showNumber(value: number | string | null | undefined, options: NumberFieldOptions): string {
  if (value === null || value === undefined || value === '')
    return ''
  const text = typeof value === 'number' ? plainText(value) : value.trim()
  if (!/^-?\d*(?:\.\d*)?$/.test(text) || !/\d/.test(text))
    return ''
  const decimals = (text.split('.')[1] ?? '').replace(/0+$/, '')
  return leaveNumber(text.replace('.', ','), { ...options, negative: true, digits: Math.max(options.digits, decimals.length) })
}

/** 1e21 and 1e-7 written out: `String()` switches to an exponent there. */
function plainText(value: number) {
  if (!Number.isFinite(value))
    return ''
  const text = String(value)
  if (!/e/i.test(text))
    return text
  return Math.abs(value) >= 1 ? BigInt(value).toString() : value.toFixed(20).replace(/\.?0+$/, '')
}
