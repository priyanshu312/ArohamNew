import { http, HttpResponse } from 'msw'
import { act, waitFor } from '@testing-library/react'
import { beforeEach, describe, expect, it, vi } from 'vitest'
import { server } from '../../../test/msw/server'
import { renderHookWithQuery } from '../../../test/utils/renderWithQuery'

const h = vi.hoisted(() => ({
  checkout: vi.fn(),
  socketHandler: null as null | ((type: string, data: any) => void),
}))

vi.mock('@ishavya/shared-auth', () => ({
  useAuth: () => ({ isLoggedIn: true, user: { id: 'u1', email: 'a@b.c', user_metadata: { full_name: 'Asha', phone: '9876543210' } }, openAuth: vi.fn() }),
}))
vi.mock('@ishavya/shared-hooks/useProducts', () => ({
  useProducts: () => ({ products: [{ id: 1, slug: 'ring', name: 'Ring' }], loading: false }),
}))
vi.mock('@/hooks/useConsultSocket', () => ({
  useConsultSocket: (_enabled: boolean, onEvent: any) => { h.socketHandler = onEvent },
}))
vi.mock('@/lib/razorpay', () => ({ loadRazorpay: async () => true, openRazorpayCheckout: h.checkout }))

import { NO_FILTERS, filterAndSortAstrologers, optionsOf, toAstrologer, toAstrologerList } from './astrologers'
import { pendingMessage, toChatMessage, upsertMessage, withPending } from './chatMessages'
import { groupSlotsByDay, paymentProblemMessage, useSlotBooking } from './useSlotBooking'
import { activeSlotOf, useConsultChat } from './useConsultChat'
import { useAstrologers } from './useAstrologers'

const row = (over: any = {}) => ({ id: 'a1', full_name: 'Pt. Sharma', bio: 'Vedic', specialties: ['Kundli, Gems', 'Kundli'], is_online: true, ...over })

describe('astrologers', () => {
  it('maps a server row, splitting and de-duplicating specialties', () => {
    expect(toAstrologer(row())).toMatchObject({ id: 'a1', name: 'Pt. Sharma', specialties: ['Kundli', 'Gems'], status: 'online', consultationFee: 500 })
    expect(toAstrologer(row({ is_online: false, is_premium: true, consultation_fee: 800 }))).toMatchObject({ status: 'offline', isPremium: true, consultationFee: 800 })
  })
  it('shows a rating only from 3 reviews; the column default of 5 is "New"', () => {
    expect(toAstrologer(row({ rating: 5 })).rating).toBe(0)
    expect(toAstrologer(row({ rating: 4.6, reviews_count: 3 })).rating).toBe(4.6)
  })
  it('lists only onboarded, unblocked astrologers', () => {
    const list = toAstrologerList([row(), row({ id: 'a2', bio: 'PENDING_WIZARD_COMPLETION' }), row({ id: 'a3', bio: ' ' }), row({ id: 'a4', status: 'BLOCKED' })])
    expect(list.map(a => a.id)).toEqual(['a1'])
  })
  it('filters by search, online, skill; lists skill options', () => {
    const list = [toAstrologer(row()), toAstrologer(row({ id: 'a2', full_name: 'Acharya Rao', specialties: ['Tarot'], is_online: false }))]
    const run = (f: any, byStatus = true) => filterAndSortAstrologers(list, { ...NO_FILTERS, ...f }, 100, byStatus).map(a => a.id)
    expect(run({})).toHaveLength(2)
    expect(run({ online: true })).toEqual(['a1'])
    // With online status hidden, the "online" filter does nothing.
    expect(run({ online: true }, false)).toHaveLength(2)
    expect(run({ q: 'tarot' })).toEqual(['a2'])
    expect(run({ q: ' rao ' })).toEqual(['a2'])
    expect(run({ skills: [list[1].specialties[0]] })).toEqual(['a2'])
    expect(optionsOf(list, a => a.specialties)).toContainEqual({ value: 'Tarot', count: 1 })
  })
})

