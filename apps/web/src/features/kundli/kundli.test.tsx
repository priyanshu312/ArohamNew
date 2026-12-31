import { http, HttpResponse } from 'msw'
import { act, waitFor } from '@testing-library/react'
import { beforeEach, describe, expect, it, vi } from 'vitest'
import { server } from '../../../test/msw/server'
import { renderHookWithQuery } from '../../../test/utils/renderWithQuery'

const auth = vi.hoisted(() => ({ value: {} as any }))
vi.mock('@ishavya/shared-auth', () => ({ useAuth: () => auth.value }))
vi.mock('@ishavya/shared-services', () => ({
  firebaseAuth: { currentUser: null },
  supabase: { auth: { getSession: async () => ({ data: { session: null } }) } },
}))

import { checkBirth, kundliErrorMessage, kundliFileName, searchPlaces, toMatches, toRequest, type BirthDetails } from './api'
import { progressAt, useKundli } from './useKundli'

const VARANASI = { label: 'Varanasi, Uttar Pradesh, India', lat: 25.3356, lon: 83.0076 }
const BIRTH: BirthDetails = { name: 'Asha Rao', gender: 'Female', date: '1995-08-15', time: '09:05', place: ' Varanasi ', pick: VARANASI }
const PHOTON = 'https://photon.komoot.io/api/'
const NOMINATIM = 'https://nominatim.openstreetmap.org/search'
const photonHit = { features: [
  { geometry: { coordinates: [83.0076, 25.3356] }, properties: { name: 'Varanasi', state: 'Uttar Pradesh', country: 'India', osm_value: 'city' } },
] }
const TODAY = new Date(2026, 11, 31)

