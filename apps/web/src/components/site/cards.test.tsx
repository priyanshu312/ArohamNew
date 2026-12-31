import { act, fireEvent, render, screen } from '@testing-library/react'
import { MemoryRouter } from 'react-router'
import { beforeEach, describe, expect, it, vi } from 'vitest'

const h = vi.hoisted(() => ({ addToCart: vi.fn(), toggleWishlist: vi.fn(), wished: false, track: vi.fn(), user: null as any }))
vi.mock('@ishavya/shared-auth', () => ({ useAuth: () => ({ isLoggedIn: !!h.user, user: h.user }) }))
vi.mock('@ishavya/shared-state', () => ({
  useCart: () => ({ addToCart: h.addToCart }),
  useWishlist: () => ({ toggleWishlist: h.toggleWishlist, isInWishlist: () => h.wished }),
}))
vi.mock('@/features/product', () => ({ useProductEvents: () => h.track }))

import { ProductCard } from './ProductCard'
import { AstroCard } from './AstroCard'

const product = (over: any = {}) => ({ id: 7, slug: 'neelam', name: 'Blue Sapphire', subtitle: 'Ceylon, 5 carat', price: 12499, original: 15000, img: '/n.jpg', stock: 4, ...over })
const astro = (over: any = {}) => ({ id: 'a1', name: 'Manish Dhiman', title: '', experience: '12+ Years Exp', rating: 4.8, consultations: 1200, specialties: ['Career', 'Marriage'], languages: ['Hindi', 'English'], avatar: '/m.jpg', status: 'online', pricePerMin: 20, consultationFee: 800, ...over })
const inRouter = (ui: React.ReactNode) => render(<MemoryRouter>{ui}</MemoryRouter>)

beforeEach(() => { h.addToCart.mockReset(); h.toggleWishlist.mockReset(); h.track.mockReset(); h.wished = false; h.user = null })

describe('ProductCard', () => {
  it('an astrologer login gets a note instead of adding or saving', () => {
    h.user = { id: 'a1', role: 'astrologer' }
    const notes = vi.fn()
    window.addEventListener('ish:customer-only', notes)
    inRouter(<ProductCard product={product() as any} />)
    fireEvent.click(screen.getByRole('button', { name: 'Add Blue Sapphire to cart' }))
    fireEvent.click(screen.getByRole('button', { name: 'Save Blue Sapphire to favourites' }))
    expect(h.addToCart).not.toHaveBeenCalled()
    expect(h.toggleWishlist).not.toHaveBeenCalled()
    expect(notes).toHaveBeenCalledTimes(2)
    window.removeEventListener('ish:customer-only', notes)
  })

  it('links to the product and shows name, subtitle and price', () => {
    inRouter(<ProductCard product={product() as any} />)
    expect(screen.getByRole('link', { name: 'Blue Sapphire' })).toHaveAttribute('href', '/shop/neelam')
    expect(screen.getByText('Ceylon, 5 carat')).toBeInTheDocument()
    expect(screen.getByText('₹12,499')).toBeInTheDocument()
  })

  it('adds one to the cart and confirms on the button', () => {
    vi.useFakeTimers()
    inRouter(<ProductCard product={product() as any} />)
    const add = screen.getByRole('button', { name: 'Add Blue Sapphire to cart' })
    fireEvent.click(add)
    expect(h.addToCart).toHaveBeenCalledWith(expect.objectContaining({ id: 7 }), 1, false)
    expect(add).toHaveTextContent('Added ✓')
    act(() => { vi.advanceTimersByTime(1600) })
    expect(add).toHaveTextContent('Add to cart')
    vi.useRealTimers()
  })

  it('toggles the favourite and shows its state', () => {
    h.wished = true
    inRouter(<ProductCard product={product() as any} />)
    const fav = screen.getByRole('button', { name: 'Remove Blue Sapphire from favourites' })
    expect(fav).toHaveAttribute('aria-pressed', 'true')
    expect(fav).toHaveClass('on')
    fireEvent.click(fav)
    expect(h.toggleWishlist).toHaveBeenCalled()
  })

  it('sends a listing with options to its page instead of adding', () => {
    inRouter(<ProductCard product={product({ variantCount: 3 }) as any} />)
    expect(screen.getByRole('link', { name: 'See 3 options' })).toHaveAttribute('href', '/shop/neelam')
    expect(screen.getByText('From ₹12,499')).toBeInTheDocument()
  })

  it('cannot add a sold-out product', () => {
    inRouter(<ProductCard product={product({ stock: 0 }) as any} />)
    expect(screen.getByRole('button', { name: 'Out of stock' })).toBeDisabled()
  })
})