describe('chat messages', () => {
  const find = (slug: string) => (slug === 'ring' ? { slug } : undefined)
  it('maps both column spellings and links a recommended product', () => {
    expect(toChatMessage({ id: 'm1', sender_type: 'astrologer', message_text: 'Hi', recommended_product_slug: 'ring' }, find))
      .toMatchObject({ id: 'm1', sender: 'astrologer', text: 'Hi', recommendedProduct: { slug: 'ring' } })
  })
  it('replaces the pending copy when the saved message arrives', () => {
    const pending = pendingMessage('Hello')
    const saved = { ...pending, id: 'm9' }
    expect(upsertMessage([pending], saved, pending.id)).toEqual([saved])
    // Same message arriving over the socket first, then from the POST.
    expect(upsertMessage([saved], saved, pending.id)).toEqual([saved])
    // Matched by text when the socket wins the race.
    expect(upsertMessage([pending], saved)).toEqual([saved])
  })
  it('keeps unsaved messages after reloading the history', () => {
    const pending = pendingMessage('Still sending')
    const saved = toChatMessage({ id: 'm1', sender: 'astrologer', text: 'Hi' }, find)
    expect(withPending([saved], [pending]).map(m => m.id)).toEqual(['m1', pending.id])
  })
})

describe('slots', () => {
  it('groups slots by IST day, even late at night UTC', () => {
    const days = groupSlotsByDay([
      { start: '2026-12-11T04:30:00Z', end: '2026-12-11T05:00:00Z' },
      { start: '2026-12-11T19:00:00Z', end: '2026-12-11T19:30:00Z' }, // 00:30 IST on the 12th
    ])
    expect(days.length).toBe(2)
  })
  it('picks the running slot of a merged booking', () => {
    const a = { id: 's1', astrologerId: 'a1', slotStart: '2026-12-11T10:00:00Z', slotEnd: '2026-12-11T10:30:00Z' }
    const b = { id: 's2', astrologerId: 'a1', slotStart: '2026-12-11T10:30:00Z', slotEnd: '2026-12-11T11:00:00Z' }
    const merged = { ...a, slotEnd: b.slotEnd, slots: [a, b] }
    expect(activeSlotOf(merged, Date.parse('2026-12-11T10:40:00Z')).id).toBe('s2')
    expect(activeSlotOf(merged, Date.parse('2026-12-11T09:00:00Z')).id).toBe('s1')
  })
  it('gives the payment reference when a paid booking cannot be confirmed', () => {
    expect(paymentProblemMessage('Signature mismatch', 'pay_1')).toContain('Payment ref: pay_1')
  })
})

