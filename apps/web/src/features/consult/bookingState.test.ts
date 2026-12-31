import { describe, expect, it } from 'vitest'
import { bookingPhase, mmss, nextBookingFor } from './bookingState'

const at = (iso: string) => new Date(iso).getTime()
const b = (id: string, start: string, end: string, astrologerId = 'a1') => ({ id, astrologerId, slotStart: start, slotEnd: end })

describe('booking state', () => {
  const list = [
    b('late', '2027-01-02T12:30:00Z', '2027-01-02T13:00:00Z'),
    b('early', '2027-01-02T10:00:00Z', '2027-01-02T10:30:00Z'),
    b('other', '2027-01-02T09:00:00Z', '2027-01-02T09:30:00Z', 'a2'),
  ]
  it('picks the next booking with that astrologer that has not ended', () => {
    expect(nextBookingFor(list, 'a1', at('2027-01-02T09:00:00Z'))?.id).toBe('early')
    expect(nextBookingFor(list, 'a1', at('2027-01-02T10:30:00Z'))?.id).toBe('late')
    expect(nextBookingFor(list, 'a1', at('2027-01-02T13:00:00Z'))).toBeNull()
  })
  it('is "later", then "soon" in the last 30 minutes, then "live" while running', () => {
    const e = list[1]
    expect(bookingPhase(e, at('2027-01-02T09:29:00Z')).phase).toBe('later')
    expect(bookingPhase(e, at('2027-01-02T09:30:00Z'))).toEqual({ phase: 'soon', msToStart: 30 * 60_000 })
    expect(bookingPhase(e, at('2027-01-02T10:10:00Z')).phase).toBe('live')
  })
  it('counts down in minutes and seconds', () => {
    expect(mmss(754_000)).toBe('12:34')
    expect(mmss(-5)).toBe('00:00')
  })
})
