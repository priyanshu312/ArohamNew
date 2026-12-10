import { http, HttpResponse } from 'msw'
import { act, waitFor } from '@testing-library/react'
import { describe, expect, it, vi } from 'vitest'
import { server } from '../../../test/msw/server'
import { renderHookWithQuery } from '../../../test/utils/renderWithQuery'
import { profileToForm, validateProfileForm } from './profileForm'
import { useProfile } from './useProfile'

vi.mock('@ishavya/shared-auth', () => ({ useAuth: () => ({ user: { id: 'u1', email: 'a@x.in', user_metadata: {} } }) }))

describe('profile form', () => {
  it('fills from the saved profile, falling back to login details', () => {
    expect(profileToForm({ id: 'u1', full_name: 'Asha', dob: '1990-05-04T00:00:00Z', pob_city: 'Pune' }, { email: 'a@x.in' }))
      .toEqual({ fullName: 'Asha', email: 'a@x.in', phone: '', gender: '', dob: '1990-05-04', pobCity: 'Pune' })
  })

  it('allows a blank phone but not a partial one, and no future birth date', () => {
    const base = { fullName: 'A', email: '', phone: '', gender: '', dob: '', pobCity: '' }
    expect(validateProfileForm(base)).toEqual({})
    expect(validateProfileForm({ ...base, phone: '98765' })).toHaveProperty('phone')
    expect(validateProfileForm({ ...base, dob: '2999-01-01' }, new Date('2026-12-10'))).toHaveProperty('dob')
  })
})

describe('useProfile', () => {
  it('loads and saves the profile', async () => {
    let sent: any
    let row: any = { id: 'u1', full_name: 'Asha', created_at: '2026-01-01' }
    server.use(
      http.get('*/api/auth/profile', () => HttpResponse.json(row)),
      http.post('*/api/auth/profile', async ({ request }) => {
        sent = await request.json()
        row = { ...row, full_name: sent.fullName, pob_city: sent.pobCity }
        return HttpResponse.json({ success: true })
      }),
    )
    const { result } = renderHookWithQuery(() => useProfile())
    await waitFor(() => expect(result.current.profile?.full_name).toBe('Asha'))
    await act(async () => {
      await result.current.save({ fullName: 'Asha Rao', email: 'a@x.in', phone: '98765 43210', gender: 'Female', dob: '', pobCity: 'Pune' })
    })
    expect(sent).toEqual({ fullName: 'Asha Rao', phone: '9876543210', gender: 'Female', dob: '', pobCity: 'Pune' })
    await waitFor(() => expect(result.current.profile).toMatchObject({ full_name: 'Asha Rao', pob_city: 'Pune', created_at: '2026-01-01' }))
  })

  it('rejects with the server message when saving fails', async () => {
    server.use(
      http.get('*/api/auth/profile', () => HttpResponse.json({ id: 'u1' })),
      http.post('*/api/auth/profile', () => HttpResponse.json({ error: 'Phone number must be exactly 10 digits' }, { status: 400 })),
    )
    const { result } = renderHookWithQuery(() => useProfile())
    await act(async () => {
      await expect(result.current.save({ fullName: '', email: '', phone: '1', gender: '', dob: '', pobCity: '' }))
        .rejects.toThrow('Phone number must be exactly 10 digits')
    })
  })
})
