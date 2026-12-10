import { describe, expect, it } from 'vitest'
import { splitForEditing, toOrderAddress } from './form'
import type { SavedAddress } from './types'

const addr: SavedAddress = {
  id: '7', name: 'Asha Rao', phone: '9876543210', email: 'a@x.in', house: '12', street: 'MG Road', landmark: 'Near park',
  line: '12, MG Road, Near park', city: 'Bengaluru', state: 'Karnataka', pincode: '560038', type: 'Home', isDefault: false,
}

describe('splitForEditing', () => {
  it('keeps separate house and street', () => {
    expect(splitForEditing(addr)).toEqual({ house: '12', street: 'MG Road' })
  })

  it('splits an older combined line at the first comma', () => {
    expect(splitForEditing({ house: '', street: '', line: 'Flat 2, Sector 9, Noida' })).toEqual({ house: 'Flat 2', street: 'Sector 9, Noida' })
  })
})

describe('toOrderAddress', () => {
  it('keeps every field name the backend and Shiprocket read', () => {
    const o = toOrderAddress(addr)
    expect(o).toMatchObject({
      name: 'Asha Rao', full_name: 'Asha Rao', phone: '9876543210', address: addr.line, line1: addr.line,
      address_line1: addr.line, pincode: '560038', pin: '560038', city: 'Bengaluru', state: 'Karnataka', address_type: 'Home',
    })
  })
})