describe('birth details', () => {
  it('accepts a real past date, a 24-hour time and a place', () => {
    expect(checkBirth(BIRTH, TODAY)).toBeNull()
  })

  it('refuses what the backend would refuse', () => {
    expect(checkBirth({ ...BIRTH, place: '  ' }, TODAY)).toMatch(/fill in/)
    expect(checkBirth({ ...BIRTH, date: '1899-12-31' }, TODAY)).toMatch(/1900/)
    expect(checkBirth({ ...BIRTH, date: '2027-01-01' }, TODAY)).toMatch(/future/)
    expect(checkBirth({ ...BIRTH, date: '2001-02-30' }, TODAY)).toMatch(/real date/)
    expect(checkBirth({ ...BIRTH, time: '25:00' }, TODAY)).toMatch(/hours and minutes/)
    expect(checkBirth({ ...BIRTH, place: 'x'.repeat(121) }, TODAY)).toMatch(/city/)
    expect(checkBirth({ ...BIRTH, pick: null }, TODAY)).toMatch(/pick your place/)
  })

  it('sends the date as DD/MM/YYYY and the picked place with its coordinates', () => {
    expect(toRequest(BIRTH)).toEqual({ name: 'Asha Rao', gender: 'Female', location: 'Varanasi, Uttar Pradesh, India', lat: 25.3356, lon: 83.0076, date: '15/08/1995', time: '09:05' })
  })

  it('ranks towns before same-named districts and drops repeats', () => {
    expect(toMatches([
      { lat: 28.08, lon: 75.54, kind: 'state_district', name: 'Jhunjhunu', state: 'Rajasthan', country: 'India' },
      { lat: 28.13, lon: 75.40, kind: 'city', name: 'Jhunjhunu', state: 'Rajasthan', country: 'India' },
      { lat: 28.13, lon: 75.40, kind: 'city', name: 'Jhunjhunu', state: 'Rajasthan', country: 'India' },
      { lat: NaN, lon: 1, kind: 'city', name: 'Broken' },
    ])).toEqual([
      { label: 'Jhunjhunu, Rajasthan, India', lat: 28.13, lon: 75.40 },
    ])
  })

  it('looks places up with Photon, and Nominatim when Photon fails', async () => {
    server.use(http.get(PHOTON, () => HttpResponse.json(photonHit)))
    expect(await searchPlaces('Varanasi')).toEqual([VARANASI])
    server.use(
      http.get(PHOTON, () => HttpResponse.error()),
      http.get(NOMINATIM, () => HttpResponse.json([{ lat: '25.3356', lon: '83.0076', name: 'Varanasi', addresstype: 'city', address: { state: 'Uttar Pradesh', country: 'India' } }])),
    )
    expect(await searchPlaces('Varanasi')).toEqual([VARANASI])
  })

  it('names the file after the person', () => {
    expect(kundliFileName('Asha Rao')).toBe('Kundli-Asha_Rao.pdf')
    expect(kundliFileName('  ')).toBe('Kundli-Ishavya.pdf')
  })

  it('explains errors in plain words', () => {
    expect(kundliErrorMessage({ status: 409, message: "You've already made your free Kundli." })).toMatch(/already/)
    expect(kundliErrorMessage({ status: 401, message: 'Missing auth token' })).toMatch(/sign in again/)
    expect(kundliErrorMessage({ status: 500, message: 'Timed out waiting for the WS endpoint' })).toMatch(/^Couldn't make/)
    expect(kundliErrorMessage(new Error('Request timed out after 120000ms'))).toMatch(/longer than usual/)
  })

  it('moves the progress text along while it waits', () => {
    expect(progressAt(0)).toMatch(/chart ready/)
    expect(progressAt(12)).toMatch(/charts/)
    expect(progressAt(40)).toMatch(/Almost there/)
  })
})

describe('useKundli', () => {
  const openAuth = vi.fn()
  beforeEach(() => {
    openAuth.mockReset()
    URL.createObjectURL = vi.fn(() => 'blob:kundli')
    URL.revokeObjectURL = vi.fn()
  })

  it('signed out: no status check, and submitting asks to sign in', async () => {
    auth.value = { isLoggedIn: false, user: null, openAuth }
    let asked = false
    server.use(http.get('*/api/kundli/status', () => { asked = true; return HttpResponse.json({ status: null }) }))
    const { result } = renderHookWithQuery(() => useKundli())
    expect(result.current.signedIn).toBe(false)
    await act(() => result.current.submit())
    expect(openAuth).toHaveBeenCalled()
    expect(asked).toBe(false)
  })

  it('signed in: fills the name, suggests places, makes the PDF and marks the report used', async () => {
    auth.value = { isLoggedIn: true, user: { id: 'u1', user_metadata: { full_name: 'Asha Rao' } }, openAuth }
    let sent: any = null
    server.use(
      http.get(PHOTON, () => HttpResponse.json(photonHit)),
      http.get('*/api/kundli/status', () => HttpResponse.json({ status: null })),
      http.post('*/api/kundli/generate', async ({ request }) => {
        sent = await request.json()
        return new HttpResponse(new Blob(['%PDF-1.4']), { headers: { 'Content-Type': 'application/pdf' } })
      }),
    )
    const { result } = renderHookWithQuery(() => useKundli())
    await waitFor(() => expect(result.current.status).toBeNull())
    expect(result.current.form.name).toBe('Asha Rao')
    act(() => {
      result.current.setField('date', '1995-08-15')
      result.current.setField('time', '09:05')
      result.current.setField('place', 'Varanasi')
    })
    // Without a pick, it asks for one.
    await act(() => result.current.submit())
    expect(result.current.error).toMatch(/pick your place/)
    await waitFor(() => expect(result.current.suggestions).toEqual([VARANASI]))
    act(() => result.current.choosePlace(result.current.suggestions[0]))
    expect(result.current.suggestions).toEqual([])
    expect(result.current.form.place).toBe('Varanasi, Uttar Pradesh, India')
    await act(() => result.current.submit())
    expect(sent).toEqual({ name: 'Asha Rao', gender: 'Male', location: 'Varanasi, Uttar Pradesh, India', lat: 25.3356, lon: 83.0076, date: '15/08/1995', time: '09:05' })
    expect(result.current.file).toEqual({ url: 'blob:kundli', name: 'Kundli-Asha_Rao.pdf' })
    expect(result.current.status).toBe('done')
    expect(result.current.error).toBe('')
  })

  it('a bad detail is caught before anything is sent', async () => {
    auth.value = { isLoggedIn: true, user: { id: 'u1' }, openAuth }
    let sent = false
    server.use(
      http.get('*/api/kundli/status', () => HttpResponse.json({ status: null })),
      http.post('*/api/kundli/generate', () => { sent = true; return HttpResponse.json({}) }),
    )
    const { result } = renderHookWithQuery(() => useKundli())
    await act(() => result.current.submit())
    expect(result.current.error).toMatch(/fill in/)
    expect(sent).toBe(false)
  })

  it('already made: shows the reason and rechecks the status', async () => {
    auth.value = { isLoggedIn: true, user: { id: 'u1' }, openAuth }
    let checks = 0
    server.use(
      http.get('*/api/kundli/status', () => { checks++; return HttpResponse.json({ status: checks > 1 ? 'done' : null }) }),
      http.post('*/api/kundli/generate', () => HttpResponse.json({ code: 'KUNDLI_USED', error: "You've already made your free Kundli. Each account gets one." }, { status: 409 })),
    )
    const { result } = renderHookWithQuery(() => useKundli())
    await waitFor(() => expect(result.current.status).toBeNull())
    act(() => {
      result.current.setField('date', '1995-08-15')
      result.current.setField('time', '09:05')
      result.current.choosePlace(VARANASI)
    })
    await act(() => result.current.submit())
    expect(result.current.error).toMatch(/already made/)
    await waitFor(() => expect(result.current.status).toBe('done'))
    expect(result.current.file).toBeNull()
  })
})
