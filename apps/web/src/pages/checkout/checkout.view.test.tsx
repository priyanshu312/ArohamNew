import { act, fireEvent, render, screen } from '@testing-library/react'
import { MemoryRouter } from 'react-router'
import { FEATURE_COD } from '@/config/features'
import { describe, expect, it, vi } from 'vitest'

const h = vi.hoisted(() => ({ model: null as any }))
vi.mock('@/features/checkout', async (orig) => ({ ...(await orig<any>()), useCheckout: () => h.model }))

import { CheckoutPage } from '../CheckoutPage'

const addr = { id: 'a1', name: 'Asha', phone: '9999999999', line: '12, MG Road', city: 'Pune', state: 'Maharashtra', pincode: '411001', type: 'Home', isDefault: true }
const model = (over: any = {}) => ({
  items: [{ product: { id: 1, name: 'Shree Yantra', price: 500, img: '/x.jpg' }, qty: 2 }],
  cartReady: true, subtotal: 1000, discount: 100, total: 900,
  payTotal: 900, codFee: 0, codAvailable: true, codFeeRupees: 29, codMaxRupees: 5000,
  addresses: [addr], addressesLoading: false, selectedId: 'a1', selectAddress: vi.fn(), showForm: false, editingId: null,
  addNewAddress: vi.fn(), editAddress: vi.fn(), cancelForm: vi.fn(), deleteAddress: vi.fn(async () => null),
  form: { firstName: '', lastName: '', phone: '', email: '', pin: '', house: '', street: '', landmark: '', city: '', state: '', addressType: 'Home', isDefault: false, specialRequest: '' },
  setField: vi.fn(), setPin: vi.fn(), fieldErrors: {}, formError: '', isSavingAddress: false,
  deliveryFor: () => ({ date: 'Mon, 14 Dec', courier: '' }),
  appliedCoupon: { code: 'SAVE10', label: '10% off' }, couponInput: '', setCouponInput: vi.fn(), couponMessage: null, applyCoupon: vi.fn(), removeCoupon: vi.fn(),
  paymentMethod: 'online', setPaymentMethod: vi.fn(), placing: false,
  placeOrder: vi.fn(async () => ({ outcome: { status: 'cancelled' }, notice: 'Payment was cancelled.' })),
  ...over,
})
const show = () => render(<MemoryRouter><CheckoutPage /></MemoryRouter>)

describe('CheckoutPage (one page)', () => {
  it('shows the saved address, coupon, totals and free shipping', () => {
    h.model = model()
    show()
    expect(screen.getByRole('radio', { name: /Asha/ })).toBeChecked()
    expect(screen.getByText('Arrives by Mon, 14 Dec')).toBeInTheDocument()
    const sum = screen.getByLabelText('Your order')
    expect(sum).toHaveTextContent('SAVE10 applied')
    expect(sum).toHaveTextContent('Coupon discount−₹100')
    expect(sum).toHaveTextContent('To pay₹900')
    expect(screen.queryByText(/wallet/i)).toBeNull()
    expect(screen.queryByText('Birth details')).toBeNull()
  })

  it('starts with the terms ticked; unticked, says so by the pay button; then places the order and shows why it did not go through', async () => {
    h.model = model()
    show()
    const terms = screen.getByRole('checkbox', { name: /I agree/ })
    expect(terms).toBeChecked()
    fireEvent.click(terms)
    await act(async () => { fireEvent.click(screen.getByRole('button', { name: /Pay securely/ })) })
    expect(screen.getByRole('alert')).toHaveTextContent('tick the box to accept the terms')
    expect(h.model.placeOrder).not.toHaveBeenCalled()
    fireEvent.click(terms)
    expect(screen.queryByRole('alert')).toBeNull()
    await act(async () => { fireEvent.click(screen.getByRole('button', { name: /Pay securely/ })) })
    expect(h.model.placeOrder).toHaveBeenCalled()
    expect(screen.getByRole('alert')).toHaveTextContent('Payment was cancelled.')
  })

  it.skipIf(FEATURE_COD)('does not offer cash on delivery while it is switched off', () => {
    show()
    expect(screen.getByRole('radio', { name: /Pay online/ })).toBeChecked()
    expect(screen.queryByRole('radio', { name: /Cash on delivery/ })).toBeNull()
  })

  it.skipIf(!FEATURE_COD)('switches to cash on delivery', () => {
    h.model = model({ paymentMethod: 'cod' })
    show()
    expect(screen.getByRole('button', { name: /Place order/ })).toBeInTheDocument()
    fireEvent.click(screen.getByRole('radio', { name: /Pay online/ }))
    expect(h.model.setPaymentMethod).toHaveBeenCalledWith('online')
  })

  it.skipIf(!FEATURE_COD)('shows the ₹29 COD fee and the amount to pay on delivery', () => {
    h.model = model({ paymentMethod: 'cod', codFee: 29, payTotal: 929 })
    show()
    expect(screen.getByRole('radio', { name: /Cash on delivery/ })).toHaveAccessibleName(/₹29 COD fee/)
    const sum = screen.getByLabelText('Your order')
    expect(sum).toHaveTextContent('COD fee₹29')
    expect(sum).toHaveTextContent('To pay on delivery₹929')
  })

  it.skipIf(!FEATURE_COD)('online payment has no COD fee line', () => {
    h.model = model()
    show()
    expect(screen.getByLabelText('Your order')).not.toHaveTextContent('COD fee')
  })

  it.skipIf(!FEATURE_COD)('disables cash on delivery above ₹5,000 and says why', () => {
    h.model = model({ total: 6000, payTotal: 6000, codAvailable: false })
    show()
    const cod = screen.getByRole('radio', { name: /Cash on delivery/ })
    expect(cod).toBeDisabled()
    expect(cod).toHaveAccessibleName(/up to ₹5,000/)
  })

  it('shows the address form with errors marked', () => {
    h.model = model({ addresses: [], showForm: true, fieldErrors: { phone: true }, formError: 'Please enter a 10-digit mobile number.' })
    show()
    expect(screen.getByLabelText(/Mobile number/)).toHaveAttribute('aria-invalid', 'true')
    expect(screen.getByRole('alert')).toHaveTextContent('10-digit mobile number')
    fireEvent.change(screen.getByLabelText('Pincode'), { target: { value: '411001' } })
    expect(h.model.setPin).toHaveBeenCalledWith('411001')
  })

  it('says the cart is empty instead of showing a ₹0 checkout', () => {
    h.model = model({ items: [] })
    show()
    expect(screen.getByText('Your cart is empty')).toBeInTheDocument()
  })
})
