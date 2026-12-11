import { http, HttpResponse } from 'msw'
import { act, waitFor } from '@testing-library/react'
import { beforeEach, describe, expect, it, vi } from 'vitest'
import { server } from '../../../test/msw/server'
import { renderHookWithQuery } from '../../../test/utils/renderWithQuery'

const h = vi.hoisted(() => ({
  pay: vi.fn(),
  applyCoupon: vi.fn(),
  removeCoupon: vi.fn(),
  sessionAddress: null as any,
  total: 500,
}))

// A new object per render, like a context that re-renders: the hook must cope.
vi.mock('@ishavya/shared-auth', () => ({
  useAuth: () => ({ user: { id: 'u1', email: 'asha@x.in', user_metadata: { full_name: 'Asha Rao', phone: '+919876543210' } } }),
}))
vi.mock('@ishavya/shared-state', () => ({
  useCart: () => ({ items: [{ id: 1, qty: 1 }], cartReady: true, subtotal: h.total, discount: 0, total: h.total, appliedCoupon: null, applyCoupon: h.applyCoupon, removeCoupon: h.removeCoupon }),
}))
vi.mock('./usePlaceOrder', () => ({ usePlaceOrder: () => ({ placing: false, pay: h.pay }) }))
vi.mock('./session', () => ({ checkoutSession: { setAddress: (a: any) => { h.sessionAddress = a } } }))
vi.mock('@/lib/pincode', () => ({ lookupPincode: async () => ({ city: 'Jaipur', state: 'Rajasthan' }) }))
vi.mock('@ishavya/shared-api/shipping', () => ({
  getShiprocketDeliveryEstimate: async () => ({ deliveryDate: 'Mon, 14 Dec', courier: 'Delhivery' }),
  FALLBACK_DELIVERY: '3–5 business days',
}))

import { emptyAddressForm, formFromSaved, prefillFromUser, toAddressInput, validateAddressForm } from '@/features/addresses/addressForm'
import { useCheckout } from './useCheckout'

const row = (over: any = {}) => ({
  id: 'a1', name: 'Asha Rao', phone: '9876543210', email: '', house: '12', street: 'MG Road', landmark: '',
  address_line1: '12, MG Road', city: 'Jaipur', state: 'Rajasthan', pincode: '302001', address_type: 'Home', is_default: true, ...over,
})

beforeEach(() => {
  h.pay.mockReset().mockResolvedValue({ outcome: { status: 'confirmed' }, notice: null })
  h.applyCoupon.mockReset()
  h.sessionAddress = null
})

describe('address form', () => {
  it('pre-fills contact details from the profile without overwriting typing', () => {
    expect(prefillFromUser(emptyAddressForm, { email: 'a@b.c', user_metadata: { full_name: 'Asha Devi Rao', phone: '+91 98765 43210' } }))
      .toMatchObject({ firstName: 'Asha', lastName: 'Devi Rao', phone: '9876543210', email: 'a@b.c' })
    expect(prefillFromUser({ ...emptyAddressForm, phone: '9000000000' }, { user_metadata: { phone: '9876543210' } }).phone).toBe('9000000000')
  })
  it('lists every missing field, including state', () => {
    const { errors, message } = validateAddressForm({ ...emptyAddressForm, firstName: 'A', phone: '98765', pin: '3020' })
    expect(Object.keys(errors)).toEqual(['phone', 'pin', 'house', 'city', 'state'])
    expect(message).toBe('Please fill in: Mobile Phone Number, 6-Digit PIN Code, House / Flat No., City, State')
  })
  it('round-trips a saved address and only sends the default flag when it changes', () => {
    const saved: any = { id: 'a1', name: 'Asha Rao', phone: '1', email: '', house: '', street: '', landmark: 'Temple', line: '12, MG Road', city: 'C', state: 'S', pincode: '302001', type: 'Work', isDefault: false }
    const f = formFromSaved(saved, emptyAddressForm)
    expect(f).toMatchObject({ firstName: 'Asha', lastName: 'Rao', house: '12', street: 'MG Road', addressType: 'Work' })
    expect(toAddressInput(f).isDefault).toBeUndefined()
    expect(toAddressInput({ ...f, isDefault: true }).isDefault).toBe(true)
    expect(toAddressInput(f, true).isDefault).toBe(false)
  })
})

