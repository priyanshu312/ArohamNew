import { fireEvent, render, screen, within } from '@testing-library/react'
import { MemoryRouter } from 'react-router'
import { describe, expect, it, vi } from 'vitest'

const h = vi.hoisted(() => ({ model: null as any, setConcernId: vi.fn(), setChip: vi.fn() }))
vi.mock('@/features/home', async (orig) => ({ ...(await orig<any>()), useHome: () => h.model }))
vi.mock('@ishavya/shared-state', () => ({ useCart: () => ({ addToCart: vi.fn() }), useWishlist: () => ({ toggleWishlist: vi.fn(), isInWishlist: () => false }) }))
vi.mock('@ishavya/shared-auth', () => ({ useAuth: () => ({ isLoggedIn: false, user: null }) }))
vi.mock('@/features/product', () => ({ useProductEvents: () => vi.fn() }))

import { CONCERNS } from '@/features/home'
import { HomePage } from '../HomePage'

const product = { id: 1, slug: 'neelam', name: 'Blue Sapphire', subtitle: 'Ceylon', price: 1200, original: 1200, img: '/n.jpg', stock: 3 }
const astro = { id: 'a1', name: 'Manish Dhiman', title: '', experience: '22+ yrs', rating: 5, consultations: 0, specialties: ['Vedic Kundali'], languages: ['Hindi'], avatar: '/m.jpg', status: 'online', pricePerMin: 20, consultationFee: 100 }
const model = (over: any = {}) => ({
  hero: { astrologerFaces: ['/m.jpg'], onlineCount: 1, lowestPrice: 150 },
  concerns: CONCERNS, concernId: 'career', setConcernId: h.setConcernId,
  match: { concern: CONCERNS[0], astrologers: [astro], product, products: [product], shopHref: '/shop?purposes=Career' },
  chips: ['All', 'Vedic Kundali'], chip: 'All', setChip: h.setChip, astrologers: [astro],
  featured: [product], rails: [],
  reviews: [], score: null, reels: [], posts: [],
  ...over,
})
const show = () => render(<MemoryRouter><HomePage /></MemoryRouter>)

describe('HomePage', () => {
  it('sells slots, not minutes, and shows real prices and counts', () => {
    h.model = model()
    show()
    expect(screen.getByText(/Book a 30-minute session/)).toBeInTheDocument()
    expect(screen.queryByText(/by the minute|5 min free|per-minute/i)).toBeNull()
    expect(screen.getByText('1 online now')).toBeInTheDocument()
    expect(screen.getByText('From ₹150')).toBeInTheDocument()
    expect(screen.queryByText('2.1M')).toBeNull()
  })

  it('switches concern and books the suggested astrologer', () => {
    h.model = model()
    show()
    fireEvent.click(screen.getByRole('button', { name: /Money/ }))
    expect(h.setConcernId).toHaveBeenCalledWith('money')
    expect(screen.getByRole('link', { name: 'Book' })).toHaveAttribute('href', '/consult?book=a1')
    expect(screen.getAllByRole('link', { name: /Blue Sapphire/ }).map(a => a.getAttribute('href'))).toContain('/shop/neelam')
    expect(screen.getByRole('link', { name: 'Shop for career →' })).toHaveAttribute('href', '/shop?purposes=Career')
  })

  it('filters astrologers by specialty', () => {
    h.model = model()
    show()
    fireEvent.click(within(screen.getByRole('group', { name: 'Filter astrologers' })).getByRole('button', { name: 'Vedic Kundali' }))
    expect(h.setChip).toHaveBeenCalledWith('Vedic Kundali')
  })

  it('leaves out reviews, reels and blog until there are some', () => {
    h.model = model()
    show()
    expect(screen.queryByText(/Trusted by people/)).toBeNull()
    expect(screen.queryByText(/filmed it/)).toBeNull()
    expect(screen.queryByText(/From our/)).toBeNull()
  })

  it('shows real reviews with their score', () => {
    h.model = model({ reviews: [{ id: 'r1', stars: 4, text: 'Lovely', product: 'Neelam', productHref: '/shop/neelam', name: 'Asha Rao', verified: true }], score: { average: 4.6, count: 12 } })
    show()
    expect(screen.getByText('“Lovely”')).toBeInTheDocument()
    expect(screen.getByLabelText('4 out of 5')).toBeInTheDocument()
    expect(screen.getByText('✓ Verified buyer')).toBeInTheDocument()
    expect(screen.getByText('4.6')).toBeInTheDocument()
  })

  it('says the process film is coming when there is no video yet', () => {
    h.model = model()
    show()
    fireEvent.click(screen.getByRole('button', { name: 'Play the process film' }))
    expect(document.querySelector('.player')).toHaveClass('soon')
  })
})
