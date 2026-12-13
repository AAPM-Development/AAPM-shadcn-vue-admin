/**
 * Rewrites selectors Chrome can only file in its universal rule bucket into ones it files by id, class,
 * attribute or tag, without changing what they match or how specific they are.
 *
 * Blink files each rule under one simple selector of its rightmost compound (an id, class, attribute or
 * tag; the argument of a single-argument :is()/:where() counts) and tries it only on elements that carry
 * it. :root, :host, :focus, :focus-visible and ::-webkit-scrollbar have buckets of their own. Everything
 * else, e.g. `:is([data-slot='card'], .card)` or `:where(h1, h2)`, is tried against every element on every
 * style recalc: about 0.15ms per rule per full recalc on a 13k-node page.
 *
 * The rewrite turns a multi-argument :is()/:where() of the rightmost compound into one selector per argument:
 *
 *   X:is(A, B)Y    ->  X:is(A)Y, X:is(B):is(*, ._s)Y          (B one class less specific than A)
 *   X:where(A, B)  ->  X:where(A), X:where(B)
 *
 * - matching: :is() and :where() are the union of their arguments, so the list matches the same elements;
 * - forgiving parsing: each argument stays inside its own :is()/:where(), so one a browser cannot parse is
 *   still dropped alone instead of dropping the rule;
 * - specificity: :is() counts as its most specific argument; an argument less specific than that gets the
 *   difference back as `:is(*, <filler>)`, which matches every element and counts as the filler.
 *
 * A selector is rewritten only when at most one of the resulting selectors stays in the universal bucket.
 * A subject that cannot get a bucket (`X > *`) is left to Blink's ancestor filter, which rejects it early
 * when an ancestor compound has an id, class, attribute or tag; a multi-argument :is() there, or a whole
 * selector wrapped as `:where(X > Y)`, turns that filter off, so those are expanded or spliced the same way:
 *
 *   :is(A, B) > *      ->  :is(A) > *, :is(B) > *
 *   :where(X > :not(:last-child))  ->  :where(X) > :where(:not(:last-child))
 *
 * Rules inside @keyframes and selectors with `&` are left alone; nothing else changes byte for byte.
 *
 *   node scripts/bucket-selectors.mjs <in.css> [out.css]    print the counts; write the rewrite to out.css
 */
import { readFileSync, writeFileSync } from 'node:fs'
import { createRequire } from 'node:module'
import process from 'node:process'
import { fileURLToPath } from 'node:url'

const require = createRequire(import.meta.url)
/** postcss comes with vite (a dependency of it, not of the app). */
const postcss = createRequire(require.resolve('vite'))('postcss')

/* ---------- top-level scanning (outside (), [] and strings) ---------- */

/** Splits `s` where `isSep(s, i)` holds at nesting depth 0. */
function scan(s, isSep) {
  const parts = []
  let depth = 0
  let quote = ''
  let start = 0
  for (let i = 0; i < s.length; i++) {
    const c = s[i]
    if (c === '\\') {
      i++
      continue
    }
    if (quote) {
      if (c === quote)
        quote = ''
      continue
    }
    if (c === '"' || c === '\'') {
      quote = c
    }
    else if (depth === 0 && isSep(s, i)) {
      parts.push(s.slice(start, i))
      start = i + 1
    }
    else if (c === '(' || c === '[') {
      depth++
    }
    else if (c === ')' || c === ']') {
      depth--
    }
  }
  parts.push(s.slice(start))
  return parts
}

/** `a, b:is(c, d)` -> ['a', 'b:is(c, d)'] */
export function splitList(list) {
  return scan(list, (s, i) => s[i] === ',').map(x => x.trim()).filter(Boolean)
}

const COMBINATOR = /[\s>+~]/

/** The selector cut before its rightmost compound: { prefix, compound }. */
export function splitRightmost(sel) {
  const s = sel.trim()
  let cut = 0
  scan(s, (str, i) => {
    if (COMBINATOR.test(str[i]))
      cut = i + 1
    return false
  })
  return { prefix: s.slice(0, cut), compound: s.slice(cut) }
}

/**
 * A complex selector as { compounds, combinators, lead }: combinators[i] joins compounds[i] and [i + 1];
 * lead is the leading combinator of a relative selector (`> a` in :has()).
 */
function splitComplex(sel) {
  const s = sel.trim()
  const out = { compounds: [], combinators: [], lead: '' }
  let start = 0
  scan(s, (str, i) => {
    if (i < start || !COMBINATOR.test(str[i]))
      return false
    let j = i
    while (j < str.length && COMBINATOR.test(str[j]))
      j++
    const sign = str.slice(i, j).trim()
    if (i === 0) {
      out.lead = sign
    }
    else {
      out.compounds.push(str.slice(start, i))
      out.combinators.push(sign ? ` ${sign} ` : ' ')
    }
    start = j
    return false
  })
  out.compounds.push(s.slice(start))
  return out
}

