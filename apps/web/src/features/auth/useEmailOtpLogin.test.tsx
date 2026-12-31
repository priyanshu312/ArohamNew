import { http, HttpResponse } from 'msw'
import { renderHook } from '@testing-library/react'
import { beforeEach, describe, expect, it, vi } from 'vitest'
import { server } from '../../../test/msw/server'
import { useEmailOtpLogin } from './useEmailOtpLogin'

const login = vi.fn()
vi.mock('@ishavya/shared-auth', () => ({ useAuth: () => ({ login }) }))
vi.mock('@ishavya/shared-services', () => ({
  applySupabaseAuth: vi.fn(async () => true),
  firebaseAuth: { currentUser: null },
  supabase: {
    auth: { getSession: async () => ({ data: { session: null } }) },
  },
}))

const hook = () => renderHook(() => useEmailOtpLogin()).result.current
let otpSends = 0
beforeEach(() => {
  login.mockReset()
  otpSends = 0
  server.use(http.post('*/api/auth/otp/send', async ({ request }) => {
    otpSends++
    const b: any = await request.json()
    return HttpResponse.json({ success: true, email: b.email })
  }))
})

describe('sendOtp', () => {
  it('sends the code to a registered customer', async () => {
    server.use(http.get('*/api/auth/user-by-email', () => HttpResponse.json({ exists: true, status: 'ACTIVE' })))
    expect(await hook().sendOtp({ email: ' Asha@X.in ', name: '', tab: 'signin', astrologer: false }))
      .toEqual({ status: 'sent', sentTo: 'asha@x.in' })
  })

  it('moves an unknown email to sign-up without sending a code', async () => {
    server.use(http.get('*/api/auth/user-by-email', () => HttpResponse.json({ error: 'No account' }, { status: 404 })))
    expect(await hook().sendOtp({ email: 'new@x.in', name: '', tab: 'signin', astrologer: false })).toEqual({ status: 'not-registered' })
    expect(otpSends).toBe(0)
  })

  it('refuses blocked accounts', async () => {
    server.use(http.get('*/api/auth/user-by-email', () => HttpResponse.json({ exists: true, status: 'BLOCKED' })))
    expect(await hook().sendOtp({ email: 'b@x.in', name: '', tab: 'signin', astrologer: false })).toEqual({ status: 'blocked' })
  })

  it('needs a valid email, and a name to sign up', async () => {
    expect(await hook().sendOtp({ email: 'nope', name: '', tab: 'signin', astrologer: false })).toEqual({ status: 'invalid-email' })
    expect(await hook().sendOtp({ email: 'a@x.in', name: ' ', tab: 'signup', astrologer: false })).toEqual({ status: 'name-required' })
  })

  it('says so when the server is unreachable instead of treating the email as new', async () => {
    server.use(http.get('*/api/auth/user-by-email', () => HttpResponse.json({ error: 'down' }, { status: 503 })))
    expect(await hook().sendOtp({ email: 'a@x.in', name: '', tab: 'signin', astrologer: false })).toMatchObject({ status: 'error' })
  })

  it('checks astrologer accounts in astrologer mode', async () => {
    server.use(http.get('*/api/auth/astrologer-by-email', () => HttpResponse.json({ exists: true, status: 'ACTIVE' })))
    expect(await hook().sendOtp({ email: 'g@x.in', name: '', tab: 'signin', astrologer: true })).toMatchObject({ status: 'sent' })
  })

  it('refuses a blocked astrologer', async () => {
    server.use(http.get('*/api/auth/astrologer-by-email', () => HttpResponse.json({ exists: true, status: 'BLOCKED' })))
    expect(await hook().sendOtp({ email: 'g@x.in', name: '', tab: 'signin', astrologer: true })).toEqual({ status: 'blocked' })
  })
})

describe('verifyOtp', () => {
  it('signs the customer in with the account the server returns, and stores the session', async () => {
    server.use(http.post('*/api/auth/otp/verify', () =>
      HttpResponse.json({ token: 'tok', user: { id: 'u1', email: 'a@x.in', full_name: 'Asha', phone: '9876543210' } })))
    expect(await hook().verifyOtp({ email: 'a@x.in', code: '111111', name: '', phone: '', astrologer: false }))
      .toEqual({ status: 'signed-in', role: 'customer', userId: 'u1' })
    expect(localStorage.getItem('Ishavya_auth_token')).toBe('tok')
    expect(login).toHaveBeenCalledWith({ id: 'u1', email: 'a@x.in', user_metadata: { full_name: 'Asha', phone: '9876543210' } })
  })

  it('reports a wrong code', async () => {
    server.use(http.post('*/api/auth/otp/verify', () => HttpResponse.json({ error: 'Invalid or expired code.' }, { status: 401 })))
    expect(await hook().verifyOtp({ email: 'a@x.in', code: '000000', name: '', phone: '', astrologer: false }))
      .toEqual({ status: 'invalid-code', message: 'Invalid or expired code.' })
    expect(login).not.toHaveBeenCalled()
  })

  it('refuses a blocked account', async () => {
    server.use(http.post('*/api/auth/otp/verify', () => HttpResponse.json({ error: "Sorry, you are blocked. Can't login." }, { status: 403 })))
    expect(await hook().verifyOtp({ email: 'a@x.in', code: '111111', name: '', phone: '', astrologer: false })).toEqual({ status: 'blocked' })
  })

  it('signs an astrologer in and remembers their profile for the dashboard', async () => {
    server.use(http.post('*/api/auth/otp/verify', () =>
      HttpResponse.json({ token: 'tok', astrologer: { id: 'a1', email: 'g@x.in', full_name: 'Guruji', bio: 'Vedic', status: 'ACTIVE' } })))
    expect(await hook().verifyOtp({ email: 'g@x.in', code: '111111', name: '', phone: '', astrologer: true }))
      .toEqual({ status: 'signed-in', role: 'astrologer' })
    expect(login.mock.calls[0][0]).toMatchObject({ id: 'a1', role: 'astrologer' })
    expect(JSON.parse(localStorage.getItem('Ishavya_registered_astrologers')!)[0]).toMatchObject({ id: 'a1', name: 'Guruji' })
    expect(localStorage.getItem('Ishavya_astro_wizard_done_a1')).toBe('true')
  })
})
