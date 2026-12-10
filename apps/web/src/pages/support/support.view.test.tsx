import { fireEvent, render, screen } from '@testing-library/react'
import { MemoryRouter } from 'react-router'
import { describe, expect, it, vi } from 'vitest'
import type { ReactElement } from 'react'

const c = vi.hoisted(() => ({ m: {} as any }))
const t = vi.hoisted(() => ({ m: {} as any }))
vi.mock('@/features/support', async orig => ({
  ...(await orig<typeof import('@/features/support')>()),
  useContactForm: () => c.m,
  useTrackOrder: () => t.m,
}))
vi.mock('@/features/checkout', () => ({
  useOrderConfirmation: () => ({ orderId: 'abc', items: [{ id: 1, name: 'Rudraksha', img: '', price: 500, qty: 2 }], total: 1000, eta: 'Mon, 14 Dec', paymentMode: 'COD', address: { full_name: 'Asha Rao', address_line1: '12 MG Rd', city: 'Pune', pincode: '411001' } }),
}))
vi.mock('@ishavya/shared-utils', () => ({ orderNumber: (id: string) => `NAK-${id}` }))

const { ContactPage } = await import('./ContactPage')
const { FAQPage } = await import('./FAQPage')
const { TrackOrderPage } = await import('./TrackOrderPage')
const { ConfirmationPage } = await import('../checkout/ConfirmationPage')
const at = (ui: ReactElement) => render(<MemoryRouter>{ui}</MemoryRouter>)

const contact = (over = {}) => ({
  form: { name: '', email: '', topic: 'A consultation', orderId: '', message: '' },
  setField: vi.fn(), submitted: false, loading: false, error: '', submit: vi.fn(), reset: vi.fn(), ...over,
})

describe('support pages', () => {
  it('contact: switches question topics and submits the form', () => {
    c.m = contact()
    at(<ContactPage />)
    expect(screen.getByText('How does booking a consultation work?')).toBeTruthy()
    fireEvent.click(screen.getByRole('button', { name: 'Orders' }))
    expect(screen.getByText('How long does shipping take?')).toBeTruthy()
    fireEvent.change(screen.getByLabelText('Message'), { target: { value: 'Hi' } })
    expect(c.m.setField).toHaveBeenCalledWith('message', 'Hi')
    fireEvent.click(screen.getByRole('button', { name: /Send message/ }))
    expect(c.m.submit).toHaveBeenCalled()
  })

  it('contact: shows the error, then the thank-you', () => {
    c.m = contact({ error: 'Please enter a valid email address.' })
    const { unmount } = at(<ContactPage />)
    expect(screen.getByRole('alert').textContent).toMatch(/valid email/)
    unmount()
    c.m = contact({ submitted: true, form: { name: 'Asha Rao', email: 'a@b.co', topic: '', orderId: '', message: '' } })
    at(<ContactPage />)
    expect(screen.getByText(/Thank you, Asha/)).toBeTruthy()
  })

  it('faq: lists every topic', () => {
    at(<FAQPage />)
    for (const h of ['Consultations', 'Orders', 'Products', 'Account']) expect(screen.getByRole('heading', { name: h })).toBeTruthy()
  })

  it('track: needs both fields, then shows the result', () => {
    t.m = { orderId: '', contact: '', setOrderId: vi.fn(), setContact: vi.fn(), loading: false, error: '', result: null, track: vi.fn(), reset: vi.fn() }
    const { unmount } = at(<TrackOrderPage />)
    expect((screen.getByRole('button', { name: /Track order/ }) as HTMLButtonElement).disabled).toBe(true)
    unmount()
    t.m = { ...t.m, orderId: 'NAK-1', contact: 'a@b.co', result: { orderId: 'NAK-1', status: 'In transit', courier: 'Delhivery', activities: [{ date: '1 Dec', activity: 'Picked up', location: 'Pune' }] } }
    at(<TrackOrderPage />)
    expect(screen.getByText('In transit')).toBeTruthy()
    expect(screen.getByText('Picked up')).toBeTruthy()
  })

  it('confirmation: thanks the customer and shows the order', () => {
    at(<ConfirmationPage />)
    expect(screen.getByRole('heading', { name: 'Thank you, Asha.' })).toBeTruthy()
    expect(screen.getByText('NAK-abc')).toBeTruthy()
    expect(screen.getByText(/to pay on delivery/)).toBeTruthy()
    expect(screen.getByText(/12 MG Rd, Pune, 411001/)).toBeTruthy()
  })
})
