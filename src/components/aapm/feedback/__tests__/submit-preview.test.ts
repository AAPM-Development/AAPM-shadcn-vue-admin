// @vitest-environment happy-dom
import { mount } from '@vue/test-utils'
import { describe, expect, it } from 'vitest'

import { rowsOf } from '../submit-preview'
import SubmitPreview from '../SubmitPreview.vue'

describe('submit preview rows', () => {
  it('turns submitted values into labelled rows in the label order, not a JSON dump', () => {
    const rows = rowsOf(
      { firstName: 'Noah', email: '', active: true, urls: [{ value: 'https://a.id' }, { value: 'https://b.id' }] },
      { firstName: 'Nama depan', email: 'Alamat email', active: 'Aktif', urls: 'Tautan', missing: 'Diabaikan' },
    )
    expect(rows).toEqual([
      { label: 'Nama depan', value: 'Noah' },
      { label: 'Alamat email', value: '-' },
      { label: 'Aktif', value: 'Ya' },
      { label: 'Tautan', value: 'https://a.id, https://b.id' },
      { label: 'Diabaikan', value: '-' },
    ])
  })

  it('formats dates in Indonesian and plain lists as text', () => {
    const rows = rowsOf({ dob: new Date(2026, 10, 18), items: ['Kandang', 'Gudang'] }, { dob: 'Tanggal lahir', items: 'Item' })
    expect(rows[0].value).toBe('18 November 2026')
    expect(rows[1].value).toBe('Kandang, Gudang')
  })
})

describe('submit preview card', () => {
  it('shows the egg bumper signature, the rows and a preview note, with a short id', () => {
    const wrapper = mount(SubmitPreview, {
      props: { rows: [{ label: 'Nama depan', value: 'Noah' }], id: '59794a19-a2e3-4a47-a925-89a3e02ff648' },
    })
    expect(wrapper.find('[data-aapm-bumper][data-size="toast"]').exists()).toBe(true)
    expect(wrapper.find('.aapm-bumper-words').attributes('aria-label')).toBe('Pratinjau data')
    expect(wrapper.text()).toContain('Nama depan')
    expect(wrapper.text()).toContain('Noah')
    expect(wrapper.text()).toContain('Belum disimpan ke server.')
    expect(wrapper.text()).toContain('ID 59794a19')
    expect(wrapper.text()).not.toContain('{')
    expect(wrapper.text()).not.toContain('a925-89a3e02ff648')
  })
})
