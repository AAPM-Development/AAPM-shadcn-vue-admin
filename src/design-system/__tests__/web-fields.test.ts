// @vitest-environment happy-dom

import { afterEach, describe, expect, it, vi } from 'vitest'

import { upgradeField } from '../../../packages/aapm-theme/src/runtime/web-fields'

function field(html: string) {
  document.body.innerHTML = `<form>${html}</form>`
  const input = document.querySelector('input')!
  upgradeField(input)
  return input
}

/** Livewire and Alpine read a field through its own events, not through the form. */
describe('fields of the web kit under wire:model', () => {
  afterEach(() => {
    document.body.replaceChildren()
    vi.restoreAllMocks()
  })

  it('tells a date typed in the visible field to whoever listens to the date field', () => {
    const native = field('<input type="date" name="tanggal" value="2026-12-23" data-aapm-date>')
    const heard: string[] = []
    native.addEventListener('input', () => heard.push(native.value))
    const text = document.querySelector<HTMLInputElement>('.aapm-web-date input[type="text"]')!
    text.value = '05/11/2026'
    text.setSelectionRange(10, 10)
    text.dispatchEvent(new Event('input', { bubbles: true }))
    expect(heard).toEqual(['2026-11-05'])
  })

  it('warns aloud when wire:model or x-model would read an amount as it is shown', () => {
    const error = vi.spyOn(console, 'error').mockImplementation(() => {})
    field('<input name="jumlah" value="1000000" data-aapm-number="currency">')
    expect(error).not.toHaveBeenCalled()
    for (const name of ['wire:model', 'wire:model.live', 'x-model']) {
      error.mockClear()
      field(`<input name="jumlah" value="1000000" data-aapm-number="currency" ${name}="jumlah">`)
      expect(error, name).toHaveBeenCalledOnce()
      expect(error.mock.calls[0][0]).toContain('aapm-change')
    }
  })
})
