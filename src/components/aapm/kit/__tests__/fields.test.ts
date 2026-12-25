// @vitest-environment happy-dom

import type { VueWrapper } from '@vue/test-utils'

import { mount } from '@vue/test-utils'
import { afterEach, describe, expect, it, vi } from 'vitest'

import DateInput from '../DateInput.vue'
import DateRangeInput from '../DateRangeInput.vue'
import { focusFirstError } from '../form'
import FormItem from '../FormItem.vue'
import NumberInput from '../NumberInput.vue'

let wrapper: VueWrapper<any> | undefined
afterEach(() => {
  wrapper?.unmount()
  document.body.innerHTML = ''
})

const visible = (w: VueWrapper<any>) => w.get<HTMLInputElement>('input:not([type="hidden"])')
const sent = (w: VueWrapper<any>) => w.get<HTMLInputElement>('input[type="hidden"]').element.value
const lastModel = (w: VueWrapper<any>, name = 'update:modelValue') => w.emitted<[unknown]>(name)?.at(-1)?.[0]

/** Key by key, as a person types: the field may rewrite itself in between. */
async function type(w: VueWrapper<any>, keys: string) {
  const input = visible(w)
  for (const key of keys) {
    const at = input.element.selectionStart ?? input.element.value.length
    await input.trigger('beforeinput', { inputType: 'insertText' })
    input.element.value = input.element.value.slice(0, at) + key + input.element.value.slice(input.element.selectionEnd ?? at)
    input.element.setSelectionRange(at + 1, at + 1)
    await input.trigger('input')
  }
}

describe('numberInput', () => {
  it('shows one million the Indonesian way and sends the plain figure', async () => {
    wrapper = mount(NumberInput, { props: { kind: 'currency', name: 'amount' }, attachTo: document.body })
    expect(wrapper.text()).toContain('Rp')

    await type(wrapper, '1000000')
    expect(visible(wrapper).element.value).toBe('1.000.000')
    await visible(wrapper).trigger('blur')
    expect(visible(wrapper).element.value).toBe('1.000.000,00')

    expect(lastModel(wrapper)).toBe(1_000_000)
    expect(Number(sent(wrapper))).toBe(1_000_000)
    expect(sent(wrapper)).not.toMatch(/,|\..*\./)
  })

  it('keeps every digit of billions when the model is text', async () => {
    wrapper = mount(NumberInput, { props: { 'kind': 'currency', 'modelValue': '9999999999.99', 'modelModifiers': { string: true }, 'onUpdate:modelValue': () => {} }, attachTo: document.body })
    expect(visible(wrapper).element.value).toBe('9.999.999.999,99')
  })

  it('follows the model, and empties with it', async () => {
    wrapper = mount(NumberInput, { props: { kind: 'quantity', digits: 3, modelValue: 1250.5 } })
    expect(visible(wrapper).element.value).toBe('1.250,5')
    await wrapper.setProps({ modelValue: null })
    expect(visible(wrapper).element.value).toBe('')
  })

  it('hands its label and its error to the field itself', () => {
    wrapper = mount(NumberInput, { attrs: { 'id': 'price', 'aria-invalid': 'true' } })
    expect(visible(wrapper).attributes()).toMatchObject({ 'id': 'price', 'aria-invalid': 'true', 'inputmode': 'decimal' })
  })
})

describe('dateInput', () => {
  it('types day first and sends ISO', async () => {
    wrapper = mount(DateInput, { props: { name: 'date' }, attachTo: document.body })
    await type(wrapper, '23122026')
    expect(visible(wrapper).element.value).toBe('23/12/2026')
    expect(lastModel(wrapper)).toBe('2026-12-23')
    await wrapper.setProps({ modelValue: '2026-12-23' })
    expect(sent(wrapper)).toBe('2026-12-23')
  })

  it('refuses a day that does not exist, or outside the limits, and says so', async () => {
    wrapper = mount(DateInput, { props: { min: '2026-12-01' }, attachTo: document.body })
    await type(wrapper, '31022026')
    await visible(wrapper).trigger('blur')
    expect(visible(wrapper).attributes('aria-invalid')).toBe('true')
    expect(visible(wrapper).element.validationMessage).toContain('23/12/2026')

    visible(wrapper).element.value = '30/11/2026'
    await visible(wrapper).trigger('input')
    await visible(wrapper).trigger('blur')
    expect(visible(wrapper).element.validationMessage).toBe('Pilih tanggal mulai 01/12/2026.')
  })

  it('opens only its own calendar in a range, and keeps the order', async () => {
    wrapper = mount(DateRangeInput, { props: { label: 'Periode', start: '2026-12-01', end: '2026-12-10' }, attachTo: document.body })
    await wrapper.findAll('input:not([type="hidden"])')[1]!.trigger('click')
    // Reka loads the popover content on first open
    await vi.waitFor(() => expect(document.querySelectorAll('[data-slot="popover-content"]')).toHaveLength(1))

    await wrapper.setProps({ start: '2026-12-15' })
    expect(lastModel(wrapper, 'update:end')).toBe('2026-12-15')
  })
})

describe('formItem', () => {
  const field = (error?: string) => mount(FormItem, {
    props: { label: 'Pemasok', hint: 'Nama di faktur.', required: true, error },
    slots: { default: '<template #default="field"><input v-bind="field"></template>' },
    attachTo: document.body,
  })

  it('ties name, hint and error to the control', async () => {
    wrapper = field()
    const input = wrapper.get('input')
    expect(wrapper.get('label').attributes('for')).toBe(input.attributes('id'))
    expect(document.getElementById(input.attributes('aria-describedby')!)?.textContent).toContain('Nama di faktur.')
    expect(input.attributes('aria-invalid')).toBeUndefined()

    await wrapper.setProps({ error: 'Pilih pemasok.' })
    expect(input.attributes('aria-invalid')).toBe('true')
    expect(document.getElementById(input.attributes('aria-describedby')!)?.textContent).toContain('Pilih pemasok.')
  })

  it('takes the reader to the first field that was refused', () => {
    wrapper = field('Pilih pemasok.')
    window.matchMedia ??= (() => ({ matches: true })) as unknown as typeof window.matchMedia
    expect(focusFirstError(document)).toBe(true)
    expect(document.activeElement).toBe(wrapper.get('input').element)
  })
})