const joinComplex = ({ compounds, combinators }) => compounds.map((c, i) => (i ? combinators[i - 1] : '') + c).join('')

/** The compounds of a complex (or relative) selector, combinators dropped. */
function compounds(sel) {
  return splitComplex(sel).compounds.filter(Boolean)
}

const IDENT = String.raw`(?:\\[0-9a-f]{1,6}\s?|\\[^\n0-9a-f]|[\w\u00A0-\uFFFF-])+`
const TOKEN = new RegExp(String.raw`^(?:(?:(?:${IDENT}|\*)?\|)?(?<type>${IDENT}|\*)|#(?<id>${IDENT})|\.(?<cls>${IDENT})|(?<attr>\[)|(?<colons>::?)(?<pseudo>${IDENT})(?<open>\()?)`, 'i')

/**
 * The simple selectors of one compound, in order:
 * { text, kind: 'type' | 'universal' | 'id' | 'class' | 'attr' | 'pseudo-class' | 'pseudo-element', name, arg }
 */
export function tokens(compound) {
  const out = []
  let i = 0
  while (i < compound.length) {
    const m = TOKEN.exec(compound.slice(i))
    if (!m)
      throw new Error(`cannot read "${compound}" at ${i}`)
    const g = m.groups
    let end = i + m[0].length
    let arg
    if (g.attr || g.open) {
      // find the matching ] or )
      const close = g.attr ? ']' : ')'
      const rest = compound.slice(end)
      const parts = scan(rest, (s, k) => s[k] === close)
      arg = parts[0]
      end += arg.length + 1
    }
    const text = compound.slice(i, end)
    let kind
    if (g.type)
      kind = g.type === '*' ? 'universal' : 'type'
    else if (g.id)
      kind = 'id'
    else if (g.cls)
      kind = 'class'
    else if (g.attr)
      kind = 'attr'
    else
      kind = g.colons === '::' || /^(?:before|after|first-line|first-letter)$/i.test(g.pseudo) ? 'pseudo-element' : 'pseudo-class'
    out.push({ text, kind, name: (g.pseudo ?? '').toLowerCase(), arg })
    i = end
  }
  return out
}

/* ---------- specificity ---------- */

const ZERO = [0, 0, 0]
const add = (a, b) => [a[0] + b[0], a[1] + b[1], a[2] + b[2]]
const sub = (a, b) => [a[0] - b[0], a[1] - b[1], a[2] - b[2]]
const cmp = (a, b) => a[0] - b[0] || a[1] - b[1] || a[2] - b[2]
const maxOf = list => list.reduce((m, s) => (cmp(s, m) > 0 ? s : m), ZERO)

/** Selectors Level 4 specificity [ids, classes, types] of a complex selector. */
export function specificity(sel) {
  return compounds(sel).reduce((sum, c) => add(sum, tokens(c).reduce((s, t) => add(s, tokenSpecificity(t)), ZERO)), ZERO)
}

function tokenSpecificity(t) {
  switch (t.kind) {
    case 'id': return [1, 0, 0]
    case 'class': case 'attr': return [0, 1, 0]
    case 'type': return [0, 0, 1]
    case 'universal': return ZERO
    case 'pseudo-element':
      return t.name === 'slotted' && t.arg ? add([0, 0, 1], specificity(t.arg)) : [0, 0, 1]
  }
  if (t.name === 'where')
    return ZERO
  if (t.arg === undefined)
    return [0, 1, 0]
  if (t.name === 'is' || t.name === 'not' || t.name === 'has')
    return maxOf(splitList(t.arg).map(specificity))
  if (/^nth-(?:last-)?child$/.test(t.name)) {
    const of = t.arg.match(/\sof\s([\s\S]+)$/i)
    return add([0, 1, 0], of ? maxOf(splitList(of[1]).map(specificity)) : ZERO)
  }
  if (t.name === 'host' || t.name === 'host-context')
    return add([0, 1, 0], specificity(t.arg))
  return [0, 1, 0]
}

/** `:is(*, <filler>)`: matches every element and adds exactly `spec`. */
function filler([a, b, c]) {
  if (!a && !b && !c)
    return ''
  const head = `${c ? '_s' : ''}${'#_s'.repeat(a)}${'._s'.repeat(b)}`
  return `:is(*, ${[head, ...Array.from({ length: Math.max(c - 1, 0) }).fill('_s')].join(' ')})`
}

/* ---------- buckets ---------- */

