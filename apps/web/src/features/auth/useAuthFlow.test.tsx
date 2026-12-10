import { act, renderHook } from '@testing-library/react'
import { MemoryRouter } from 'react-router'
import type { ReactNode } from 'react'
import { beforeEach, describe, expect, it, vi } from 'vitest'
import { useAuthFlow } from './useAuthFlow'

const closeAuth = vi.fn()
vi.mock('@ishavya/shared-auth', () => ({ useAuth: () => ({ closeAuth }) }))
const navigate = vi.fn()
vi.mock('react-router', async orig => ({ ...(await orig<typeof import('react-router')>()), useNavigate: () => navigate }))
const otp = vi.hoisted(() => ({
  sendOtp: vi.fn(),
  verifyOtp: vi.fn(),
  completeProfile: vi.fn(async () => {}),
  blockedMessage: 'blocked!',
}))
vi.mock('./useEmailOtpLogin', () => ({ useEmailOtpLogin: () => otp }))

const setup = (url = '/auth') => {
  window.history.replaceState(null, '', url.split('?')[0])
  const wrapper = ({ children }: { children: ReactNode }) => <MemoryRouter initialEntries={[url]}>{children}</MemoryRouter>
  return renderHook(() => useAuthFlow(), { wrapper }).result
}

beforeEach(() => {
  vi.clearAllMocks()
  localStorage.clear()
  sessionStorage.clear()
})

describe('useAuthFlow', () => {
  it('sends the code and moves to the code step', async () => {
    otp.sendOtp.mockResolvedValue({ status: 'sent', sentTo: 'a@b.co' })
    const r = setup()
    act(() => r.current.setEmail('a@b.co'))
    await act(() => r.current.sendCode())
    expect(otp.sendOtp).toHaveBeenCalledWith({ email: 'a@b.co', name: '', tab: 'signin', astrologer: false })
    expect(r.current.step).toBe('otp')
    expect(r.current.sentTo).toBe('a@b.co')
    expect(r.current.canResend).toBe(false)
  })

  it('switches to sign-up when the email has no account', async () => {
    otp.sendOtp.mockResolvedValue({ status: 'not-registered' })
    const r = setup()
    await act(() => r.current.sendCode())
    expect(r.current.tab).toBe('signup')
    expect(r.current.step).toBe('email')
    expect(r.current.error).toMatch(/new here/)
  })

  it('shows the blocked message', async () => {
    otp.sendOtp.mockResolvedValue({ status: 'blocked' })
    const r = setup()
    await act(() => r.current.sendCode())
    expect(r.current.error).toBe('blocked!')
  })

  it('refuses a short code without calling the server', async () => {
    const r = setup()
    await act(() => r.current.verify('12'))
    expect(otp.verifyOtp).not.toHaveBeenCalled()
    expect(r.current.error).toMatch(/all 6 digits/)
  })

  it('signs in and returns to the redirect target', async () => {
    otp.verifyOtp.mockResolvedValue({ status: 'signed-in', role: 'customer', userId: 'u1' })
    const r = setup('/auth?redirect=%2Fcheckout')
    await act(() => r.current.verify('111111'))
    expect(closeAuth).toHaveBeenCalledWith(true)
    expect(navigate).toHaveBeenCalledWith('/checkout', { replace: true })
  })

  it('sends astrologers to their dashboard', async () => {
    otp.verifyOtp.mockResolvedValue({ status: 'signed-in', role: 'astrologer' })
    const r = setup('/auth?role=astrologer')
    expect(r.current.astrologer).toBe(true)
    await act(() => r.current.verify('111111'))
    expect(navigate).toHaveBeenCalledWith('/astrologer')
  })

  it('clears the boxes after a wrong code', async () => {
    otp.verifyOtp.mockResolvedValue({ status: 'invalid-code', message: 'Wrong code' })
    const r = setup()
    act(() => r.current.setOtp(['1', '2', '3', '4', '5', '6']))
    await act(() => r.current.verify())
    expect(r.current.error).toBe('Wrong code')
    expect(r.current.otp.join('')).toBe('')
  })

  it('saves the profile to the verified account, then finishes', async () => {
    otp.verifyOtp.mockResolvedValue({ status: 'needs-profile', userId: 'u9' })
    const r = setup('/signup')
    expect(r.current.tab).toBe('signup')
    await act(() => r.current.verify('111111'))
    expect(r.current.step).toBe('profile')
    act(() => r.current.setName('Asha'))
    await act(() => r.current.completeProfile())
    expect(otp.completeProfile).toHaveBeenCalledWith(expect.objectContaining({ userId: 'u9', name: 'Asha' }))
    expect(navigate).toHaveBeenCalledWith('/', { replace: true })
  })

  it('only resends once the timer allows it', async () => {
    otp.sendOtp.mockResolvedValue({ status: 'sent', sentTo: 'a@b.co' })
    const r = setup()
    await act(() => r.current.sendCode())
    act(() => r.current.resend())
    expect(otp.sendOtp).toHaveBeenCalledTimes(1)
    act(() => r.current.onResendReady())
    await act(async () => r.current.resend())
    expect(otp.sendOtp).toHaveBeenCalledTimes(2)
    expect(r.current.sendCount).toBe(2)
  })
})
