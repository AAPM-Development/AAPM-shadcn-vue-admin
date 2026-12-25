// @vitest-environment happy-dom
import { useColorMode } from '@vueuse/core'
import { readFileSync } from 'node:fs'
import { join } from 'node:path'
import { beforeEach, describe, expect, it } from 'vitest'
import { nextTick } from 'vue'

/** The inline script of index.html runs before any bundle, so nothing but this test ties it to useColorMode and the tokens. */
const read = (rel: string) => readFileSync(join(process.cwd(), rel), 'utf8')
const html = read('index.html')
const script = /<script>([\s\S]*?)<\/script>/.exec(html)?.[1] ?? ''

function firstPaint(getItem: (key: string) => string | null, prefersDark: boolean) {
  document.documentElement.className = ''
  // eslint-disable-next-line no-new-func
  new Function('localStorage', 'matchMedia', script)({ getItem }, () => ({ matches: prefersDark }))
  return document.documentElement.classList.contains('dark')
}

describe('first paint', () => {
  beforeEach(() => {
    localStorage.clear()
  })

  it('follows the saved mode, and the system for auto or no choice', () => {
    expect(firstPaint(() => 'dark', false)).toBe(true)
    expect(firstPaint(() => 'light', true)).toBe(false)
    for (const saved of ['auto', null]) {
      expect(firstPaint(() => saved, true)).toBe(true)
      expect(firstPaint(() => saved, false)).toBe(false)
    }
  })

  it('falls back to the system when storage is blocked', () => {
    const blocked = () => {
      throw new DOMException('denied', 'SecurityError')
    }
    expect(firstPaint(blocked, true)).toBe(true)
    expect(firstPaint(blocked, false)).toBe(false)
  })

  it('reads the key useColorMode writes', async () => {
    const { store } = useColorMode()
    store.value = 'dark'
    await nextTick()
    expect(firstPaint(key => localStorage.getItem(key), false)).toBe(true)
  })

  it('paints the dark canvas of the tokens', () => {
    const dark = /^\.dark \{[\s\S]*?--background: ([^;]+);/m.exec(read('src/assets/tokens/semantic.css'))?.[1]
    expect(dark).toBeTruthy()
    expect(html).toContain(`background-color: var(--background, ${dark});`)
  })
})
