// @vitest-environment happy-dom
import { mount } from '@vue/test-utils'
import { describe, expect, it } from 'vitest'
import { nextTick } from 'vue'

import ConfirmDialog from '../confirm-dialog.vue'

const closers = {
  Escape: () => window.dispatchEvent(new KeyboardEvent('keydown', { key: 'Escape' })),
  Batal: () => Array.from(document.body.querySelectorAll('button')).find(button => button.textContent?.trim() === 'Batal')!.click(),
}

describe('confirmDialog', () => {
  it.each(Object.entries(closers))('closes on %s without confirming', async (_, close) => {
    const wrapper = mount(ConfirmDialog, { props: { open: true }, attachTo: document.body })
    await nextTick()

    close()
    expect(wrapper.emitted('update:open')).toEqual([[false]])
    expect(wrapper.emitted('confirm')).toBeUndefined()

    wrapper.unmount()
  })
})