/** Pseudo-classes and -elements Blink gives a bucket of their own (measured: free on a 20k-node page). */
const OWN_BUCKET = /^(?:root|host|host-context|focus|focus-visible|-webkit-scrollbar(?:-.+)?|slotted|part|cue)$/

/**
 * Whether Blink files `sel` in its universal bucket. `strict` follows the plain rule (no id, class,
 * attribute or tag at the top level of the rightmost compound, no single-argument :is()/:where() of one);
 * without it the pseudo-classes and -elements with a bucket of their own do not count.
 */
export function isUniversal(sel, { strict = false } = {}) {
  const { compound } = splitRightmost(sel)
  if (!compound)
    return false
  return !tokens(compound).some((t) => {
    if (t.kind === 'id' || t.kind === 'class' || t.kind === 'attr' || t.kind === 'type')
      return true
    if (!strict && OWN_BUCKET.test(t.name) && t.kind !== 'universal')
      return true
    if ((t.name === 'is' || t.name === 'where') && t.arg !== undefined) {
      const args = splitList(t.arg)
      return args.length === 1 && !isUniversal(args[0], { strict })
    }
    return false
  })
}

/* ---------- the rewrite ---------- */

/** The arguments of a :is()/:where() list, with nested :is()/:where() lists flattened. */
function flatArgs(name, arg) {
  return splitList(arg).flatMap((a) => {
    const t = singleToken(a)
    if (!t || (t.name !== 'is' && t.name !== 'where') || t.arg === undefined)
      return [a]
    // :is(:is(a, b), c) = :is(a, b, c); :x(:where(a, b), c) = :x(:where(a), :where(b), c)
    return t.name === 'is' && name === 'is' ? flatArgs('is', t.arg) : splitList(t.arg).map(x => `:where(${x})`)
  })
}

const isWhere = sel => singleToken(sel)?.name === 'where'

function singleToken(sel) {
  if (compounds(sel).length !== 1)
    return null
  try {
    const t = tokens(sel.trim())
    return t.length === 1 ? t[0] : null
  }
  catch {
    return null
  }
}

/** Whether `sel` is a selector this module reads (not nested, no syntax it does not know). */
export function readable(sel) {
  if (sel.includes('&'))
    return false
  try {
    compounds(sel).forEach(tokens)
    return true
  }
  catch {
    return false
  }
}

/**
 * Each multi-argument :is()/:where() of `compound` (in order) as the compounds that replace it, one per
 * argument, with the specificity of the whole kept by a filler.
 */
function* expansions(compound) {
  const list = tokens(compound)
  for (let k = 0; k < list.length; k++) {
    const t = list[k]
    if (t.kind === 'pseudo-element')
      return
    if ((t.name !== 'is' && t.name !== 'where') || t.arg === undefined)
      continue
    const args = flatArgs(t.name, t.arg)
    // `:is(*, …)` matches every element already (it is also the filler below); a pseudo-element is never
    // valid inside :is(), the browser drops such an argument, so leave those be
    if (args.length < 2 || args[0] === '*' || args.some(a => compounds(a).some(c => tokens(c).some(x => x.kind === 'pseudo-element'))))
      continue
    const whole = t.name === 'where' ? ZERO : maxOf(args.map(specificity))
    const before = list.slice(0, k).map(x => x.text).join('')
    const after = list.slice(k + 1).map(x => x.text).join('')
    yield args.map((a) => {
      const rest = sub(whole, specificity(a))
      let part
      if (t.name === 'where' || cmp(rest, ZERO) === 0)
        part = `:${t.name}(${a})`
      else if (rest.every(n => n >= 0))
        part = `${isWhere(a) ? a : `:is(${a})`}${filler(rest)}`
      else
        part = `${isWhere(a) ? a : `:where(${a})`}${filler(whole)}`
      return `${before}${part}${after}`
    })
  }
}

/** Whether a compound gives Blink's ancestor filter something to hash (an id, class, attribute or tag). */
function hashable(compound) {
  return tokens(compound).some(t => t.kind === 'id' || t.kind === 'class' || t.kind === 'attr' || t.kind === 'type'
    || ((t.name === 'is' || t.name === 'where') && t.arg !== undefined && splitList(t.arg).length === 1
      && compounds(t.arg).length === 1 && hashable(t.arg.trim())))
}

/**
 * Whether Blink can reject `sel` early through its ancestor filter: a compound reached through a
 * descendant or child combinator has an id, class, attribute or tag (siblings do not count).
 */
export function filtered(sel) {
  const { compounds: c, combinators: k } = splitComplex(sel)
  for (let i = c.length - 2; i >= 0; i--) {
    if (!/[+~]/.test(k[i]) && hashable(c[i]))
      return true
  }
  return false
}

