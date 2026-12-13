/**
 * Reads the AAPM token CSS and resolves every custom property to a concrete value per colour scheme,
 * for the targets that cannot read CSS variables (React Native, Sass, JSON / Figma, chart libraries).
 *
 *   oklch(...)            -> #rrggbb
 *   color-mix(in oklab…)  -> #rrggbbaa when the mix keeps transparency
 *   calc(0.5rem - 2px)    -> 6 (px)
 *
 * Only the syntax the token files actually use is supported; anything else throws, so a new token
 * format fails the build instead of shipping a wrong value.
 */

/** Strips comments and returns the top-level `selector { body }` blocks of a flat token file. */
export function blocks(css) {
  const src = css.replace(/\/\*[\s\S]*?\*\//g, '')
  const out = []
  let i = 0
  while (i < src.length) {
    const open = src.indexOf('{', i)
    if (open < 0)
      break
    const selector = src.slice(i, open).trim()
    let depth = 0
    let j = open
    for (; j < src.length; j++) {
      if (src[j] === '{')
        depth++
      else if (src[j] === '}' && --depth === 0)
        break
    }
    out.push({ selector, body: src.slice(open + 1, j) })
    i = j + 1
  }
  return out
}

/** `--name: value;` declarations of a block body, in source order (later wins). */
export function declarations(body) {
  const map = new Map()
  for (const m of body.matchAll(/(--[\w-]+)\s*:([^;]+);/g))
    map.set(m[1], m[2].replace(/\s+/g, ' ').trim())
  return map
}

/** Splits `a, b(c, d), e` on top-level commas. */
export function splitTop(str, sep = ',') {
  const parts = []
  let depth = 0
  let cur = ''
  for (const ch of str) {
    if (ch === '(')
      depth++
    else if (ch === ')')
      depth--
    if (ch === sep && depth === 0) {
      parts.push(cur.trim())
      cur = ''
    }
    else {
      cur += ch
    }
  }
  if (cur.trim())
    parts.push(cur.trim())
  return parts
}

/** Index of the `)` matching the `(` at `open`. */
function closing(str, open) {
  let depth = 0
  for (let i = open; i < str.length; i++) {
    if (str[i] === '(')
      depth++
    else if (str[i] === ')' && --depth === 0)
      return i
  }
  throw new Error(`unbalanced parentheses in "${str}"`)
}

export class TokenSet {
  /** @param {{ root: Map<string,string>, dark: Map<string,string> }} maps */
  constructor(maps) {
    this.root = maps.root
    this.dark = maps.dark
  }

  raw(name, scheme) {
    return (scheme === 'dark' && this.dark.has(name)) ? this.dark.get(name) : this.root.get(name)
  }

  has(name) {
    return this.root.has(name) || this.dark.has(name)
  }

  /** Substitutes every var() until none is left. */
  substitute(value, scheme, seen = new Set()) {
    let out = value
    for (let guard = 0; out.includes('var('); guard++) {
      if (guard > 64)
        throw new Error(`var() cycle in "${value}"`)
      const start = out.indexOf('var(')
      const end = closing(out, start + 3)
      const [name, fallback] = splitTop(out.slice(start + 4, end))
      let next = this.raw(name, scheme)
      if (next === undefined) {
        if (fallback === undefined)
          throw new Error(`unknown token ${name} (in "${value}")`)
        next = fallback
      }
      if (seen.has(name))
        throw new Error(`var() cycle through ${name}`)
      out = out.slice(0, start) + this.substitute(next, scheme, new Set([...seen, name])) + out.slice(end + 1)
    }
    return out
  }

  /** Resolved string with every var() replaced (shadows, font stacks, easings). */
  text(name, scheme) {
    const raw = this.raw(name, scheme)
    if (raw === undefined)
      throw new Error(`unknown token ${name}`)
    return this.substitute(raw, scheme)
  }

  /** The token as a colour, or null when it is not one. */
  color(name, scheme) {
    return parseColor(this.text(name, scheme))
  }

  /** The token as a length in px (rem = 16px). */
  px(name, scheme) {
    return parseLength(this.text(name, scheme))
  }
}

/* ---------- colour math (CSS Color 4: OKLab / OKLCH <-> sRGB) ---------- */

const toLinear = c => (c <= 0.04045 ? c / 12.92 : ((c + 0.055) / 1.055) ** 2.4)
const toGamma = c => (c <= 0.0031308 ? 12.92 * c : 1.055 * c ** (1 / 2.4) - 0.055)

function oklabToRgb(L, a, b) {
  const l = (L + 0.3963377774 * a + 0.2158037573 * b) ** 3
  const m = (L - 0.1055613458 * a - 0.0638541728 * b) ** 3
  const s = (L - 0.0894841775 * a - 1.291485548 * b) ** 3
  return [
    toGamma(4.0767416621 * l - 3.3077115913 * m + 0.2309699292 * s),
    toGamma(-1.2684380046 * l + 2.6097574011 * m - 0.3413193965 * s),
    toGamma(-0.0041960863 * l - 0.7034186147 * m + 1.707614701 * s),
  ]
}

function rgbToOklab(r, g, b) {
  const [lr, lg, lb] = [r, g, b].map(toLinear)
  const l = Math.cbrt(0.4122214708 * lr + 0.5363325363 * lg + 0.0514459929 * lb)
  const m = Math.cbrt(0.2119034982 * lr + 0.6806995451 * lg + 0.1073969566 * lb)
  const s = Math.cbrt(0.0883024619 * lr + 0.2817188376 * lg + 0.6299787005 * lb)
  return [
    0.2104542553 * l + 0.793617785 * m - 0.0040720468 * s,
    1.9779984951 * l - 2.428592205 * m + 0.4505937099 * s,
    0.0259040371 * l + 0.7827717662 * m - 0.808675766 * s,
  ]
}

function num(token, percentScale = 1) {
  const t = token.trim()
  if (t.endsWith('%'))
    return (Number.parseFloat(t) / 100) * percentScale
  const n = Number(t)
  if (Number.isNaN(n))
    throw new Error(`not a number: "${token}"`)
  return n
}

function alphaOf(str) {
  return str === undefined ? 1 : num(str)
}

/** @returns {{ r:number, g:number, b:number, a:number } | null} channels 0–1 */
export function parseColor(input) {
  const v = input.trim().toLowerCase()
  if (v === 'transparent')
    return { r: 0, g: 0, b: 0, a: 0 }
  if (/^#[\da-f]{3,8}$/.test(v)) {
    let h = v.slice(1)
    if (h.length <= 4)
      h = [...h].map(c => c + c).join('')
    const n = [0, 2, 4, 6].map(i => Number.parseInt(h.slice(i, i + 2) || 'ff', 16) / 255)
    return { r: n[0], g: n[1], b: n[2], a: n[3] }
  }
  const fn = /^([a-z-]+)\((.*)\)$/.exec(v)
  if (!fn)
    return null
  const [, name, args] = fn
  if (name === 'oklch' || name === 'oklab' || name === 'rgb' || name === 'rgba') {
    const [channels, alpha] = args.includes('/') ? args.split('/') : [args, undefined]
    const parts = channels.includes(',') ? channels.split(',') : channels.trim().split(/\s+/)
    if (name === 'oklch') {
      const L = num(parts[0])
      const C = num(parts[1], 0.4)
      const H = (num(parts[2]) * Math.PI) / 180
      const [r, g, b] = oklabToRgb(L, C * Math.cos(H), C * Math.sin(H))
      return { r, g, b, a: alphaOf(alpha) }
    }
    if (name === 'oklab') {
      const [r, g, b] = oklabToRgb(num(parts[0]), num(parts[1], 0.4), num(parts[2], 0.4))
      return { r, g, b, a: alphaOf(alpha) }
    }
    const [r, g, b] = parts.slice(0, 3).map(p => num(p, 255) / 255)
    return { r, g, b, a: alphaOf(alpha ?? parts[3]) }
  }
  if (name === 'color-mix') {
    const [space, ...stops] = splitTop(args)
    if (space.trim() !== 'in oklab' || stops.length !== 2)
      throw new Error(`unsupported color-mix: "${input}"`)
    const parsed = stops.map((stop) => {
      // split "colour 16%" on its last space (a colour itself can contain spaces: oklch(1 0 0))
      const cut = stop.lastIndexOf(' ')
      const m = cut > 0 && /^[\d.]+%$/.test(stop.slice(cut + 1)) ? [null, stop.slice(0, cut), stop.slice(cut + 1)] : [null, stop, undefined]
      const c = parseColor(m[1])
      if (!c)
        throw new Error(`color-mix stop is not a colour: "${stop}"`)
      return { c, p: m[2] === undefined ? undefined : num(m[2]) }
    })
    let [p1, p2] = [parsed[0].p, parsed[1].p]
    if (p1 === undefined && p2 === undefined)
      [p1, p2] = [0.5, 0.5]
    else if (p1 === undefined)
      p1 = 1 - p2
    else if (p2 === undefined)
      p2 = 1 - p1
    const total = p1 + p2
    const scale = Math.min(total, 1) // percentages summing under 100% reduce alpha
    p1 /= total
    p2 /= total
    // premultiplied interpolation (CSS Color 5 §3)
    const [a1, a2] = [parsed[0].c.a, parsed[1].c.a]
    const lab1 = rgbToOklab(parsed[0].c.r, parsed[0].c.g, parsed[0].c.b)
    const lab2 = rgbToOklab(parsed[1].c.r, parsed[1].c.g, parsed[1].c.b)
    const a = a1 * p1 + a2 * p2
    if (a === 0)
      return { r: 0, g: 0, b: 0, a: 0 }
    const lab = lab1.map((x, i) => (x * a1 * p1 + lab2[i] * a2 * p2) / a)
    const [r, g, b] = oklabToRgb(...lab)
    return { r, g, b, a: a * scale }
  }
  return null
}

const clamp01 = x => Math.min(1, Math.max(0, x))

/** #rrggbb, or #rrggbbaa when not opaque. */
export function toHex({ r, g, b, a }) {
  const hex = x => Math.round(clamp01(x) * 255).toString(16).padStart(2, '0')
  const base = `#${hex(r)}${hex(g)}${hex(b)}`
  return a >= 0.9995 ? base : `${base}${hex(a)}`
}

/** "r, g, b" for Bootstrap's `--bs-*-rgb` variables. */
export function toTriplet({ r, g, b }) {
  return [r, g, b].map(x => Math.round(clamp01(x) * 255)).join(', ')
}

/** Evaluates `0.5rem`, `16px`, `calc(0.5rem - 2px)` to px. */
export function parseLength(input) {
  const expr = input.trim().replace(/^calc\((.*)\)$/, '$1').replace(/(-?[\d.]+)rem\b/g, (_, n) => String(Number(n) * 16)).replace(/(-?[\d.]+)px\b/g, '$1')
  if (!/^[\d.\s+\-*/()]+$/.test(expr))
    throw new Error(`not a length: "${input}"`)
  // eslint-disable-next-line no-new-func -- whitelisted arithmetic only (digits, operators, parentheses)
  return Math.round(Number(new Function(`return (${expr})`)()) * 1000) / 1000
}

/** `--muted-foreground` -> `mutedForeground`, `--chart-1` -> `chart1`. */
export function camel(name) {
  return name.replace(/^--/, '').replace(/-([\da-z])/g, (_, c) => c.toUpperCase())
}

/** WCAG 2.x contrast ratio of two opaque colours. */
export function contrast(c1, c2) {
  const lum = ({ r, g, b }) => {
    const [R, G, B] = [r, g, b].map(x => toLinear(clamp01(x)))
    return 0.2126 * R + 0.7152 * G + 0.0722 * B
  }
  const [l1, l2] = [lum(c1), lum(c2)].sort((x, y) => y - x)
  return (l1 + 0.05) / (l2 + 0.05)
}
