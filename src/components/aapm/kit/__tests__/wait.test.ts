// @vitest-environment happy-dom

import { mount } from '@vue/test-utils'
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'

import BusyButton from '../BusyButton.vue'
import { beginWait, waitFor, waitLabel } from '../wait'

describe('waiting', () => {
  beforeEach(() => void vi.useFakeTimers())
  afterEach(() => void vi.useRealTimers())

  it('says nothing about quick work', async () => {
    const done = beginWait()
    vi.advanceTimersByTime(299)
    done()
    vi.advanceTimersByTime(5000)
    expect(waitLabel.value).toBe('')
  })

  it('appears after a moment and leaves the instant the work is done', () => {
    const done = beginWait()
    vi.advanceTimersByTime(300)
    expect(waitLabel.value).toBe('Memuat data…')
    done()
    expect(waitLabel.value).toBe('')
  })

  it('stays while any work is left', () => {
    const first = beginWait('Memuat faktur…')
    const second = beginWait('Mengunduh laporan…')
    vi.advanceTimersByTime(300)
    expect(waitLabel.value).toBe('Mengunduh laporan…')
    second()
    second()
    expect(waitLabel.value).toBe('Memuat faktur…')
    first()
    expect(waitLabel.value).toBe('')
  })

  it('hands back the result, and the error, of the work itself, never later', async () => {
    await expect(waitFor(Promise.resolve(7))).resolves.toBe(7)
    await expect(waitFor(async () => {
      throw new Error('gagal')
    })).rejects.toThrow('gagal')
    expect(vi.getTimerCount()).toBe(0)
  })
})

describe('busyButton', () => {
  it('keeps its name and cannot be pressed twice', () => {
    const w = mount(BusyButton, { props: { busy: true }, slots: { default: 'Simpan' } })
    expect(w.text()).toBe('Simpan')
    expect(w.attributes()).toHaveProperty('disabled')
    expect(w.attributes('aria-busy')).toBe('true')
  })
})
