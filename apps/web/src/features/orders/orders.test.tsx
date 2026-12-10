import { http, HttpResponse } from 'msw'
import { act, waitFor } from '@testing-library/react'
import { describe, expect, it, vi } from 'vitest'
import { server } from '../../../test/msw/server'
import { renderHookWithQuery } from '../../../test/utils/renderWithQuery'
import { cancelErrorMessage } from './api'
import { useMyOrders } from './useMyOrders'

vi.mock('@ishavya/shared-auth', () => ({ useAuth: () => ({ user: { id: 'u1' } }) }))

const orders = [
  { id: 'a', status: 'CONFIRMED', created_at: '2026-12-01T10:00:00Z' },
  { id: 'b', status: 'PENDING', created_at: '2026-12-05T10:00:00Z' },
]

describe('useMyOrders', () => {
  it('loads orders newest first', async () => {
    server.use(http.get('*/api/orders', () => HttpResponse.json(orders)))
    const { result } = renderHookWithQuery(() => useMyOrders())
    await waitFor(() => expect(result.current.orders.map((o) => o.id)).toEqual(['b', 'a']))
  })

  it('waits until enabled (the orders tab is opened)', () => {
    const { result } = renderHookWithQuery(() => useMyOrders({ enabled: false }))
    expect(result.current.isLoading).toBe(false)
    expect(result.current.orders).toEqual([])
  })

  it('reports a load failure instead of showing an empty list as if there were no orders', async () => {
    server.use(http.get('*/api/orders', () => HttpResponse.json({ error: 'down' }, { status: 500 })))
    const { result } = renderHookWithQuery(() => useMyOrders())
    await waitFor(() => expect(result.current.loadError?.message).toBe('down'))
  })

  it('marks an order cancelled once the server agrees', async () => {
    let list = [...orders]
    server.use(
      http.get('*/api/orders', () => HttpResponse.json(list)),
      http.post('*/api/orders/a/cancel', () => { list = list.map((o) => (o.id === 'a' ? { ...o, status: 'CANCELLED' } : o)); return HttpResponse.json({ success: true }) }),
    )
    const { result } = renderHookWithQuery(() => useMyOrders())
    await waitFor(() => expect(result.current.orders).toHaveLength(2))
    await act(async () => { await result.current.cancelOrder('a') })
    await waitFor(() => expect(result.current.orders.find((o) => o.id === 'a')?.status).toBe('CANCELLED'))
  })

  it('keeps the order as it was when the server refuses', async () => {
    server.use(
      http.get('*/api/orders', () => HttpResponse.json(orders)),
      http.post('*/api/orders/a/cancel', () => HttpResponse.json({ error: "Order can't be cancelled once it is SHIPPED." }, { status: 409 })),
    )
    const { result } = renderHookWithQuery(() => useMyOrders())
    await waitFor(() => expect(result.current.orders).toHaveLength(2))
    await act(async () => { await expect(result.current.cancelOrder('a')).rejects.toThrow('SHIPPED') })
    expect(result.current.orders.find((o) => o.id === 'a')?.status).toBe('CONFIRMED')
  })
})

describe('cancelErrorMessage', () => {
  it("shows the server's reason, but not a raw network error", () => {
    expect(cancelErrorMessage(new Error("Order can't be cancelled once it is SHIPPED."))).toMatch(/SHIPPED/)
    expect(cancelErrorMessage(new Error('Failed to fetch'))).toMatch(/couldn't reach our server/)
  })
})
