import { describe, expect, it } from 'vitest'

import { APP_TITLE, pageTitle } from '../page-title'

describe('pageTitle', () => {
  it('puts the page before the product name', () => {
    expect(pageTitle('Pengguna')).toBe(`Pengguna · ${APP_TITLE}`)
  })

  it.each([undefined, '', '   ', 42])('falls back to the product name for %j', (title) => {
    expect(pageTitle(title)).toBe(APP_TITLE)
  })
})
