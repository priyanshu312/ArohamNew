import { act, renderHook } from '@testing-library/react'
import { MemoryRouter } from 'react-router'
import type { ReactNode } from 'react'
import { beforeEach, describe, expect, it, vi } from 'vitest'

const addr = vi.hoisted(() => ({ list: [] as any[], save: vi.fn(), remove: vi.fn() }))
vi.mock('@/features/addresses/useAddresses', () => ({
  useAddresses: () => ({ addresses: addr.list, isLoading: false, loadError: null, save: addr.save, isSaving: false, remove: addr.remove }),
}))
const prof = vi.hoisted(() => ({ profile: null as any, save: vi.fn() }))
vi.mock('@/features/account/useProfile', () => ({
  useProfile: () => ({ profile: prof.profile, isLoading: false, loadError: null, save: prof.save, isSaving: false }),
}))
const logout = vi.fn()
vi.mock('@ishavya/shared-auth', () => ({ useAuth: () => ({ user: { id: 'u1', email: 'a@b.co', user_metadata: { full_name: 'Asha Rao' } }, logout }) }))
vi.mock('@/lib/pincode', () => ({ lookupPincode: async () => ({ city: 'Bengaluru', state: 'Karnataka' }) }))

import { useAddressBook } from '@/features/addresses'
import { useProfileEditor } from '@/features/account'
import { orderStage } from '@/features/orders'

const wrapper = ({ children }: { children: ReactNode }) => <MemoryRouter>{children}</MemoryRouter>
const saved = { id: 'a1', name: 'Asha Rao', phone: '9999999999', email: '', house: '12', street: 'MG Rd', landmark: '', line: '12, MG Rd', city: 'Bengaluru', state: 'Karnataka', pincode: '560001', type: 'Home', isDefault: false }

beforeEach(() => { vi.clearAllMocks(); addr.list = []; prof.profile = null })

describe('orderStage', () => {
  it('maps statuses to progress', () => {
    expect(orderStage('PENDING')).toBe(0)
    expect(orderStage('CONFIRMED')).toBe(1)
    expect(orderStage('CONFIRMED', 'AWB1')).toBe(2)
    expect(orderStage('Delivered')).toBe(3)
    expect(orderStage('CANCELLED', 'AWB1')).toBe(-1)
  })
})

describe('useAddressBook', () => {
  it('blocks saving an incomplete address and says what is missing', async () => {
    const r = renderHook(() => useAddressBook(), { wrapper }).result
    act(() => r.current.startNew())
    expect(r.current.form.firstName).toBe('Asha')
    await act(async () => { await r.current.submit() })
    expect(addr.save).not.toHaveBeenCalled()
    expect(r.current.formError).toMatch(/PIN/)
    expect(r.current.formOpen).toBe(true)
  })

  it('fills city and state from the PIN, saves, then closes the form', async () => {
    addr.save.mockResolvedValue(saved)
    const r = renderHook(() => useAddressBook(), { wrapper }).result
    act(() => r.current.startNew())
    act(() => { r.current.setField('phone', '9999999999'); r.current.setField('house', '12') })
    await act(async () => { await r.current.setPin('560001') })
    expect(r.current.form.city).toBe('Bengaluru')
    await act(async () => { await r.current.submit() })
    expect(addr.save).toHaveBeenCalledWith(expect.objectContaining({ pincode: '560001', state: 'Karnataka' }), null)
    expect(r.current.formOpen).toBe(false)
  })

  it('keeps the form open with the reason when saving fails', async () => {
    addr.list = [saved]
    addr.save.mockRejectedValue(new Error('Server said no'))
    const r = renderHook(() => useAddressBook(), { wrapper }).result
    act(() => r.current.startEdit('a1'))
    await act(async () => { await r.current.submit() })
    expect(r.current.formError).toBe('Server said no')
    expect(r.current.formOpen).toBe(true)
  })

  it('deletes only after confirming, and shows a failure', async () => {
    addr.list = [saved]
    addr.remove.mockRejectedValueOnce(new Error('Failed to fetch')).mockResolvedValueOnce(undefined)
    const r = renderHook(() => useAddressBook(), { wrapper }).result
    act(() => r.current.askDelete('a1'))
    expect(r.current.deleting?.id).toBe('a1')
    await act(async () => { await r.current.confirmDelete() })
    expect(r.current.deleteError).toMatch(/couldn't reach our server/)
    expect(r.current.deleting).not.toBeNull()
    await act(async () => { await r.current.confirmDelete() })
    expect(r.current.deleting).toBeNull()
  })

  it('makes an address the default', async () => {
    addr.list = [saved]
    addr.save.mockResolvedValue(saved)
    const r = renderHook(() => useAddressBook(), { wrapper }).result
    await act(async () => { await r.current.makeDefault('a1') })
    expect(addr.save).toHaveBeenCalledWith(expect.objectContaining({ isDefault: true }), 'a1')
  })
})

describe('useProfileEditor', () => {
  it('shows saved details, edits, validates and saves', async () => {
    prof.profile = { full_name: 'Asha Rao', phone: '9876543210', pob_city: 'Pune' }
    prof.save.mockResolvedValue({})
    const r = renderHook(() => useProfileEditor(), { wrapper }).result
    expect(r.current.firstName).toBe('Asha')
    expect(r.current.details.find(d => d.label === 'Place of birth')?.value).toBe('Pune')
    act(() => r.current.startEdit())
    act(() => r.current.setField('phone', '123'))
    await act(async () => { await r.current.submit() })
    expect(prof.save).not.toHaveBeenCalled()
    expect(r.current.errors.phone).toBeTruthy()
    act(() => r.current.setField('phone', '9876543210'))
    await act(async () => { await r.current.submit() })
    expect(prof.save).toHaveBeenCalled()
    expect(r.current.editing).toBe(false)
    expect(r.current.justSaved).toBe(true)
  })

  it('logs out', () => {
    const r = renderHook(() => useProfileEditor(), { wrapper }).result
    act(() => r.current.logout())
    expect(logout).toHaveBeenCalled()
  })
})
