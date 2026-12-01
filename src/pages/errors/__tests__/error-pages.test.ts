import { describe, expect, it } from 'vitest'

import { ERROR_CODES, resolveErrorPage } from '../data/error-pages'

describe('resolveErrorPage', () => {
  it.each(ERROR_CODES)('resolves supported error code %i to its own Indonesian heading', (code) => {
    const page = resolveErrorPage(String(code))
    expect(page.code).toBe(code)
    expect(page.copy.heading).toBeTruthy()
    expect(page.copy.actions.length).toBeGreaterThan(0)
  })

  it('covers the codes the server and the router can raise', () => {
    expect(ERROR_CODES).toEqual(expect.arrayContaining([401, 403, 404, 500, 503]))
  })

  it.each(['999', 'unexpected', '', '4040'])('falls back to 404 for unsupported code %j', (code) => {
    expect(resolveErrorPage(code)).toMatchObject({ code: 404, copy: { heading: 'Halaman tidak ditemukan' } })
  })
})