describe('AstroCard', () => {
  it('shows the astrologer and their slot fee, and books', () => {
    const onBook = vi.fn()
    render(<AstroCard astrologer={astro() as any} onBook={onBook} />)
    expect(screen.getByRole('heading', { name: 'Manish Dhiman' })).toBeInTheDocument()
    expect(screen.getByText('Career · Marriage')).toBeInTheDocument()
    expect(screen.getByText('Hindi, English · 12+ Years Exp')).toBeInTheDocument()
    expect(screen.getByText('₹800')).toBeInTheDocument()
    expect(screen.getByText('1,200 consultations')).toBeInTheDocument()
    fireEvent.click(screen.getByRole('button', { name: 'Book a slot' }))
    expect(onBook).toHaveBeenCalledWith(expect.objectContaining({ id: 'a1' }))
  })

  it('shows no online status or per-minute chat while online status is off', () => {
    const onChat = vi.fn()
    render(<AstroCard astrologer={astro() as any} onBook={vi.fn()} onChat={onChat} />)
    expect(screen.queryByRole('button', { name: 'Chat now' })).toBeNull()
    expect(screen.queryByText('● Online now')).toBeNull()
  })

  it('says "New" when there is no rating yet', () => {
    render(<AstroCard astrologer={astro({ rating: 0 }) as any} onBook={vi.fn()} />)
    expect(screen.getByText('New')).toBeInTheDocument()
  })

  it('follows a booking: booked, a countdown in the last 30 minutes, then chat', () => {
    vi.useFakeTimers()
    const start = new Date('2027-01-02T12:30:00Z')
    const booking = { id: 'b1', astrologerId: 'a1', slotStart: start.toISOString(), slotEnd: new Date(start.getTime() + 30 * 60_000).toISOString() }
    const onJoin = vi.fn(), onViewBooking = vi.fn(), onBook = vi.fn()
    try {
      vi.setSystemTime(new Date(start.getTime() - 2 * 60 * 60_000))
      const { rerender } = render(<AstroCard astrologer={astro() as any} onBook={onBook} booking={booking} onJoin={onJoin} onViewBooking={onViewBooking} />)
      expect(screen.getByText('Upcoming session')).toBeInTheDocument()
      fireEvent.click(screen.getByRole('button', { name: /^Booked/ }))
      expect(onViewBooking).toHaveBeenCalled()
      expect(onBook).not.toHaveBeenCalled()

      // The card ticks every second while it shows a booking.
      act(() => { vi.setSystemTime(new Date(start.getTime() - 12 * 60_000 - 35_000)); vi.advanceTimersByTime(1000) })
      expect(screen.getByRole('button', { name: /Starts in 12:34/ })).toBeInTheDocument()

      act(() => { vi.setSystemTime(new Date(start.getTime() + 60_000)); vi.advanceTimersByTime(1000) })
      rerender(<AstroCard astrologer={astro() as any} onBook={onBook} booking={{ ...booking, chatOngoing: true }} onJoin={onJoin} onViewBooking={onViewBooking} />)
      fireEvent.click(screen.getByRole('button', { name: /Continue chat/ }))
      expect(onJoin).toHaveBeenCalledWith(expect.objectContaining({ id: 'a1' }), expect.objectContaining({ id: 'b1' }))
    } finally {
      vi.useRealTimers()
    }
  })
})
