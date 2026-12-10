import { http, HttpResponse } from 'msw'
import { waitFor } from '@testing-library/react'
import { beforeEach, describe, expect, it, vi } from 'vitest'
import { server } from '../../../test/msw/server'
import { renderHookWithQuery } from '../../../test/utils/renderWithQuery'

const h = vi.hoisted(() => ({
  recommendationsOn: false,
  products: [] as any[],
  productsLoading: false,
  lookupPincode: vi.fn(),
  estimate: vi.fn(),
}))

vi.mock('@/config/features', () => ({ get FEATURE_RECOMMENDATIONS() { return h.recommendationsOn } }))
vi.mock('@ishavya/shared-auth', () => ({ useAuth: () => ({ user: { id: 'u1' } }) }))
vi.mock('@ishavya/shared-hooks/useReviews', () => ({ useReviews: () => ({ summary: { average: 0, count: 0 } }) }))
vi.mock('@ishavya/shared-hooks/useProducts', () => ({
  useProducts: () => ({ products: h.products, loading: h.productsLoading }),
  variantOptions: (all: any[], p: any) => (p.variantGroup ? all.filter((x) => x.variantGroup === p.variantGroup) : []),
}))
vi.mock('@/lib/pincode', () => ({ lookupPincode: h.lookupPincode }))
vi.mock('@ishavya/shared-api/shipping', () => ({ getShiprocketDeliveryEstimate: h.estimate, FALLBACK_DELIVERY: '3–5 business days' }))

import { checkDelivery } from './delivery'
import { useProductDetail } from './useProductDetail'

const ring = { id: 7, slug: 'silver-ring', name: 'Silver Ring', price: 900, variantGroup: 'ring' }
const ringGold = { id: 8, slug: 'gold-ring', name: 'Gold Ring', price: 1900, variantGroup: 'ring' }

beforeEach(() => {
  h.recommendationsOn = false
  h.products = [ring, ringGold]
  h.productsLoading = false
})

describe('useProductDetail', () => {
  it('finds the product for the slug, with its variants', () => {
    const { result } = renderHookWithQuery(() => useProductDetail('silver-ring'))
    expect(result.current.product?.id).toBe(7)
    expect(result.current.isLoading).toBe(false)
    expect(result.current.variants.map((v) => v.id)).toEqual([7, 8])
  })

  it('stays loading for an unknown slug until the list arrives, then reports not found', () => {
    h.products = []
    h.productsLoading = true
    const { result, rerender } = renderHookWithQuery(() => useProductDetail('silver-ring'))
    expect(result.current).toMatchObject({ product: null, isLoading: true })
    h.productsLoading = false
    rerender()
    expect(result.current).toMatchObject({ product: null, isLoading: false })
  })

  it('asks for nothing while recommendations are switched off', async () => {
    // MSW fails the test on any request nobody handles.
    const { result } = renderHookWithQuery(() => useProductDetail('silver-ring'))
    result.current.track('add_to_cart')
    await new Promise((r) => setTimeout(r, 20))
    expect(result.current.recommendations).toEqual([])
  })

  it('loads recommendations and sends events when switched on', async () => {
    h.recommendationsOn = true
    const events: any[] = []
    server.use(
      http.get('*/api/recommendations/item/7', () => HttpResponse.json({ recommendations: [ringGold] })),
      http.post('*/api/telemetry/event', async ({ request }) => { events.push(await request.json()); return HttpResponse.json({ success: true }) }),
    )
    const { result } = renderHookWithQuery(() => useProductDetail('silver-ring'))
    await waitFor(() => expect(result.current.recommendations.map((r) => r.id)).toEqual([8]))
    result.current.track('add_to_cart')
    await waitFor(() => expect(events).toEqual([{ userId: 'u1', productId: '7', eventType: 'add_to_cart' }]))
  })
})

describe('checkDelivery', () => {
  it('rejects a PIN that is not 6 digits without asking anyone', async () => {
    expect(await checkDelivery('1234')).toEqual({ error: 'Please enter a valid 6-digit pincode.' })
    expect(h.estimate).not.toHaveBeenCalled()
  })

  it('combines the place with the courier estimate', async () => {
    h.lookupPincode.mockResolvedValue({ city: 'Jaipur', state: 'Rajasthan' })
    h.estimate.mockResolvedValue({ deliveryDate: 'Mon, 14 Dec', codAvailable: false, courier: 'Delhivery' })
    expect(await checkDelivery('302001')).toEqual({
      city: 'Jaipur', state: 'Rajasthan', date: 'Mon, 14 Dec', cod: false, carrier: 'Delhivery',
    })
  })

  it("uses the courier's place when India Post doesn't know the PIN", async () => {
    h.lookupPincode.mockResolvedValue(null)
    h.estimate.mockResolvedValue({ deliveryDate: 'x', codAvailable: true, courier: '', city: 'Pune', state: 'MH' })
    expect(await checkDelivery('411001')).toMatchObject({ city: 'Pune', state: 'MH' })
  })

  it('falls back to the standard estimate when the check fails', async () => {
    h.lookupPincode.mockResolvedValue(null)
    h.estimate.mockRejectedValue(new Error('down'))
    expect(await checkDelivery('411001')).toEqual({ date: '3–5 business days', cod: true, carrier: '', fallback: true })
  })
})
