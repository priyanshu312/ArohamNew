import { http, HttpResponse } from 'msw'
import { act, waitFor } from '@testing-library/react'
import { describe, expect, it, vi } from 'vitest'
import { server } from '../../../test/msw/server'
import { renderHookWithQuery } from '../../../test/utils/renderWithQuery'

const h = vi.hoisted(() => ({ insert: vi.fn() }))
vi.mock('@ishavya/shared-services', () => ({
  firebaseAuth: { currentUser: null },
  supabase: { auth: { getSession: async () => ({ data: { session: null } }) }, from: () => ({ insert: h.insert }) },
}))

import { toTrackingResult } from './api'
import { useTrackOrder } from './useTrackOrder'
import { useContactForm } from './useContactForm'

describe('order tracking', () => {
  it('prefers the courier status, then a friendly label', () => {
    expect(toTrackingResult({ orderNumber: 'NAK-1', status: 'CONFIRMED' }).status).toBe('Order confirmed — being prepared')
    expect(toTrackingResult({ orderNumber: 'NAK-1', status: 'SHIPPED', tracking: { status: 'In transit', activities: [{ location: 'Delhi' }] } }))
      .toMatchObject({ status: 'In transit', currentLocation: 'Delhi' })
  })

  it('looks up by order number and contact', async () => {
    let asked = ''
    server.use(http.get('*/api/orders/track', ({ request }) => { asked = new URL(request.url).search; return HttpResponse.json({ orderNumber: 'NAK-1', status: 'DELIVERED' }) }))
    const { result } = renderHookWithQuery(() => useTrackOrder())
    act(() => { result.current.setOrderId(' NAK-1 '); result.current.setContact('a@b.c') })
    await act(() => result.current.track())
    expect(asked).toBe('?order=NAK-1&contact=a%40b.c')
    expect(result.current.result).toMatchObject({ orderId: 'NAK-1', status: 'Delivered' })
  })

  it('explains a miss', async () => {
    server.use(http.get('*/api/orders/track', () => HttpResponse.json({ error: 'not found' }, { status: 404 })))
    const { result } = renderHookWithQuery(() => useTrackOrder())
    act(() => { result.current.setOrderId('NAK-2'); result.current.setContact('9876543210') })
    await act(() => result.current.track())
    await waitFor(() => expect(result.current.error).toMatch(/^No order matches/))
  })
})

describe('contact form', () => {
  const fill = (result: any, email = 'a@b.c') => act(() => result.current.setForm({ name: 'Asha', email, message: 'Hi' }))

  it('rejects a bad email without sending', async () => {
    const { result } = renderHookWithQuery(() => useContactForm())
    fill(result, 'nope')
    expect(await result.current.submit()).toEqual({ ok: false, message: 'Please enter a valid email address.' })
    expect(h.insert).not.toHaveBeenCalled()
  })

  it('sends and shows the thank-you', async () => {
    h.insert.mockResolvedValue({ error: null })
    const { result } = renderHookWithQuery(() => useContactForm())
    fill(result)
    let outcome: any
    await act(async () => { outcome = await result.current.submit() })
    expect(outcome).toEqual({ ok: true })
    expect(h.insert).toHaveBeenCalledWith([{ name: 'Asha', email: 'a@b.c', message: 'Hi' }])
    expect(result.current.submitted).toBe(true)
  })
})
