import { describe, expect, it } from 'vitest'

import { readDate, showDate, typeDate } from '../date-field'

const today = new Date(2026, 11, 23)
const type = (keys: string) => [...keys].reduce((text, key) => typeDate(text + key, true, false), '')

describe('dates are day first', () => {
  it.each([
    ['23/12/2026', '2026-12-23'],
    ['5/6/2026', '2026-06-05'],
    ['5-6-26', '2026-06-05'],
    ['23.12.2026', '2026-12-23'],
    ['23122026', '2026-12-23'],
    ['23/12', '2026-12-23'],
    ['2026-12-23', '2026-12-23'],
    ['29/2/2028', '2028-02-29'],
  ])('reads %s', (text, iso) => expect(readDate(text, today)).toBe(iso))

  it.each(['31/2/2026', '29/2/2026', '12/13/2026', '0/1/2026', 'besok', '', '2026'])('refuses %s', text => expect(readDate(text, today)).toBeNull())

  it('shows what was stored, without a time zone', () => {
    expect(showDate('2026-12-23')).toBe('23/12/2026')
    expect(showDate('2026-01-01T00:00:00Z')).toBe('01/01/2026')
    expect(showDate(null)).toBe('')
    expect(showDate('kosong')).toBe('')
  })
})

describe('typing', () => {
  it('writes the slashes', () => {
    expect(type('23122026')).toBe('23/12/2026')
    expect(type('2312')).toBe('23/12/')
    expect(type('23')).toBe('23/')
  })

  it('accepts slashes typed by hand and single digits', () => {
    expect(type('23/12/2026')).toBe('23/12/2026')
    expect(readDate(type('5/6/2026'), today)).toBe('2026-06-05')
  })

  it('never rewrites a correction', () => {
    expect(typeDate('23/1', true, true)).toBe('23/1')
    expect(typeDate('2/12/2026', false, false)).toBe('2/12/2026')
  })
})
