import { http, HttpResponse } from 'msw'
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import { server } from '../../../test/msw/server'
import { loadRazorpay } from '@/lib/razorpay'
import { outcomeMessage, placeOrder, type PlaceOrderInput } from './placeOrder'
import { checkoutSession } from './session'

vi.mock('@/lib/razorpay', async (importOriginal) => ({
  ...(await importOriginal<typeof import('@/lib/razorpay')>()),
  loadRazorpay: vi.fn(async () => true),
}))

// A stand-in for Razorpay's popup. `script` lists what the customer does.
type Step = 'pay' | 'fail' | 'dismiss'
let opened: any[] = []
function installRazorpay(script: Step[]) {
  ;(window as any).Razorpay = function (this: any, options: any) {
    const handlers: Record<string, (r: any) => void> = {}
    opened.push(options)
    this.on = (ev: string, fn: (r: any) => void) => { handlers[ev] = fn }
    this.open = () => {
      setTimeout(() => {
        for (const step of script) {
          if (step === 'fail') handlers['payment.failed']?.({ error: { description: 'Card declined' } })
          if (step === 'dismiss') return options.modal.ondismiss()
          if (step === 'pay') return options.handler({ razorpay_order_id: options.order_id, razorpay_payment_id: 'pay_1', razorpay_signature: 'sig' })
        }
      }, 0)
    }
  }
}

const address = {
  id: '7', name: 'Asha', full_name: 'Asha', phone: '9876543210', email: 'a@x.in', house: '12', street: 'MG Rd', landmark: '',
  address: '12, MG Rd', line1: '12, MG Rd', address_line1: '12, MG Rd', city: 'Bengaluru', state: 'Karnataka',
  pincode: '560038', pin: '560038', address_type: 'Home' as const, is_default: false, deliveryDate: 'Fri, 12 Dec',
}
const items = [{ product: { id: 3, name: 'Rudraksha', price: 500 } as any, qty: 2 }]
const input = (over: Partial<PlaceOrderInput> = {}): PlaceOrderInput => ({
  method: 'online', items, address, total: 1000, prefill: { name: 'Asha' }, ...over,
})

let calls: { orders: any[]; verifies: any[]; cancels: string[] }
function backend({ order = {} as any, orderStatus = 200, verifyStatus = 200 } = {}) {
  server.use(
    http.post('*/api/orders', async ({ request }) => {
      calls.orders.push(await request.json())
      return orderStatus === 200
        ? HttpResponse.json({ orderId: 'ord_1', razorpayOrderId: 'rzp_1', keyId: 'rzp_test_k', amount: 100000, ...order })
        : HttpResponse.json({ error: 'Out of stock' }, { status: orderStatus })
    }),
    http.post('*/api/payments/verify', async ({ request }) => {
      calls.verifies.push(await request.json())
      return verifyStatus === 200 ? HttpResponse.json({ success: true }) : HttpResponse.json({ error: 'bad' }, { status: verifyStatus })
    }),
    http.post('*/api/orders/:id/cancel', ({ params }) => { calls.cancels.push(String(params.id)); return HttpResponse.json({ success: true }) }),
  )
}

beforeEach(() => {
  calls = { orders: [], verifies: [], cancels: [] }
  opened = []
  checkoutSession.setAddress(address)
})
afterEach(() => { delete (window as any).Razorpay })

