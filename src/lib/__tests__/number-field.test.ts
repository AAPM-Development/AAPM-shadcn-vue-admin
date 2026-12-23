import { describe, expect, it } from 'vitest'

import type { NumberFieldOptions, NumberFieldView } from '../number-field'

import { editNumber, leaveNumber, numberFieldOptions, plainNumber, readPasted, showNumber } from '../number-field'

const money = numberFieldOptions('currency')
const whole = numberFieldOptions('integer')
const quantity = numberFieldOptions('quantity')
const signed = numberFieldOptions('currency', 2, true)

/** Types the keys one by one as a browser does: at the caret, `<` is Backspace, `>` Delete, `[` and `]` move the caret. */
function type(keys: string, options: NumberFieldOptions, from = '') {
  let view: NumberFieldView = { text: from, caret: from.length }
  for (const key of keys) {
    const { text, caret } = view
    if (key === '[') {
      view = { ...view, caret: Math.max(0, caret - 1) }
    }
    else if (key === ']') {
      view = { ...view, caret: Math.min(text.length, caret + 1) }
    }
    else if (key === '<') {
      view = caret ? editNumber(view, text.slice(0, caret - 1) + text.slice(caret), caret - 1, options, true) : view
    }
    else if (key === '>') {
      view = caret < text.length ? editNumber(view, text.slice(0, caret) + text.slice(caret + 1), caret, options, false) : view
    }
    else {
      view = editNumber(view, text.slice(0, caret) + key + text.slice(caret), caret + 1, options)
    }
  }
  return view
}

const typed = (keys: string, options: NumberFieldOptions, from = '') => type(keys, options, from).text
const sent = (keys: string, options: NumberFieldOptions) => plainNumber(leaveNumber(typed(keys, options), options))

describe('a money field shows Rp 1.000.000,00 and sends 1000000', () => {
  it.each([
    ['1000000', '1.000.000', '1.000.000,00', '1000000'],
    ['1500,5', '1.500,5', '1.500,50', '1500.5'],
    ['1500.5', '1.500,5', '1.500,50', '1500.5'], // the dot of the number pad
    ['1.500', '1.500', '1.500,00', '1500'], // thousands: a third digit
    ['1.500.000', '1.500.000', '1.500.000,00', '1500000'],
    ['1500,', '1.500,', '1.500,00', '1500'],
    [',5', '0,5', '0,50', '0.5'],
    ['0', '0', '0,00', '0'],
    ['007', '7', '7,00', '7'],
    ['12,345', '12,34', '12,34', '12.34'],
    ['9999999999999,99', '9.999.999.999.999,99', '9.999.999.999.999,99', '9999999999999.99'],
    ['abc', '', '', ''],
  ])('types %s', (keys, shown, left, plain) => {
    expect(typed(keys, money)).toBe(shown)
    expect(leaveNumber(typed(keys, money), money)).toBe(left)
    expect(sent(keys, money)).toBe(plain)
  })

  it('never lets typed decimals grow a whole number: 2500,00 is 2500', () => {
    expect(typed('2500,00', whole)).toBe('2.500')
    expect(typed('2.500', whole)).toBe('2.500')
    expect(typed('2500,00', whole, '')).not.toBe('250.000')
  })

  it('keeps a quantity as it is: no painted decimals', () => {
    expect(leaveNumber(typed('1234,5', quantity), quantity)).toBe('1.234,5')
    expect(leaveNumber(typed('1234', quantity), quantity)).toBe('1.234')
  })

  it('takes a minus only where the field allows one', () => {
    expect(typed('-1500', money)).toBe('1.500')
    expect(typed('-1500', signed)).toBe('-1.500')
    expect(sent('-1500,25', signed)).toBe('-1500.25')
    expect(sent('-0', signed)).toBe('0')
  })
})

describe('editing in the middle', () => {
  it('keeps the caret behind the digit that was typed', () => {
    const view = type('[[[9', money, '1.000')
    expect(view).toMatchObject({ text: '19.000', caret: 2 })
    expect(type('[[[[[9', money, '1.000')).toMatchObject({ text: '91.000', caret: 1 })
  })

  it('backspace on a period takes the digit before it, delete the digit behind it', () => {
    expect(typed('[[[<', money, '1.234')).toBe('234')
    expect(typed('[[[[>', money, '1.234')).toBe('134')
  })

  it('erases to empty', () => {
    expect(typed('<<<<<', money, '1.234')).toBe('')
    expect(plainNumber('')).toBe('')
  })

  it('a second comma is not taken', () => {
    expect(typed('12,5,7', money)).toBe('12,57')
  })

  it('replaces a selection', () => {
    expect(editNumber({ text: '1.234.567', caret: 9 }, '1.29', 4, money).text).toBe('129')
    expect(editNumber({ text: '1.234', caret: 5 }, '7', 1, money).text).toBe('7')
  })
})

describe('pasting', () => {
  it.each([
    ['Rp 1.000.000,00', '1000000,00'],
    ['1,000,000.00', '1000000,00'],
    ['1500000.5', '1500000,5'],
    ['1.500', '1500'],
    ['1,500', '1500'],
    ['1,5', '1,5'],
    ['1.234.567', '1234567'],
    ['-2.500,75', '-2500,75'],
  ])('reads %s', (text, raw) => expect(readPasted(text, money)).toBe(raw))

  it('puts a pasted amount in the field', () => {
    expect(editNumber({ text: '', caret: 0 }, 'Rp 12.345.678,90', 16, money).text).toBe('12.345.678,90')
    expect(editNumber({ text: '', caret: 0 }, '12,345,678.90', 13, whole).text).toBe('12.345.678')
  })
})

describe('values of the app and the server', () => {
  it.each([
    [1000000, money, '1.000.000,00'],
    ['1500000.50', money, '1.500.000,50'],
    [0, money, '0,00'],
    [null, money, ''],
    ['', money, ''],
    ['abc', money, ''],
    [-2500.25, money, '-2.500,25'],
    [1234.5, quantity, '1.234,5'],
    ['0.333333', money, '0,333333'], // a stored fraction is not rounded because it is shown
    [1e21, whole, '1.000.000.000.000.000.000.000'],
  ])('shows %s', (value, options, shown) => expect(showNumber(value, options)).toBe(shown))

  it('round trip: what is shown is what was given', () => {
    for (const value of ['0', '7', '1500.5', '9999999999999.99', '-12.05'])
      expect(plainNumber(showNumber(value, signed))).toBe(value)
  })
})
