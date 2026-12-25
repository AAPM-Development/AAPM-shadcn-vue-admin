// @vitest-environment happy-dom
import { flushPromises, mount } from '@vue/test-utils'
import { afterEach, describe, expect, it, vi } from 'vitest'
import { ref } from 'vue'

import InlineCopyText from '../InlineCopyText.vue'
import { inlineCopyTextVariants, isMonospaceVariant, resolveInlineCopyTextSize } from '../variants'

const clipboard = {
  copied: ref(false),
  isSupported: ref(true),
  copy: vi.fn<() => Promise<void>>(),
}

vi.mock('@vueuse/core', async importOriginal => ({
  ...await importOriginal<typeof import('@vueuse/core')>(),
  useClipboard: () => clipboard,
}))

describe('inlineCopyText variants', () => {
  it('identifies monospace variants', () => {
    expect(isMonospaceVariant('mono')).toBe(true)
    expect(isMonospaceVariant('mono-secondary')).toBe(true)
    expect(isMonospaceVariant('body')).toBe(false)
  })

  it('renders monospace one step smaller, never below xs', () => {
    const { size } = inlineCopyTextVariants
    expect(resolveInlineCopyTextSize('body')).toBe(size.base)
    expect(resolveInlineCopyTextSize('body', 'lg')).toBe(size.lg)
    expect(resolveInlineCopyTextSize('mono')).toBe(size.sm)
    expect(resolveInlineCopyTextSize('mono', 'xs')).toBe(size.xs)
    expect(resolveInlineCopyTextSize('mono', 'lg')).toBe(size.base)
  })
})

describe('inlineCopyText', () => {
  afterEach(() => {
    clipboard.copied.value = false
    clipboard.isSupported.value = true
    clipboard.copy.mockReset()
  })

  it('copies the value, says so and emits copy', async () => {
    clipboard.copy.mockImplementation(async () => {
      clipboard.copied.value = true
    })
    const wrapper = mount(InlineCopyText, { props: { value: 'SO-DEMO-001' } })
    const button = wrapper.get('button')
    expect(button.attributes('aria-label')).toBe('Salin SO-DEMO-001')

    await button.trigger('click')
    await flushPromises()

    expect(clipboard.copy).toHaveBeenCalledOnce()
    expect(wrapper.emitted('copy')).toHaveLength(1)
    expect(wrapper.get('[aria-live="polite"]').text()).toBe('Tersalin')
  })

  it('stays quiet when the browser refuses', async () => {
    clipboard.copy.mockRejectedValue(new Error('denied'))
    const wrapper = mount(InlineCopyText, { props: { value: 'SO-DEMO-001' } })

    await wrapper.get('button').trigger('click')
    await flushPromises()

    expect(wrapper.emitted('copy')).toBeUndefined()
    expect(wrapper.get('[aria-live="polite"]').text()).toBe('')
  })

  it('does not repeat the value when the label already holds it', () => {
    const wrapper = mount(InlineCopyText, {
      props: { value: 'nama@example.com', labels: { copyAction: 'Salin email nama@example.com' } },
    })
    expect(wrapper.get('button').attributes('aria-label')).toBe('Salin email nama@example.com')
  })

  it('is disabled, with the reason in its name, when the browser cannot copy', () => {
    clipboard.isSupported.value = false
    const button = mount(InlineCopyText, { props: { value: 'SO-DEMO-001' } }).get('button')
    expect(button.attributes()).toHaveProperty('disabled')
    expect(button.attributes('aria-label')).toBe('Peramban ini tidak dapat menyalin otomatis: SO-DEMO-001')
  })
})
