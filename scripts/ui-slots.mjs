import { cva } from 'class-variance-authority'
import { cn } from 'cn'
/**
 * Reads src/components/ui (shadcn-vue) and returns, for every `data-slot`, the exact Tailwind classes the
 * Vue component renders: its cva base + variants, or its `cn('…')` / `class="…"` strings, merged with the
 * same `cn` (clsx + tailwind-merge) the app uses. build-ui.mjs compiles these into `[data-slot]` rules,
 * so a page without Vue (Bootstrap through the bridge, plain HTML, React) renders the same declarations.
 *
 * Supported template shapes (all the shapes components/ui uses):
 *   data-slot="x" class="…"
 *   data-slot="x" :class="cn('…', '…', props.class)"
 *   data-slot="x" :class="cn(fooVariants({ variant, size }), props.class)"      variant-driven slot
 *   data-slot="x" :class="cn('…', side === 'right' && '…', props.inset && '…')"  conditional strings
 */
import { readdirSync, readFileSync } from 'node:fs'
import { join } from 'node:path'

/** Index of the bracket that closes the one at `open` (string-aware). */
function closeOf(src, open) {
  const pairs = { '(': ')', '{': '}', '[': ']' }
  const stack = []
  let quote = null
  for (let i = open; i < src.length; i++) {
    const ch = src[i]
    if (quote) {
      if (ch === '\\')
        i++
      else if (ch === quote)
        quote = null
      continue
    }
    if (ch === '\'' || ch === '"' || ch === '`')
      quote = ch
    else if (pairs[ch])
      stack.push(pairs[ch])
    else if (ch === stack.at(-1) && stack.pop() !== undefined && stack.length === 0)
      return i
  }
  throw new Error(`unbalanced bracket at ${open}`)
}

/** Splits on top-level commas (string- and bracket-aware). */
function splitArgs(src) {
  const out = []
  let depth = 0
  let quote = null
  let cur = ''
  for (let i = 0; i < src.length; i++) {
    const ch = src[i]
    if (quote) {
      cur += ch
      if (ch === '\\') {
        cur += src[++i]
      }
      else if (ch === quote) {
        quote = null
      }
      continue
    }
    if (ch === '\'' || ch === '"' || ch === '`')
      quote = ch
    if ('({['.includes(ch))
      depth++
    if (')}]'.includes(ch))
      depth--
    if (ch === ',' && depth === 0) {
      out.push(cur.trim())
      cur = ''
      continue
    }
    cur += ch
  }
  if (cur.trim())
    out.push(cur.trim())
  return out
}