describe('useSlotBooking', () => {
  const astro = toAstrologer(row())
  const slot1 = { start: '2026-12-11T04:30:00Z', end: '2026-12-11T05:00:00Z' }
  const slot2 = { start: '2026-12-11T05:00:00Z', end: '2026-12-11T05:30:00Z' }
  let calls: { bookings: any[]; releases: string[]; verifies: any[] }

  beforeEach(() => {
    h.checkout.mockReset()
    calls = { bookings: [], releases: [], verifies: [] }
    server.use(
      http.get('*/api/consult/astrologers/a1/slots', () => HttpResponse.json({ slots: [slot1, slot2], fee: 700 })),
      http.post('*/api/consult/bookings', async ({ request }) => {
        calls.bookings.push(await request.json())
        return HttpResponse.json({ bookingId: 'b1', keyId: 'rzp', razorpayOrderId: 'o1', amount: 140000, slotStart: slot1.start, slotEnd: slot2.end, slots: [slot1, slot2] })
      }),
      http.post('*/api/consult/bookings/b1/release', () => { calls.releases.push('b1'); return HttpResponse.json({}) }),
      http.post('*/api/consult/bookings/b1/verify', async ({ request }) => { calls.verifies.push(await request.json()); return HttpResponse.json({ success: true }) }),
    )
  })

  async function pickBoth() {
    const onBooked = vi.fn()
    const hook = renderHookWithQuery(() => useSlotBooking(astro, onBooked))
    await waitFor(() => expect(hook.result.current.daySlots.length).toBe(2))
    act(() => { hook.result.current.toggleSlot(slot2); hook.result.current.toggleSlot(slot1) })
    act(() => hook.result.current.startReview())
    return { ...hook, onBooked }
  }

  it('loads slots and the fee', async () => {
    const { result } = renderHookWithQuery(() => useSlotBooking(astro, vi.fn()))
    await waitFor(() => expect(result.current.pricePerSlot).toBe(700))
    expect(result.current.days.length).toBe(1)
  })

  it('pays for the picked slots in time order and confirms them', async () => {
    h.checkout.mockResolvedValue({ status: 'paid', response: { razorpay_order_id: 'o1', razorpay_payment_id: 'p1', razorpay_signature: 's' } })
    const { result, onBooked } = await pickBoth()
    await act(() => result.current.pay())
    expect(calls.bookings).toEqual([{ astrologerId: 'a1', slotStarts: [slot1.start, slot2.start] }])
    expect(h.checkout.mock.calls[0][0]).toMatchObject({ orderId: 'o1', amountPaise: 140000, timeoutSeconds: 600, prefill: { contact: '+919876543210' } })
    expect(calls.verifies).toEqual([{ razorpay_order_id: 'o1', razorpay_payment_id: 'p1', razorpay_signature: 's' }])
    await waitFor(() => expect(result.current.confirmedSlots).toEqual([slot1, slot2]))
    expect(onBooked).toHaveBeenCalled()
    expect(calls.releases).toEqual([])
  })

  it('frees the held slots when the customer closes the checkout', async () => {
    h.checkout.mockResolvedValue({ status: 'dismissed' })
    const { result, onBooked } = await pickBoth()
    await act(() => result.current.pay())
    await waitFor(() => expect(calls.releases).toEqual(['b1']))
    expect(result.current.paying).toBe(false)
    expect(onBooked).not.toHaveBeenCalled()
  })

  it('says so, and refreshes the list, when a slot was taken meanwhile', async () => {
    server.use(http.post('*/api/consult/bookings', () => HttpResponse.json({ error: 'That slot was just booked.' }, { status: 409 })))
    const { result } = await pickBoth()
    await act(() => result.current.pay())
    await waitFor(() => expect(result.current.error).toBe('That slot was just booked.'))
    expect(result.current).toMatchObject({ reviewing: false, pickedSlots: [], paying: false })
    expect(h.checkout).not.toHaveBeenCalled()
  })

  it('keeps the payment reference on screen when verification fails', async () => {
    server.use(http.post('*/api/consult/bookings/b1/verify', () => HttpResponse.json({ error: 'Signature mismatch' }, { status: 400 })))
    h.checkout.mockResolvedValue({ status: 'paid', response: { razorpay_order_id: 'o1', razorpay_payment_id: 'p77', razorpay_signature: 's' } })
    const { result } = await pickBoth()
    await act(() => result.current.pay())
    await waitFor(() => expect(result.current.error).toContain('Payment ref: p77'))
    expect(result.current.confirmedSlots).toBeNull()
    expect(calls.releases).toEqual([])
  })
})

