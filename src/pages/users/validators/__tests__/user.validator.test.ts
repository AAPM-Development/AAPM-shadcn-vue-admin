import { describe, expect, it } from 'vitest'

import { userValidator } from '../user.validator'

const base = {
  firstName: 'Maya',
  lastName: 'Chen',
  username: 'maya.chen',
  email: 'maya.chen@example.com',
  phoneNumber: '+1 415 555 0142',
  status: 'active',
  role: 'cashier',
}

function messages(input: Partial<typeof base>) {
  const result = userValidator.safeParse({ ...base, ...input })
  return result.success ? [] : result.error.issues.map(issue => issue.message)
}

describe('user validator', () => {
  it('a blank email shows one required message, not a required and a format message together', () => {
    expect(messages({ email: '' })).toEqual(['Wajib diisi.'])
  })

  it('a malformed email shows the Indonesian format message', () => {
    expect(messages({ email: 'bukan-email' })).toEqual(['Alamat email tidak valid.'])
  })

  it('a blank name shows the required message', () => {
    expect(messages({ firstName: '' })).toEqual(['Wajib diisi.'])
  })

  it('a complete record passes', () => {
    expect(messages({})).toEqual([])
  })
})
