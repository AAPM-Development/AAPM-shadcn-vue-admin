// @vitest-environment happy-dom

import { flushPromises, mount } from '@vue/test-utils'
import { afterEach, describe, expect, it, vi } from 'vitest'

import CodeSample from '../package-docs/code-sample.vue'

const originalClipboard = Object.getOwnPropertyDescriptor(navigator, 'clipboard')
function setClipboard(value: unknown) {
  Object.defineProperty(navigator, 'clipboard', { configurable: true, value })
}

afterEach(() => {
  if (originalClipboard)
    Object.defineProperty(navigator, 'clipboard', originalClipboard)
  else
    Reflect.deleteProperty(navigator, 'clipboard')
})

describe('copy a reusable code sample', () => {
  it('copies the exact source and announces success only after the write resolves', async () => {
    const code = 'import "@aapm/theme/web"\n'
    const writeText = vi.fn().mockResolvedValue(undefined)
    setClipboard({ writeText })
    const view = mount(CodeSample, { props: { code, label: 'impor CSS' } })
    try {
      await view.get('button').trigger('click')
      await flushPromises()
      expect(writeText).toHaveBeenCalledExactlyOnceWith(code)
      expect(view.get('[role="status"]').text()).toBe('Kode tersalin.')
    }
    finally {
      view.unmount()
    }
  })

  it('provides a manual fallback when the browser denies clipboard access', async () => {
    setClipboard({ writeText: vi.fn().mockRejectedValue(new Error('permission denied')) })
    const view = mount(CodeSample, { props: { code: '<button>OK</button>', label: 'contoh HTML' } })
    try {
      await view.get('button').trigger('click')
      await flushPromises()
      expect(view.get('[role="status"]').text()).toContain('Pilih teks kode')
      expect(view.get('pre').attributes('tabindex')).toBe('0')
      expect(view.get('code').text()).toBe('<button>OK</button>')
    }
    finally {
      view.unmount()
    }
  })
})