describe('useConsultChat', () => {
  const astro = toAstrologer(row())
  const booking = { id: 's1', astrologerId: 'a1', slotStart: '2026-12-11T10:00:00Z', slotEnd: '2026-12-11T10:30:00Z' }

  it('opens a booked chat, loads its history and sends a message', async () => {
    const sent: any[] = []
    server.use(
      http.post('*/api/consult/bookings/s1/chat', () => HttpResponse.json({ session: { id: 'c1', status: 'active' } })),
      http.get('*/api/consult/sessions/c1', () => HttpResponse.json({ session: { id: 'c1', status: 'active' } })),
      http.get('*/api/consult/sessions/c1/messages', () => HttpResponse.json({ messages: [{ id: 'm1', sender: 'astrologer', text: 'Namaste' }] })),
      http.post('*/api/consult/sessions/c1/messages', async ({ request }) => {
        const body: any = await request.json(); sent.push(body)
        return HttpResponse.json({ message: { id: 'm2', sender: 'user', text: body.text } })
      }),
    )
    const onBookingsChanged = vi.fn()
    const { result } = renderHookWithQuery(() => useConsultChat({ onBookingsChanged }))
    let outcome: any
    await act(async () => { outcome = await result.current.openForBooking(astro, booking) })
    expect(outcome).toEqual({ ok: true })
    expect(onBookingsChanged).toHaveBeenCalled()
    await waitFor(() => expect(result.current.messages.map(m => m.text)).toEqual(['Namaste']))

    act(() => result.current.setInput('My question'))
    await act(() => result.current.send())
    expect(sent).toEqual([{ text: 'My question' }])
    expect(result.current.input).toBe('')
    await waitFor(() => expect(result.current.messages.map(m => m.id)).toEqual(['m1', 'm2']))

    // A reply over the socket appears once, even if delivered twice.
    act(() => h.socketHandler!('chat:message', { sessionId: 'c1', message: { id: 'm3', sender: 'astrologer', text: 'Tell me more' } }))
    act(() => h.socketHandler!('chat:message', { sessionId: 'c1', message: { id: 'm3', sender: 'astrologer', text: 'Tell me more' } }))
    expect(result.current.messages.map(m => m.id)).toEqual(['m1', 'm2', 'm3'])
  })

  it("reports why a slot's chat can't open", async () => {
    server.use(http.post('*/api/consult/bookings/s1/chat', () => HttpResponse.json({ error: 'Your slot has not started yet.' }, { status: 400 })))
    const { result } = renderHookWithQuery(() => useConsultChat({ onBookingsChanged: vi.fn() }))
    let outcome: any
    await act(async () => { outcome = await result.current.openForBooking(astro, booking) })
    expect(outcome).toEqual({ ok: false, message: 'Your slot has not started yet.' })
    expect(result.current.session).toBeNull()
  })
})

describe('useConsultChat live chat (switched off at launch)', () => {
  it('opens a per-minute chat and remembers it for the dashboard', async () => {
    let posted: any
    server.use(
      http.post('*/api/consult/sessions', async ({ request }) => { posted = await request.json(); return HttpResponse.json({ session: { id: 'live1', status: 'pending' } }) }),
      http.get('*/api/consult/sessions/live1', () => HttpResponse.json({ session: { id: 'live1', status: 'pending' } })),
      http.get('*/api/consult/sessions/live1/messages', () => HttpResponse.json({ messages: [] })),
    )
    const { result } = renderHookWithQuery(() => useConsultChat({ onBookingsChanged: vi.fn() }))
    await act(() => result.current.startLiveChat(toAstrologer(row())))
    expect(posted).toMatchObject({ user_id: 'u1', astrologer_id: 'a1', status: 'pending' })
    expect(result.current.session.id).toBe('live1')
    expect(JSON.parse(localStorage.getItem('Ishavya_latest_live_session')!).id).toBe('live1')
  })
})

describe('useAstrologers', () => {
  it('shows the cached list at once, then the server list, and caches it', async () => {
    localStorage.setItem('Ishavya_registered_astrologers', JSON.stringify([{ ...toAstrologer(row({ id: 'old' })), status: 'weird' }]))
    server.use(http.get('*/api/consult/astrologers', () => HttpResponse.json({ astrologers: [row({ id: 'new' })] })))
    const { result } = renderHookWithQuery(() => useAstrologers())
    expect(result.current.astrologers.map(a => [a.id, a.status])).toEqual([['old', 'offline']])
    await waitFor(() => expect(result.current.astrologers.map(a => a.id)).toEqual(['new']))
    expect(JSON.parse(localStorage.getItem('Ishavya_registered_astrologers')!)[0].id).toBe('new')
  })

  it('is loading until the first list arrives when nothing is cached', async () => {
    server.use(http.get('*/api/consult/astrologers', () => HttpResponse.json({ astrologers: [row()] })))
    const { result } = renderHookWithQuery(() => useAstrologers())
    expect(result.current.isLoading).toBe(true)
    await waitFor(() => expect(result.current.isLoading).toBe(false))
  })
})
