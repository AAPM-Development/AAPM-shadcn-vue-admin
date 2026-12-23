import { describe, expect, it } from 'vitest'

import { canonicalNumberId, formatCompact, formatNumber, formatPercent, formatQuantity, formatRelativeId, formatRupiah, formatSigned, parseNumberId } from '../format-id'

describe('formatNumber', () => {
  it('uses period thousands separators', () => {
    expect(formatNumber(12450)).toBe('12.450')
  })

  it('formats negative decimals with a comma', () => {
    expect(formatNumber(-1234.5, 1)).toBe('-1.234,5')
  })
})

describe('formatPercent', () => {
  it('treats input as percent units', () => {
    expect(formatPercent(92.4)).toBe('92,4%')
  })

  it('respects the digits argument', () => {
    expect(formatPercent(7, 0)).toBe('7%')
  })
})

describe('formatRupiah', () => {
  // "Rp" and the figure stay on one line: the space between them does not break
  const rp = (text: string) => text.replace(' ', '\u00A0')

  it('always shows the cents', () => {
    expect(formatRupiah(1_000_000)).toBe(rp('Rp 1.000.000,00'))
    expect(formatRupiah(1500.5)).toBe(rp('Rp 1.500,50'))
    expect(formatRupiah(0)).toBe(rp('Rp 0,00'))
    expect(formatRupiah(9_999_999_999.99)).toBe(rp('Rp 9.999.999.999,99'))
  })

  it('puts the minus before Rp and never shows a negative zero', () => {
    expect(formatRupiah(-1500.5)).toBe(rp('-Rp 1.500,50'))
    expect(formatRupiah(-0.001)).toBe(rp('Rp 0,00'))
  })

  it('keeps a stored fraction when asked', () => {
    expect(formatRupiah(1234.5678, { digits: 4 })).toBe(rp('Rp 1.234,5678'))
  })

  it('compacts for a chart axis or a headline', () => {
    expect(formatRupiah(1_200_000_000, { compact: true })).toBe(rp('Rp 1,2 M'))
    expect(formatRupiah(482_650_000, { compact: true })).toBe(rp('Rp 482,7 jt'))
  })
})

describe('formatQuantity', () => {
  it('shows only the decimals a quantity has', () => {
    expect(formatQuantity(1500)).toBe('1.500')
    expect(formatQuantity(1234.5)).toBe('1.234,5')
    expect(formatQuantity(0.3333, 4)).toBe('0,3333')
    expect(formatQuantity(-0.001)).toBe('0')
  })
})

describe('formatCompact', () => {
  it('leaves small values whole', () => {
    expect(formatCompact(950)).toBe('950')
  })

  it('uses rb for thousands', () => {
    expect(formatCompact(12_450)).toBe('12,5 rb')
  })

  it('uses jt for millions', () => {
    expect(formatCompact(1_250_000)).toBe('1,3 jt')
  })

  it('uses M for billions', () => {
    expect(formatCompact(1_200_000_000)).toBe('1,2 M')
  })
})

describe('formatSigned', () => {
  it('prefixes positive values with +', () => {
    expect(formatSigned(3.2)).toBe('+3,2%')
  })

  it('uses a true minus sign for negatives', () => {
    expect(formatSigned(-1.25)).toBe('−1,3%')
  })

  it('shows zero without a sign', () => {
    expect(formatSigned(0)).toBe('0,0%')
  })

  it('accepts a custom suffix', () => {
    expect(formatSigned(-0.04, 2, ' pt')).toBe('−0,04 pt')
  })
})

describe('formatRelativeId', () => {
  const now = new Date('2026-11-05T10:00:00+07:00')
  it('relative time never reads as the future', () => {
    expect(formatRelativeId(new Date(now.getTime() - 12 * 60_000), now)).toBe('12 menit yang lalu')
    expect(formatRelativeId(new Date(now.getTime() - 3 * 3_600_000), now)).toBe('3 jam yang lalu')
    expect(formatRelativeId(new Date(now.getTime() - 86_400_000), now)).toBe('kemarin')
    expect(formatRelativeId(new Date(now.getTime() + 120_000), now)).toBe('baru saja')
    expect(formatRelativeId(new Date(now.getTime() - 20_000), now)).toBe('baru saja')
    expect(formatRelativeId(undefined, now)).toBe('baru saja')
    expect(formatRelativeId(Number.NaN, now)).toBe('baru saja')
  })
})

describe('formatRelativeId · calendar days', () => {
  const now = new Date('2026-11-05T08:00:00+07:00')
  it('counts days by calendar date, not by 24-hour blocks', () => {
    expect(formatRelativeId(new Date('2026-11-04T20:00:00+07:00'), now)).toBe('12 jam yang lalu')
    expect(formatRelativeId(new Date('2026-11-04T07:00:00+07:00'), now)).toBe('kemarin')
    expect(formatRelativeId(new Date('2026-11-03T09:00:00+07:00'), now)).toBe('kemarin dulu')
  })
  it('reads a year once it is about a year', () => {
    expect(formatRelativeId(new Date(now.getTime() - 362 * 86_400_000), now)).toBe('tahun lalu')
    expect(formatRelativeId(new Date(now.getTime() - 3 * 365 * 86_400_000), now)).toBe('3 tahun yang lalu')
  })
})

describe('parseNumberId', () => {
  it('parses id-ID numbers and rejects ambiguous ones', () => {
    expect(parseNumberId('1.250')).toBe(1250)
    expect(parseNumberId('1.250,5')).toBe(1250.5)
    expect(parseNumberId('1250,5')).toBe(1250.5)
    expect(parseNumberId('12')).toBe(12)
    expect(parseNumberId(' 1.200.000,25 ')).toBe(1200000.25)
    expect(parseNumberId('-3,5')).toBe(-3.5)
    for (const bad of ['1.2.3', '1,250.5', '1.25', '', '12,3,4', 'abc', '1.2500'])
      expect(parseNumberId(bad), bad).toBeNull()
  })
})

describe('canonicalNumberId', () => {
  // Final review #2: canonicalise from the validated string, never from the float.
  it.each([
    ['1.250,5', '1.250,5'],
    ['1250,5', '1.250,5'],
    ['1250', '1.250'],
    ['1.250,50', '1.250,5'],
    ['1,000', '1'],
    ['0001250', '1.250'],
    ['0,0000001', '0,0000001'],
    ['12.345.678.901.234.567', '12.345.678.901.234.567'],
    ['-1250,5', '-1.250,5'],
    ['-0,0', '0'],
    [' 1.200 ', '1.200'],
  ])('%s → %s', (input, out) => {
    expect(canonicalNumberId(input)).toBe(out)
  })

  it('rejects what parseNumberId rejects', () => {
    for (const s of ['1.2.3', '1,250.5', '1.25', '', 'abc'])
      expect(canonicalNumberId(s), s).toBeNull()
  })
})