describe('placeOrder — online', () => {
  it('creates the order, takes payment, verifies it and remembers the result', async () => {
    backend(); installRazorpay(['pay'])
    const outcome = await placeOrder(input({ promoCode: undefined }))
    expect(outcome).toEqual({ status: 'confirmed', orderId: 'ord_1' })
    expect(calls.orders[0]).toMatchObject({ items: [{ id: 3, qty: 2 }], checkoutType: 'cart', address: { line1: '12, MG Rd' } })
    expect(calls.orders[0]).not.toHaveProperty('paymentMode')
    expect(opened[0]).toMatchObject({ key: 'rzp_test_k', order_id: 'rzp_1', amount: 100000, currency: 'INR' })
    expect(calls.verifies[0]).toEqual({ orderId: 'ord_1', razorpay_order_id: 'rzp_1', razorpay_payment_id: 'pay_1', razorpay_signature: 'sig' })
    expect(checkoutSession.getAddress()).toBeNull()
    expect(checkoutSession.getOrderResult()).toMatchObject({ orderId: 'ord_1', total: 1000, paymentMode: 'ONLINE', eta: 'Fri, 12 Dec' })
  })

  it('cancels the pending order when the customer closes the payment window', async () => {
    backend(); installRazorpay(['dismiss'])
    expect(await placeOrder(input())).toEqual({ status: 'cancelled' })
    expect(calls.cancels).toEqual(['ord_1'])
    expect(calls.verifies).toHaveLength(0)
    expect(checkoutSession.getAddress()).not.toBeNull()
  })

  it('lets the customer retry after a failed attempt instead of cancelling straight away', async () => {
    backend(); installRazorpay(['fail', 'pay'])
    expect(await placeOrder(input())).toEqual({ status: 'confirmed', orderId: 'ord_1' })
    expect(calls.cancels).toHaveLength(0)
  })

  it('reports the failure reason when the customer gives up after a failed attempt', async () => {
    backend(); installRazorpay(['fail', 'dismiss'])
    expect(await placeOrder(input())).toEqual({ status: 'cancelled', lastError: 'Card declined' })
    expect(calls.cancels).toEqual(['ord_1'])
  })

  it('never opens Razorpay when the server rejects the coupon, and cancels that order', async () => {
    backend({ order: { pricing: { promoApplied: false, promoReason: 'Minimum order ₹999' } } }); installRazorpay(['pay'])
    expect(await placeOrder(input({ promoCode: 'SAVE10' }))).toEqual({ status: 'coupon-rejected', message: 'Minimum order ₹999' })
    expect(opened).toHaveLength(0)
    expect(calls.cancels).toEqual(['ord_1'])
  })

  it('charges nothing when the order cannot be created', async () => {
    backend({ orderStatus: 500 }); installRazorpay(['pay'])
    expect(await placeOrder(input())).toEqual({ status: 'order-failed', message: 'Out of stock' })
    expect(opened).toHaveLength(0)
  })

  it('asks the customer to log in again on 401', async () => {
    backend({ orderStatus: 401 }); installRazorpay(['pay'])
    expect(await placeOrder(input())).toEqual({ status: 'login-expired' })
  })

  it('refuses an order the server returned without a Razorpay order id', async () => {
    backend({ order: { razorpayOrderId: undefined } }); installRazorpay(['pay'])
    expect(await placeOrder(input())).toMatchObject({ status: 'order-failed' })
    expect(opened).toHaveLength(0)
    expect(calls.cancels).toEqual(['ord_1'])
  })

  it('says so when money was taken but verification failed', async () => {
    backend({ verifyStatus: 400 }); installRazorpay(['pay'])
    expect(await placeOrder(input())).toEqual({ status: 'paid-unverified', paymentId: 'pay_1' })
    expect(calls.cancels).toHaveLength(0)
    expect(checkoutSession.getAddress()).not.toBeNull()
  })

  it("doesn't create an order when the payment gateway can't load", async () => {
    backend(); vi.mocked(loadRazorpay).mockResolvedValueOnce(false)
    expect(await placeOrder(input())).toEqual({ status: 'gateway-unavailable' })
    expect(calls.orders).toHaveLength(0)
  })
})

describe('placeOrder — cash on delivery', () => {
  it('places the order without Razorpay', async () => {
    backend(); installRazorpay(['pay'])
    expect(await placeOrder(input({ method: 'cod' }))).toEqual({ status: 'confirmed', orderId: 'ord_1' })
    expect(calls.orders[0].paymentMode).toBe('COD')
    expect(opened).toHaveLength(0)
    expect(checkoutSession.getOrderResult().paymentMode).toBe('COD')
  })

  it("remembers the server's amount, which includes the COD fee", async () => {
    backend({ order: { razorpayOrderId: undefined, cod: true, amount: 102900 } })
    expect(await placeOrder(input({ method: 'cod', total: 1029 }))).toEqual({ status: 'confirmed', orderId: 'ord_1' })
    expect(checkoutSession.getOrderResult().total).toBe(1029)
  })

  it('shows the server\'s reason when COD is refused (over the limit)', async () => {
    server.use(http.post('*/api/orders', () => HttpResponse.json({ error: 'Cash on delivery is available for orders up to ₹5,000. Please pay online for this order.', code: 'COD_LIMIT' }, { status: 400 })))
    const out = await placeOrder(input({ method: 'cod' }))
    expect(out.status).toBe('order-failed')
    expect((out as any).message).toMatch(/up to ₹5,000/)
  })
})

describe('outcomeMessage', () => {
  it('stays quiet on success and on a plain cancel', () => {
    expect(outcomeMessage({ status: 'confirmed', orderId: 'x' }, 'online')).toBeNull()
    expect(outcomeMessage({ status: 'cancelled' }, 'online')).toBeNull()
  })

  it('gives the payment reference when verification failed', () => {
    expect(outcomeMessage({ status: 'paid-unverified', paymentId: 'pay_9' }, 'online')).toContain('Payment ref: pay_9')
  })

  it('names the coupon that was rejected', () => {
    expect(outcomeMessage({ status: 'coupon-rejected', message: 'x' }, 'online', 'SAVE10')).toMatch(/^Coupon SAVE10 isn't valid/)
  })
})
