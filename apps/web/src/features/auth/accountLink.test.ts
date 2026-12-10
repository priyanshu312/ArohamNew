import { describe, expect, it } from 'vitest'
import { accountLinkFor } from './accountLink'

const approved = (id: string) => id === 'ok'

describe('accountLinkFor', () => {
  it('asks a signed-out visitor to sign in', () => {
    expect(accountLinkFor(null, approved)).toEqual({ kind: 'signIn', label: 'Sign in' })
  })
  it('sends a customer to their account', () => {
    expect(accountLinkFor({ id: 'u1', role: 'user' }, approved)).toEqual({ kind: 'link', to: '/profile', label: 'My account' })
  })
  it('sends astrologers to their dashboard, approved or still onboarding', () => {
    expect(accountLinkFor({ id: 'ok', user_metadata: { role: 'astrologer' } }, approved)).toEqual({ kind: 'link', to: '/astrologer', label: 'Astrologer dashboard' })
    expect(accountLinkFor({ id: 'new', role: 'astrologer' }, approved)).toEqual({ kind: 'link', to: '/astrologer', label: 'Finish astrologer onboarding' })
  })
})
