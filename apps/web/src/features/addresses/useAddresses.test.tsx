import { http, HttpResponse } from 'msw'
import { act, waitFor } from '@testing-library/react'
import { beforeEach, describe, expect, it, vi } from 'vitest'
import { server } from '../../../test/msw/server'
import { renderHookWithQuery } from '../../../test/utils/renderWithQuery'
import { useAddresses } from './useAddresses'

const auth = vi.hoisted(() => ({ user: { id: 'u1' } as { id: string } | null }))
vi.mock('@ishavya/shared-auth', () => ({ useAuth: () => ({ user: auth.user }) }))

const rows = [
  { id: 1, name: 'Home one', phone: '9876543210', address: '1 A St', city: 'C', state: 'S', pincode: '111111', is_default: true },
  { id: 2, name: 'Office', phone: '9876543210', address: '2 B St', city: 'C', state: 'S', pincode: '222222', address_type: 'Office' },
]

describe('useAddresses', () => {
  beforeEach(() => { auth.user = { id: 'u1' } })

  it('loads the saved addresses', async () => {
    server.use(http.get('*/api/addresses', () => HttpResponse.json(rows)))
    const { result } = renderHookWithQuery(() => useAddresses())
    expect(result.current.isLoading).toBe(true)
    await waitFor(() => expect(result.current.isLoading).toBe(false))
    expect(result.current.addresses.map((a) => a.id)).toEqual(['1', '2'])
    expect(result.current.addresses[1].type).toBe('Office')
  })

  it('does not call the backend when signed out', async () => {
    auth.user = null
    const { result } = renderHookWithQuery(() => useAddresses())
    expect(result.current.isLoading).toBe(false)
    expect(result.current.addresses).toEqual([])
  })

  it('reports a load failure', async () => {
    server.use(http.get('*/api/addresses', () => HttpResponse.json({ error: 'boom' }, { status: 500 })))
    const { result } = renderHookWithQuery(() => useAddresses())
    await waitFor(() => expect(result.current.loadError?.message).toBe('boom'))
    expect(result.current.addresses).toEqual([])
  })

  it('adds a new address to the top of the list', async () => {
    let list = [...rows]
    server.use(
      http.get('*/api/addresses', () => HttpResponse.json(list)),
      http.post('*/api/addresses', async ({ request }) => {
        const body: any = await request.json()
        const saved = { id: 3, ...body, address: `${body.house}, ${body.street}` }
        list = [saved, ...list]
        return HttpResponse.json({ success: true, data: saved })
      }),
    )
    const { result } = renderHookWithQuery(() => useAddresses())
    await waitFor(() => expect(result.current.addresses).toHaveLength(2))
    let saved: any
    await act(async () => {
      saved = await result.current.save({ name: 'New', phone: '9876543210', house: '3', street: 'C St', city: 'C', state: 'S', pincode: '333333' })
    })
    expect(saved.line).toBe('3, C St')
    await waitFor(() => expect(result.current.addresses.map((a) => a.id)).toEqual(['3', '1', '2']))
  })

  it('making an address the default clears the flag on the others', async () => {
    server.use(
      http.get('*/api/addresses', () => new Promise(() => {})),
      http.put('*/api/addresses/2', () => HttpResponse.json({ success: true, data: { ...rows[1], is_default: true } })),
    )
    const { result, client } = renderHookWithQuery(() => useAddresses())
    client.setQueryData(['addresses', 'u1'], rows.map((r) => ({ id: String(r.id), isDefault: !!r.is_default })))
    await act(async () => {
      await result.current.save({ name: 'Office', phone: '9876543210', house: '2', city: 'C', state: 'S', pincode: '222222', isDefault: true }, '2')
    })
    const cached: any[] = client.getQueryData(['addresses', 'u1'])!
    expect(cached.map((a) => [a.id, a.isDefault])).toEqual([['2', true], ['1', false]])
  })

  it('surfaces a save error and keeps the list unchanged', async () => {
    server.use(
      http.get('*/api/addresses', () => HttpResponse.json(rows)),
      http.post('*/api/addresses', () => HttpResponse.json({ error: 'State is required' }, { status: 400 })),
    )
    const { result } = renderHookWithQuery(() => useAddresses())
    await waitFor(() => expect(result.current.addresses).toHaveLength(2))
    await act(async () => {
      await expect(result.current.save({ name: 'X', phone: '9876543210', house: '1', city: 'C', state: '', pincode: '111111' }))
        .rejects.toThrow('State is required')
    })
    expect(result.current.addresses).toHaveLength(2)
  })

  it('removes an address', async () => {
    let list = [...rows]
    server.use(
      http.get('*/api/addresses', () => HttpResponse.json(list)),
      http.delete('*/api/addresses/1', () => { list = list.filter((r) => r.id !== 1); return HttpResponse.json({ success: true }) }),
    )
    const { result } = renderHookWithQuery(() => useAddresses())
    await waitFor(() => expect(result.current.addresses).toHaveLength(2))
    await act(async () => { await result.current.remove('1') })
    await waitFor(() => expect(result.current.addresses.map((a) => a.id)).toEqual(['2']))
  })
})
