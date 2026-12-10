import { fireEvent, render, screen } from '@testing-library/react'
import { MemoryRouter } from 'react-router'
import { describe, expect, it, vi } from 'vitest'
import type { AuthFlow } from '@/features/auth'
import { OtpFields } from './OtpFields'

const flow = vi.hoisted(() => ({ current: {} as any }))
vi.mock('@/features/auth', async orig => ({
  ...(await orig<typeof import('@/features/auth')>()),
  useAuthFlow: () => flow.current,
}))
const { AuthPage } = await import('./AuthPage')

const base = (over: Partial<AuthFlow> = {}): AuthFlow => ({
  step: 'email', tab: 'signin', astrologer: false, email: '', name: '', phone: '', dob: '', gender: '',
  otp: Array(6).fill(''), otpLength: 6, sentTo: '', canResend: false, sendCount: 1, loading: false, error: '', notice: '',
  setEmail: vi.fn(), setName: vi.fn(), setPhone: vi.fn(), setDob: vi.fn(), setGender: vi.fn(), setOtp: vi.fn(),
  switchTab: vi.fn(), toggleAstrologer: vi.fn(), dismissNotice: vi.fn(),
  sendCode: vi.fn(), verify: vi.fn(), resend: vi.fn(), onResendReady: vi.fn(), changeEmail: vi.fn(), completeProfile: vi.fn(),
  ...over,
} as AuthFlow)

const show = (f: AuthFlow) => {
  flow.current = f
  return render(<MemoryRouter><AuthPage /></MemoryRouter>)
}

describe('AuthPage view', () => {
  it('asks for the email and submits it', () => {
    const f = base()
    show(f)
    expect(screen.getByRole('heading', { name: 'Log in or sign up' })).toBeTruthy()
    expect(screen.queryByLabelText('Full name')).toBeNull()
    fireEvent.change(screen.getByLabelText('Email address'), { target: { value: 'a@b.co' } })
    expect(f.setEmail).toHaveBeenCalledWith('a@b.co')
    fireEvent.click(screen.getByRole('button', { name: /Get code/ }))
    expect(f.sendCode).toHaveBeenCalled()
  })

  it('asks for a name when creating an account, and shows errors', () => {
    show(base({ tab: 'signup', error: "Looks like you're new here." }))
    expect(screen.getByLabelText('Full name')).toBeTruthy()
    expect(screen.getByRole('alert').textContent).toMatch(/new here/)
  })

  it('switches between customer and astrologer login', () => {
    const f = base()
    show(f)
    fireEvent.click(screen.getByRole('button', { name: 'Log in or join here' }))
    expect(f.toggleAstrologer).toHaveBeenCalled()
  })

  it('code step: shows where it went, lets you change email, waits to resend', () => {
    const f = base({ step: 'otp', sentTo: 'a@b.co' })
    show(f)
    expect(screen.getByText('a@b.co')).toBeTruthy()
    expect(screen.getAllByRole('textbox', { name: /Digit/ })).toHaveLength(6)
    expect((screen.getByRole('button', { name: /Resend in/ }) as HTMLButtonElement).disabled).toBe(true)
    fireEvent.click(screen.getByRole('button', { name: 'Change' }))
    expect(f.changeEmail).toHaveBeenCalled()
  })

  it('code step: resend is offered once allowed', () => {
    const f = base({ step: 'otp', canResend: true })
    show(f)
    fireEvent.click(screen.getByRole('button', { name: 'resend the code' }))
    expect(f.resend).toHaveBeenCalled()
  })

  it('profile step submits the details', () => {
    const f = base({ step: 'profile', name: 'Asha' })
    show(f)
    expect(screen.getByLabelText(/Date of birth/)).toBeTruthy()
    fireEvent.click(screen.getByRole('button', { name: /Continue/ }))
    expect(f.completeProfile).toHaveBeenCalled()
  })
})

describe('OtpFields', () => {
  it('fills every box on paste and reports the full code', () => {
    const onChange = vi.fn()
    const onComplete = vi.fn()
    render(<OtpFields value={Array(6).fill('')} onChange={onChange} onComplete={onComplete} />)
    fireEvent.paste(screen.getByRole('textbox', { name: 'Digit 1' }), { clipboardData: { getData: () => '12 34-56' } })
    expect(onChange).toHaveBeenCalledWith(['1', '2', '3', '4', '5', '6'])
    expect(onComplete).toHaveBeenCalledWith('123456')
  })

  it('ignores letters', () => {
    const onChange = vi.fn()
    render(<OtpFields value={Array(6).fill('')} onChange={onChange} />)
    fireEvent.change(screen.getByRole('textbox', { name: 'Digit 2' }), { target: { value: 'a' } })
    expect(onChange).not.toHaveBeenCalled()
  })
})
