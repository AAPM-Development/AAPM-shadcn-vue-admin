import { readFileSync } from 'node:fs'
import { join } from 'node:path'
import { describe, expect, it } from 'vitest'

import { bucketSelectors, bucketStats, filtered, isUniversal, readable, rewriteSelector, selectorLists, specificity, splitList, splitRightmost } from '../../../scripts/bucket-selectors.mjs'

/**
 * scripts/bucket-selectors.mjs rewrites selectors of aapm-bootstrap.css that Chrome can only try against every
 * element (its universal rule bucket) into ones it files by id, class, attribute or tag. The rewrite must keep
 * what each rule matches and its specificity exactly.
 */
const read = (rel: string) => readFileSync(join(process.cwd(), rel), 'utf8').replace(/\r\n/g, '\n')

describe('specificity', () => {
  it.each([
    ['*', [0, 0, 0]],
    ['.a', [0, 1, 0]],
    ['#a .b > p::before', [1, 1, 2]],
    ['a:hover', [0, 1, 1]],
    ['li:before', [0, 0, 2]],
    [':is(.a, #b)', [1, 0, 0]],
    [':where(#a.b)', [0, 0, 0]],
    [':not(.a, .b.c)', [0, 2, 0]],
    [':nth-child(2 of .a.b)', [0, 3, 0]],
    [':has(> img)', [0, 0, 1]],
    ['::slotted(.x)', [0, 1, 1]],
    [':host(.x)', [0, 2, 0]],
    ['[data-slot="a,b"]', [0, 1, 0]],
    ['.w-1\\/2\\:hover', [0, 1, 0]],
  ])('%s', (sel, spec) => {
    expect(specificity(sel)).toEqual(spec)
  })
})

describe('rewriteSelector', () => {
  it.each([
    [`:is([data-slot='card'], .card)`, [`:is([data-slot='card'])`, ':is(.card)']],
    [':is(.a.b, .c):hover', [':is(.a.b):hover', ':is(.c):is(*, ._s):hover']],
    [':is(p, .c)', [':where(p):is(*, ._s)', ':is(.c)']],
    [':is(#a, p)', [':is(#a)', ':where(p):is(*, #_s)']],
    [':where(h1, h2)', [':where(h1)', ':where(h2)']],
    ['.x :where(h1, h2)::before', ['.x :where(h1)::before', '.x :where(h2)::before']],
    [':is(.a, :is(.b, .c))', [':is(.a)', ':is(.b)', ':is(.c)']],
    [':is(.a, :where(.b, .c))', [':is(.a)', ':where(.b):is(*, ._s)', ':where(.c):is(*, ._s)']],
    [':is(.a, .b) > *', [':is(.a) > *', ':is(.b) > *']],
    [':where([data-slot="x"] > :not(:last-child))', [':where([data-slot="x"]) > :where(:not(:last-child))']],
    [':is(.a, .b):is(.dark *, [data-theme="dark"] *)', [':is(.a):is(.dark *, [data-theme="dark"] *)', ':is(.b):is(.dark *, [data-theme="dark"] *)']],
  ])('%s', (sel, out) => {
    expect(rewriteSelector(sel)).toEqual(out)
    for (const s of out) {
      expect(specificity(s)).toEqual(specificity(sel))
      expect(isUniversal(s) && !filtered(s)).toBe(false)
    }
  })

  it.each([
    '*',
    ':root',
    '::selection',
    '.row > *',
    '[data-k] > :nth-child(2)',
    ':is(:nth-child(1), :nth-child(2))',
    '.a:is(.b, .c)',
    ':is(.a, ::before)',
    '&:hover',
    '[data-vaul-handle-hitarea]:',
  ])('leaves %s as written', (sel) => {
    expect(rewriteSelector(sel)).toEqual([sel])
  })
})

describe('real selectors', () => {
  // the component layer before the rewrite: thousands of selectors as the generator writes them
  const source = selectorLists(read('packages/aapm-theme/dist/aapm-components.css'))

  it('keeps the specificity of every selector it rewrites', () => {
    let rewritten = 0
    for (const list of source) {
      for (const sel of splitList(list).filter(readable)) {
        const out = rewriteSelector(sel)
        if (out.length === 1 && out[0] === sel)
          continue
        rewritten++
        for (const s of out)
          expect([s, specificity(s)]).toEqual([s, specificity(sel)])
      }
    }
    expect(rewritten).toBeGreaterThan(100)
  })
})

describe('dist/aapm-bootstrap.css', () => {
  const css = read('packages/aapm-theme/dist/aapm-bootstrap.css')

  it('is already rewritten (the build ran bucketSelectors)', () => {
    expect(bucketSelectors(css).rewritten).toBe(0)
  })

  it('leaves only the bare every-element rules unbucketed', () => {
    const stats = bucketStats(css)
    expect(stats.unreadable).toBe(0)
    const unfiltered = selectorLists(css).flatMap(splitList).filter(s => readable(s) && isUniversal(s) && !filtered(s))
    expect(unfiltered.length).toBe(stats.unfiltered)
    // `*`, `::selection`, `::before` …: written to reach every element, so no bucket can narrow them
    expect([...new Set(unfiltered.map(s => splitRightmost(s).compound))].sort()).toEqual(['*', '*::after', '*::before', '::backdrop', '::highlight(mw-match)', '::selection', ':after', ':before'])
  })
})
