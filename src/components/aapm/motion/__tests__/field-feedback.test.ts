// @vitest-environment happy-dom
import { afterEach, describe, expect, it } from 'vitest'

import { fieldOf, invalidFields, watchInvalidControls } from '../motion-blur'

const flush = () => new Promise(resolve => setTimeout(resolve, 0))

describe('invalid fields shake as a whole', () => {
  afterEach(() => {
    document.body.innerHTML = ''
  })

  it('picks the field (label, control and message), not the control alone', () => {
    document.body.innerHTML = '<div data-slot="field"><label>Nama</label><input aria-invalid="true"><p>Salah</p></div>'
    const [field] = invalidFields(document.body)
    expect(field?.dataset.slot).toBe('field')
    expect(field?.querySelector('label')).not.toBeNull()
    expect(field?.querySelector('p')).not.toBeNull()
  })

  it('counts a field once even when several of its controls are invalid', () => {
    document.body.innerHTML = '<div data-slot="field"><input aria-invalid="true"><input aria-invalid="true"></div>'
    expect(invalidFields(document.body)).toHaveLength(1)
  })

  it('falls back to the parent when a control has no field wrapper', () => {
    document.body.innerHTML = '<section><input id="x" aria-invalid="true"></section>'
    const input = document.getElementById('x')!
    expect(fieldOf(input)).toBe(input.parentElement)
  })

  it('reports nothing when no control is invalid', () => {
    document.body.innerHTML = '<div data-slot="field"><input></div>'
    expect(invalidFields(document.body)).toEqual([])
  })

  it('calls back once when a control turns invalid, not again while it stays invalid', async () => {
    document.body.innerHTML = '<div data-slot="field"><input id="e"></div>'
    const seen: HTMLElement[] = []
    const stop = watchInvalidControls(document.body, control => seen.push(control))
    const input = document.getElementById('e')!
    input.setAttribute('aria-invalid', 'true')
    await flush()
    input.setAttribute('aria-invalid', 'true')
    await flush()
    input.removeAttribute('aria-invalid')
    await flush()
    input.setAttribute('aria-invalid', 'true')
    await flush()
    stop()
    expect(seen).toEqual([input, input])
  })
})