describe('useCheckout', () => {
  it('adds the ₹29 COD fee only when cash on delivery is picked', async () => {
    h.total = 500
    server.use(http.get('*/api/addresses', () => HttpResponse.json([row()])))
    const { result } = renderHookWithQuery(() => useCheckout())
    expect(result.current.codAvailable).toBe(true)
    expect(result.current.payTotal).toBe(500)
    act(() => result.current.setPaymentMethod('cod'))
    expect(result.current.codFee).toBe(29)
    expect(result.current.payTotal).toBe(529)
  })

  it('falls back to online payment when the order is over the COD limit', async () => {
    h.total = 6000
    try {
      server.use(http.get('*/api/addresses', () => HttpResponse.json([row()])))
      const { result } = renderHookWithQuery(() => useCheckout())
      expect(result.current.codAvailable).toBe(false)
      act(() => result.current.setPaymentMethod('cod'))
      await waitFor(() => expect(result.current.paymentMethod).toBe('online'))
      expect(result.current.payTotal).toBe(6000)
    } finally {
      h.total = 500
    }
  })

  it('picks the default saved address and pays with it', async () => {
    server.use(http.get('*/api/addresses', () => HttpResponse.json([row(), row({ id: 'a2', is_default: false, pincode: '110001' })])))
    const { result } = renderHookWithQuery(() => useCheckout())
    await waitFor(() => expect(result.current.selectedId).toBe('a1'))
    expect(result.current.showForm).toBe(false)

    act(() => result.current.setPaymentMethod('cod'))
    await act(() => result.current.placeOrder())
    expect(h.sessionAddress).toMatchObject({ id: 'a1', pincode: '302001', full_name: 'Asha Rao' })
    expect(h.pay).toHaveBeenCalledWith('cod')
  })

  it('saves a new address first, then pays', async () => {
    let posted: any
    server.use(
      http.get('*/api/addresses', () => HttpResponse.json([])),
      http.post('*/api/addresses', async ({ request }) => { posted = await request.json(); return HttpResponse.json({ success: true, data: row({ id: 'new' }) }) }),
    )
    const { result } = renderHookWithQuery(() => useCheckout())
    await waitFor(() => expect(result.current.addressesLoading).toBe(false))
    expect(result.current.showForm).toBe(true)
    expect(result.current.form).toMatchObject({ firstName: 'Asha', phone: '9876543210' })

    await act(() => result.current.setPin('302001'))
    act(() => result.current.setField('house', '12'))
    await waitFor(() => expect(result.current.form.city).toBe('Jaipur'))
    await act(() => result.current.placeOrder())
    expect(posted).toMatchObject({ pincode: '302001', city: 'Jaipur', state: 'Rajasthan' })
    expect(h.sessionAddress.id).toBe('new')
    expect(h.pay).toHaveBeenCalledWith('online')
  })

  it("doesn't pay when the new address is incomplete", async () => {
    server.use(http.get('*/api/addresses', () => HttpResponse.json([])))
    const { result } = renderHookWithQuery(() => useCheckout())
    await waitFor(() => expect(result.current.addressesLoading).toBe(false))
    await act(() => result.current.placeOrder())
    expect(result.current.formError).toMatch(/^Please fill in:/)
    expect(result.current.fieldErrors.house).toBe(true)
    expect(h.pay).not.toHaveBeenCalled()
  })

  it('shows a coupon the server rejected at payment', async () => {
    server.use(http.get('*/api/addresses', () => HttpResponse.json([row()])))
    h.pay.mockResolvedValue({ outcome: { status: 'coupon-rejected', message: 'Coupon expired' }, notice: null })
    const { result } = renderHookWithQuery(() => useCheckout())
    await waitFor(() => expect(result.current.selectedId).toBe('a1'))
    await act(() => result.current.placeOrder())
    expect(result.current.couponMessage).toEqual({ success: false, message: 'Coupon expired' })
  })

  it('applies a coupon and clears the box on success', async () => {
    server.use(http.get('*/api/addresses', () => HttpResponse.json([])))
    h.applyCoupon.mockResolvedValue({ success: true, message: 'Saved ₹50' })
    const { result } = renderHookWithQuery(() => useCheckout())
    act(() => result.current.setCouponInput('ISH50'))
    await act(() => result.current.applyCoupon())
    expect(h.applyCoupon).toHaveBeenCalledWith('ISH50')
    expect(result.current.couponInput).toBe('')
    expect(result.current.couponMessage).toEqual({ success: true, message: 'Saved ₹50' })
  })
})