/** The text of a JS string literal, unescaped (`'[&_svg:not([class*=\'text-\'])]'` → `[&_svg:not([class*='text-'])]`). */
const literal = s => /^(['"`])([\s\S]*)\1$/.exec(s.trim())?.[2]?.replace(/\\(['"`\\])/g, '$1').replace(/\s+/g, ' ').trim()

/** `fooVariants = cva(base, { variants, defaultVariants })` tables of every ui component. */
function cvaTables(uiDir) {
  const tables = {}
  for (const dir of readdirSync(uiDir)) {
    let src
    try {
      src = readFileSync(join(uiDir, dir, 'index.ts'), 'utf8')
    }
    catch {
      continue
    }
    for (const m of src.matchAll(/export const (\w+) = cva\(/g)) {
      const open = m.index + m[0].length - 1
      const args = src.slice(open + 1, closeOf(src, open))
      // the arguments are string and object literals only
      // eslint-disable-next-line no-new-func -- evaluates the literal cva config of our own components
      const [base, config = {}] = new Function(`return [${args}]`)()
      tables[m[1]] = { base, config, fn: cva(base, config) }
    }
  }
  return tables
}

/** The opening tag that contains `data-slot="x"` at `at`. */
function tagAround(src, at) {
  const start = src.lastIndexOf('<', at)
  let quote = null
  let depth = 0
  for (let i = start; i < src.length; i++) {
    const ch = src[i]
    if (quote) {
      if (ch === quote)
        quote = null
      continue
    }
    if (ch === '"')
      quote = ch
    else if (ch === '{' || ch === '(')
      depth++
    else if (ch === '}' || ch === ')')
      depth--
    else if (ch === '>' && depth <= 0)
      return src.slice(start, i + 1)
  }
  return src.slice(start)
}

const kebab = s => s.replace(/[A-Z]/g, c => `-${c.toLowerCase()}`)

/** Parses one `cn(...)` argument into base classes, a cva reference or a conditional. */
function readArg(arg, tables) {
  const lit = literal(arg)
  if (lit !== undefined)
    return { base: lit }
  const call = /^(\w+Variants)\((.*)\)$/s.exec(arg)
  if (call && tables[call[1]]) {
    const fixed = {}
    for (const [, k, v] of (call[2] ?? '').matchAll(/(\w+)\s*:\s*['"]([\w-]+)['"]/g))
      fixed[k] = v
    const dynamic = [...(call[2] ?? '').matchAll(/(?:^|[{,\s])(\w+)(?=\s*[,}])/g)].map(m => m[1]).filter(k => !(k in fixed))
    return { table: call[1], fixed, dynamic }
  }
  // `side === 'right' && '…'`, `props.side === "top" && '…'`
  const eq = /^(?:props\.)?(\w+)\s*===\s*['"]([\w-]+)['"]\s*&&\s*(['"`][\s\S]*['"`])$/.exec(arg)
  if (eq)
    return { when: { attr: `data-${kebab(eq[1])}`, value: eq[2] }, classes: literal(eq[3]) }
  // `props.inset && '…'`, `inset && '…'`
  const flag = /^(?:props\.)?(\w+)\s*&&\s*(['"`][\s\S]*['"`])$/.exec(arg)
  if (flag)
    return { when: { attr: `data-${kebab(flag[1])}` }, classes: literal(flag[2]) }
  return null // props.class, identifiers, computed values: not part of the component's own look
}

/**
 * @returns {Map<string, { files: string[], base: string, table?: string, fixed?: object, dynamic?: string[], when: { attr: string, value?: string, classes: string }[] }>} Slot name to extracted styles.
 */
export function extractSlots(uiDir) {
  const tables = cvaTables(uiDir)
  const slots = new Map()
  for (const dir of readdirSync(uiDir)) {
    let files
    try {
      files = readdirSync(join(uiDir, dir)).filter(f => f.endsWith('.vue'))
    }
    catch {
      continue
    }
    for (const file of files) {
      const src = readFileSync(join(uiDir, dir, file), 'utf8')
      const template = src.slice(src.indexOf('<template'))
      for (const m of template.matchAll(/data-slot="([\w-]+)"/g)) {
        const tag = tagAround(template, m.index)
        const entry = { files: [`${dir}/${file}`], base: '', when: [] }
        const stat = /\sclass="([^"]*)"/.exec(tag)
        const bound = /\s:class="([\s\S]*?)"(?=\s|\/?>)/.exec(tag)
        const parts = []
        if (stat)
          parts.push(stat[1])
        if (bound) {
          const expr = bound[1].trim()
          const args = expr.startsWith('cn(') ? splitArgs(expr.slice(3, closeOf(expr, 2))) : [expr]
          for (const arg of args) {
            const r = readArg(arg, tables)
            if (!r)
              continue
            if (r.base !== undefined)
              parts.push(r.base)
            else if (r.table)
              Object.assign(entry, { table: r.table, fixed: r.fixed, dynamic: r.dynamic })
            else if (r.when)
              entry.when.push({ ...r.when, classes: r.classes })
          }
        }
        entry.base = cn(...parts)
        const prev = slots.get(m[1])
        // One slot can be rendered by two files (dialog-close: bare in DialogClose.vue, styled in
        // DialogContent.vue). The styled one wins; otherwise the first one is kept.
        const styled = e => !!(e.base || e.table || e.when.length)
        if (!prev)
          slots.set(m[1], entry)
        else if (!styled(prev) && styled(entry))
          slots.set(m[1], { ...entry, files: [...entry.files, ...prev.files] })
        else
          prev.files.push(...entry.files)
      }
    }
  }
  return { slots, tables }
}

/**
 * Classes on a tag without its own data-slot, read from the source file (see SLOT_EXTRAS in
 * packages/aapm-theme/src/bootstrap-slots.mjs). The first `<tag` in the template with a class wins.
 */
export function extraSlot(uiDir, { file, tag }) {
  const src = readFileSync(join(uiDir, file), 'utf8')
  const template = src.slice(src.indexOf('<template'))
  for (const m of template.matchAll(new RegExp(String.raw`<${tag}[\s>]`, 'g'))) {
    const t = tagAround(template, m.index + 1)
    const stat = /\sclass="([^"]*)"/.exec(t)?.[1]
    const bound = /\s:class="([\s\S]*?)"(?=\s|\/?>)/.exec(t)?.[1]?.trim()
    const parts = [stat]
    if (bound?.startsWith('cn('))
      parts.push(...splitArgs(bound.slice(3, closeOf(bound, 2))).map(literal).filter(Boolean))
    const base = cn(...parts.filter(Boolean))
    if (base)
      return { files: [file], base, when: [] }
  }
  throw new Error(`no <${tag} class="…"> in components/ui/${file}`)
}

/**
 * Rules for one slot: `{ selector, classes, axis?, value? }[]` (axis/value: which variant or data-* attribute the rule belongs to), ordered base → variants → conditionals so later
 * (more specific) rules win exactly as tailwind-merge's "later wins" does inside `cn`.
 */
export function slotRules(name, entry, tables) {
  const sel = `[data-slot='${name}']`
  const rules = []
  if (entry.table) {
    const { base, config } = tables[entry.table]
    const fixed = entry.fixed ?? {}
    rules.push({ selector: sel, classes: cn(base, ...Object.entries(fixed).map(([k, v]) => config.variants?.[k]?.[v]), entry.base) })
    for (const [axis, values] of Object.entries(config.variants ?? {})) {
      if (axis in fixed)
        continue
      const attr = `data-${axis}`
      const fallback = config.defaultVariants?.[axis]
      for (const [value, classes] of Object.entries(values)) {
        if (!classes)
          continue
        const selector = value === fallback ? `${sel}:not([${attr}]), ${sel}[${attr}='${value}']` : `${sel}[${attr}='${value}']`
        rules.push({ selector, classes: cn(classes), axis, value })
      }
    }
  }
  else if (entry.base) {
    rules.push({ selector: sel, classes: entry.base })
  }
  for (const w of entry.when) {
    if (w.classes)
      rules.push({ selector: w.value ? `${sel}[${w.attr}='${w.value}']` : `${sel}[${w.attr}]:not([${w.attr}='false'])`, classes: cn(w.classes), axis: w.attr.replace(/^data-/, ''), value: w.value })
  }
  return rules
}