/** `:is(X > Y)Z` with nothing before it -> `:is(X) > :is(Y)Z`: the same elements, the same specificity. */
function splice(sel) {
  const { prefix, compound } = splitRightmost(sel)
  if (prefix)
    return null
  const list = tokens(compound)
  for (let k = 0; k < list.length; k++) {
    const t = list[k]
    if (t.kind === 'pseudo-element')
      return null
    if ((t.name !== 'is' && t.name !== 'where') || t.arg === undefined || splitList(t.arg).length !== 1)
      continue
    const inner = splitComplex(t.arg)
    if (inner.compounds.length < 2 || inner.lead || inner.compounds.some(c => tokens(c).some(x => x.kind === 'pseudo-element')))
      continue
    const before = list.slice(0, k).map(x => x.text).join('')
    const after = list.slice(k + 1).map(x => x.text).join('')
    const last = inner.compounds.length - 1
    return joinComplex({
      compounds: inner.compounds.map((c, i) => (i === last ? `${before}:${t.name}(${c})${after}` : `:${t.name}(${c})`)),
      combinators: inner.combinators,
    })
  }
  return null
}

/** `P:is(A, B) > Y` -> `P:is(A) > Y, P:is(B) > Y`, when that gives the ancestor filter a hash. */
function expandAncestor(sel) {
  const { compounds: c, combinators: k } = splitComplex(sel)
  for (let i = c.length - 2; i >= 0; i--) {
    if (/[+~]/.test(k[i]))
      continue
    for (const variants of expansions(c[i])) {
      const out = variants.map(v => joinComplex({ compounds: c.map((x, j) => (j === i ? v : x)), combinators: k }))
      if (out.every(filtered))
        return out
    }
  }
  return null
}

/** One selector -> the selectors that replace it (itself when nothing helps or it cannot be read). */
export function rewriteSelector(sel) {
  if (!readable(sel) || !isUniversal(sel, { strict: true }))
    return [sel]
  const { prefix, compound } = splitRightmost(sel)
  // 1. give the subject a bucket
  for (const variants of expansions(compound)) {
    const out = variants.flatMap(v => rewriteSelector(prefix + v))
    if (out.filter(s => isUniversal(s, { strict: true })).length <= 1)
      return out
  }
  // 2. the subject stays universal (`X > *`): let the ancestor filter reject it early
  if (filtered(sel))
    return [sel]
  const spliced = splice(sel)
  if (spliced)
    return rewriteSelector(spliced)
  return expandAncestor(sel) ?? [sel]
}

/** Rewrites every style rule of `css`; returns { css, rewritten }. */
export function bucketSelectors(css) {
  const root = postcss.parse(css)
  let rewritten = 0
  root.walkRules((rule) => {
    if (inKeyframes(rule))
      return
    const list = splitList(rule.selector)
    const next = list.flatMap(rewriteSelector)
    if (next.length === list.length && next.every((x, i) => x === list[i]))
      return
    rewritten++
    const indent = rule.selector.match(/,\s*?\n([ \t]*)/)
    rule.selector = [...new Set(next)].join(indent ? `,\n${indent[1]}` : ', ')
  })
  return { css: root.toString(), rewritten }
}

function inKeyframes(rule) {
  for (let p = rule.parent; p; p = p.parent) {
    if (p.type === 'atrule' && /keyframes$/i.test(p.name))
      return true
  }
  return false
}

/**
 * Selector counts of `css`: all; universal by the strict rule; universal in Blink; universal in Blink with
 * no ancestor filter either (tried in full on every element); and those it cannot read.
 */
export function bucketStats(css) {
  const stats = { selectors: 0, universal: 0, blinkUniversal: 0, unfiltered: 0, unreadable: 0 }
  for (const list of selectorLists(css)) {
    for (const sel of splitList(list)) {
      stats.selectors++
      if (!readable(sel))
        stats.unreadable++
      else if (isUniversal(sel, { strict: true }))
        stats.universal++
      if (readable(sel) && isUniversal(sel)) {
        stats.blinkUniversal++
        if (!filtered(sel))
          stats.unfiltered++
      }
    }
  }
  return stats
}

/** The selector list of every style rule of `css` (not keyframes), in order. */
export function selectorLists(css) {
  const out = []
  postcss.parse(css).walkRules((rule) => {
    if (!inKeyframes(rule))
      out.push(rule.selector)
  })
  return out
}

if (process.argv[1] && fileURLToPath(import.meta.url) === process.argv[1]) {
  const [input, output] = process.argv.slice(2)
  const css = readFileSync(input, 'utf8')
  const result = bucketSelectors(css)
  console.log(`${input}\n  before: ${JSON.stringify(bucketStats(css))}\n  after:  ${JSON.stringify(bucketStats(result.css))} (${result.rewritten} rules rewritten)`)
  if (output)
    writeFileSync(output, result.css)
}
