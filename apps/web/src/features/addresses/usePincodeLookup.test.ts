import { http, HttpResponse } from 'msw'
import { waitFor } from '@testing-library/react'
import { beforeEach, describe, expect, it } from 'vitest'
import { server } from '../../../test/msw/server'
import { renderHookWithQuery } from '../../../test/utils/renderWithQuery'
import { _clearPincodeCache } from '@/lib/pincode'
import { usePincodeLookup } from './usePincodeLookup'

describe('usePincodeLookup', () => {
  beforeEach(() => _clearPincodeCache())

  it('does nothing until the PIN has 6 digits', () => {
    const { result } = renderHookWithQuery(() => usePincodeLookup('5600'))
    expect(result.current).toEqual({ place: null, isLooking: false })
  })

  it('returns city and state for a valid PIN', async () => {
    server.use(http.get('https://api.postalpincode.in/pincode/560038', () =>
      HttpResponse.json([{ Status: 'Success', PostOffice: [{ District: 'Bangalore', State: 'Karnataka' }] }])))
    const { result } = renderHookWithQuery(() => usePincodeLookup('560038'))
    await waitFor(() => expect(result.current.place).toEqual({ city: 'Bangalore', state: 'Karnataka' }))
    expect(result.current.isLooking).toBe(false)
  })
})
