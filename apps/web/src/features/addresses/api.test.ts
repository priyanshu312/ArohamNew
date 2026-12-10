import { http, HttpResponse } from 'msw'
import { describe, expect, it } from 'vitest'
import { server } from '../../../test/msw/server'
import { createAddress, deleteAddress, listAddresses, toRequestBody, toSavedAddress, updateAddress } from './api'

const row = {
  id: 7, user_id: 'u1', name: 'Asha Rao', full_name: 'Asha Rao', phone: '+91 98765 43210', email: 'a@x.in',
  address: '12 MG Road, Indiranagar', house: '12 MG Road', street: 'Indiranagar', landmark: '',
  city: 'Bengaluru', state: 'Karnataka', pincode: '560038', address_type: 'office', is_default: true,
}

describe('toSavedAddress', () => {
  it('maps a full row', () => {
    expect(toSavedAddress(row)).toEqual({
      id: '7', name: 'Asha Rao', phone: '9876543210', email: 'a@x.in',
      house: '12 MG Road', street: 'Indiranagar', landmark: '', line: '12 MG Road, Indiranagar',
      city: 'Bengaluru', state: 'Karnataka', pincode: '560038', type: 'Office', isDefault: true,
    })
  })

  it('handles older rows that only have the combined line and old column names', () => {
    const a = toSavedAddress({ id: 'x', name: 'Ravi', line1: 'Flat 2, Sector 9', pin: '110001', address_type: null })
    expect(a).toMatchObject({ id: 'x', name: 'Ravi', line: 'Flat 2, Sector 9', pincode: '110001', type: 'Home', isDefault: false })
  })
})

describe('toRequestBody', () => {
  const input = { name: ' Asha ', phone: '098765-43210', house: '12', street: 'MG Rd', city: 'B', state: 'K', pincode: '560038' }

  it('cleans values and leaves joining house/street to the backend', () => {
    expect(toRequestBody(input)).toEqual({
      name: 'Asha', phone: '9876543210', email: undefined, house: '12', street: 'MG Rd', landmark: '',
      city: 'B', state: 'K', pincode: '560038', address_type: 'Home',
    })
  })

  it('sends a single-line address when there is no house field', () => {
    expect(toRequestBody({ ...input, house: '', street: '', address: '12 MG Rd' }).address).toBe('12 MG Rd')
  })

  it('only sends is_default when the form has that option', () => {
    expect(toRequestBody(input)).not.toHaveProperty('is_default')
    expect(toRequestBody({ ...input, isDefault: false }).is_default).toBe(false)
  })
})

describe('address API calls', () => {
  it('lists addresses', async () => {
    server.use(http.get('*/api/addresses', () => HttpResponse.json([row])))
    const list = await listAddresses()
    expect(list).toHaveLength(1)
    expect(list[0].id).toBe('7')
  })

  it('creates an address and returns the saved row', async () => {
    let sent: any
    server.use(http.post('*/api/addresses', async ({ request }) => {
      sent = await request.json()
      return HttpResponse.json({ success: true, data: { ...row, id: 9 } })
    }))
    const saved = await createAddress({ name: 'Asha', phone: '9876543210', house: '12', city: 'B', state: 'K', pincode: '560038', type: 'Office' })
    expect(sent).toMatchObject({ name: 'Asha', address_type: 'Office' })
    expect(saved.id).toBe('9')
  })

  it('updates by id', async () => {
    server.use(http.put('*/api/addresses/7', () => HttpResponse.json({ success: true, data: { ...row, city: 'Mysuru' } })))
    const saved = await updateAddress('7', { name: 'Asha', phone: '9876543210', house: '12', city: 'Mysuru', state: 'K', pincode: '560038' })
    expect(saved.city).toBe('Mysuru')
  })

  it("rejects with the server's message", async () => {
    server.use(http.post('*/api/addresses', () => HttpResponse.json({ error: 'Pincode must be exactly 6 digits' }, { status: 400 })))
    await expect(createAddress({ name: 'A', phone: '9876543210', house: '1', city: 'B', state: 'K', pincode: '12' }))
      .rejects.toMatchObject({ message: 'Pincode must be exactly 6 digits', status: 400 })
  })

  it('deletes by id', async () => {
    let hit = false
    server.use(http.delete('*/api/addresses/7', () => { hit = true; return HttpResponse.json({ success: true }) }))
    await deleteAddress('7')
    expect(hit).toBe(true)
  })
})
