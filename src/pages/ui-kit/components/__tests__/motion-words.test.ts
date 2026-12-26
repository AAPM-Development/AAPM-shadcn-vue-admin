import { readdirSync, readFileSync } from 'node:fs'
import { join } from 'node:path'
import { describe, expect, it } from 'vitest'

import { WORD_GROUPS, WORDS } from '@/components/aapm/motion/words/catalog'

const dir = 'src/pages/ui-kit/components/words'
const pages = readdirSync(dir).filter(file => /^words-.*\.vue$/.test(file)).map(file => ({ file, text: readFileSync(join(dir, file), 'utf8') }))
const sheets = 'src/assets/motion'
const css = ['words.css', ...readdirSync(join(sheets, 'words')).map(file => `words/${file}`)].map(file => readFileSync(join(sheets, file), 'utf8')).join('\n')

describe('motion word catalog', () => {
  it('names every word once', () => {
    const ids = WORDS.map(word => word.id)
    expect(new Set(ids).size).toBe(ids.length)
    expect(new Set(WORDS.map(word => word.name)).size).toBe(ids.length)
    for (const word of WORDS)
      expect(word.use && word.avoid && word.code, word.id).toBeTruthy()
  })

  it('shows every word live exactly once, on the page of its group', () => {
    const shown = pages.flatMap(({ file, text }) => [...text.matchAll(/<WordCard id="([^"]+)"/g)].map(match => ({ id: match[1]!, group: file.match(/^words-([a-z]+)/)![1]! })))
    expect(shown.map(card => card.id).sort()).toEqual(WORDS.map(word => word.id).sort())
    for (const { id, group } of shown)
      expect(WORDS.find(word => word.id === id)!.group, id).toBe(group)
    expect(Object.keys(WORD_GROUPS).sort()).toEqual([...new Set(shown.map(card => card.group))].sort())
  })

  it('only offers word classes that the stylesheet really has', () => {
    for (const word of WORDS) {
      for (const [, name] of word.code.matchAll(/class="([\w -]+)"/g)) {
        for (const part of name!.split(' ').filter(part => part.startsWith('mw-')))
          expect(css, `${word.id}: .${part}`).toContain(`.${part}`)
      }
    }
  })
})
