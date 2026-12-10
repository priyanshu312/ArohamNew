import { act, fireEvent, render, screen, within } from '@testing-library/react'
import { MemoryRouter, Route, Routes, useLocation } from 'react-router'
import { QueryClientProvider } from '@tanstack/react-query'
import { createTestQueryClient } from '../../../test/utils/renderWithQuery'
import { beforeEach, describe, expect, it, vi } from 'vitest'

const h = vi.hoisted(() => ({
  products: [] as any[],
  loggedIn: true,
  openAuth: vi.fn(),
  addToCart: vi.fn(),
  submit: vi.fn(async () => ({ ok: true })),
  reviews: [] as any[],
}))
vi.mock('@ishavya/shared-auth', () => ({ useAuth: () => ({ user: h.loggedIn ? { id: 'u1' } : null, isLoggedIn: h.loggedIn, openAuth: h.openAuth }) }))
vi.mock('@ishavya/shared-state', () => ({
  useCart: () => ({ addToCart: h.addToCart }),
  useWishlist: () => ({ toggleWishlist: vi.fn(), isInWishlist: () => false }),
}))
vi.mock('@ishavya/shared-hooks/useProducts', async (orig) => ({
  ...(await orig<any>()),
  useProducts: () => ({ products: h.products, loading: false }),
}))
vi.mock('@ishavya/shared-hooks/useReviews', () => ({
  timeAgo: () => '2 days ago',
  useReviews: () => ({
    reviews: h.reviews,
    summary: { average: h.reviews.length ? 4 : 0, count: h.reviews.length, histogram: [0, 0, 0, 0, 0] },
    myReview: null, loading: false, saving: false, error: null, submit: h.submit, remove: vi.fn(),
  }),
}))
vi.mock('@/features/product/useProductEvents', () => ({ useProductEvents: () => vi.fn() }))
vi.mock('@/features/product/delivery', async (orig) => ({ ...(await orig<any>()), checkDelivery: async () => ({ city: 'New Delhi', state: 'Delhi', date: 'Mon, 14 Dec', cod: true }) }))

import { ProductDetailPage } from '../ProductDetailPage'
import { aplusFor, relatedProducts } from '@/features/product'

const prod = (id: number, over: any = {}) => ({
  id, slug: `p${id}`, name: `Product ${id}`, subtitle: 'Brass', price: 1000, original: 1250, img: `/${id}.jpg`,
  stock: 3, category: 'Yantra', purpose: 'Wealth', rating: 0, reviews: 0, ...over,
})

function Where() { const l = useLocation(); return <output data-testid="where">{l.pathname}</output> }
const show = (url = '/shop/p1') => render(
  <QueryClientProvider client={createTestQueryClient()}>
  <MemoryRouter initialEntries={[url]}>
    <Routes>
      <Route path="/shop/:slug" element={<><ProductDetailPage /><Where /></>} />
      <Route path="/checkout/shipping" element={<Where />} />
    </Routes>
  </MemoryRouter>
  </QueryClientProvider>,
)

beforeEach(() => {
  h.loggedIn = true
  h.reviews = []
  h.addToCart.mockClear()
  h.openAuth.mockClear()
  h.products = [
    prod(1, { variantGroup: 'shree', variantLabel: 'Brass, 4 inch' }),
    prod(2, { variantGroup: 'shree', variantLabel: 'Copper, 6 inch', price: 1500, original: 1500 }),
    prod(3, { name: 'Kuber Yantra' }),
    prod(4, { name: 'Neelam', category: 'Gemstone' }),
  ]
})

describe('ProductDetailPage (agency layout)', () => {
  it('shows price, discount, options and no rating line before anyone has reviewed it', () => {
    show()
    expect(screen.getByRole('heading', { level: 1 })).toHaveTextContent('Product 1')
    expect(screen.getByText('20% off')).toBeInTheDocument()
    expect(screen.queryByText(/reviews?$/, { selector: '.pd-rate button' })).toBeNull()
    expect(screen.getByRole('radio', { name: /Brass, 4 inch/ })).toBeChecked()
    expect(screen.queryByText('✓ Lab-certified')).toBeNull()
  })

  it('switches option by URL', () => {
    show()
    fireEvent.click(screen.getByRole('radio', { name: /Copper, 6 inch/ }))
    expect(screen.getByTestId('where')).toHaveTextContent('/shop/p2')
    expect(screen.getByRole('heading', { level: 1 })).toHaveTextContent('Product 2')
  })

  it('caps quantity at stock, adds that many, and buy now goes to checkout', () => {
    show()
    const box = document.querySelector('.pd-info') as HTMLElement
    const plus = within(box).getByRole('button', { name: 'Increase quantity' })
    for (let i = 0; i < 5; i++) fireEvent.click(plus)
    expect(plus).toBeDisabled()
    expect(screen.getByText('Only 3 available.')).toBeInTheDocument()
    fireEvent.click(within(box).getByRole('button', { name: 'Add to cart' }))
    expect(h.addToCart).toHaveBeenCalledWith(expect.objectContaining({ id: 1 }), 3)
    fireEvent.click(within(box).getByRole('button', { name: /Buy now/ }))
    expect(screen.getByTestId('where')).toHaveTextContent('/checkout/shipping')
  })

  it('cannot be bought when out of stock', () => {
    h.products = [prod(1, { stock: 0 })]
    show()
    const box = document.querySelector('.pd-info') as HTMLElement
    expect(within(box).getByRole('button', { name: 'Out of stock' })).toBeDisabled()
    expect(within(box).getByRole('button', { name: /Buy now/ })).toBeDisabled()
  })

  it('checks delivery to a PIN code', async () => {
    show()
    fireEvent.change(screen.getByLabelText('Delivery pincode'), { target: { value: '11a0001' } })
    expect(screen.getByLabelText('Delivery pincode')).toHaveValue('110001')
    await act(async () => { fireEvent.click(screen.getByRole('button', { name: 'Check' })) })
    const res = document.querySelector('.pin-res')
    expect(res).toHaveTextContent('Delivers to New Delhi, Delhi')
    expect(res).toHaveTextContent('Estimated delivery: Mon, 14 Dec')
  })

  it('asks a signed-out shopper to sign in before writing a review', () => {
    h.loggedIn = false
    show()
    fireEvent.click(screen.getByRole('tab', { name: /Reviews/ }))
    fireEvent.click(screen.getByRole('button', { name: 'Write a review' }))
    expect(h.openAuth).toHaveBeenCalled()
  })

  it('posts a review once a star is chosen', async () => {
    show('/shop/p1?review=1')
    expect(screen.getByRole('tab', { name: /Reviews/ })).toHaveAttribute('aria-selected', 'true')
    await act(async () => { fireEvent.click(screen.getByRole('button', { name: 'Post review' })) })
    expect(screen.getByRole('alert')).toHaveTextContent('Please choose a star rating.')
    fireEvent.click(screen.getByRole('radio', { name: '4 stars' }))
    fireEvent.change(screen.getByLabelText(/Your review/), { target: { value: 'Lovely' } })
    await act(async () => { fireEvent.click(screen.getByRole('button', { name: 'Post review' })) })
    expect(h.submit).toHaveBeenCalledWith(expect.objectContaining({ rating: 4, body: 'Lovely' }))
    expect(screen.getByText('Thank you, your review is posted.')).toBeInTheDocument()
  })

  it('says so when the product does not exist', () => {
    show('/shop/nope')
    expect(screen.getByText('We couldn’t find that product')).toBeInTheDocument()
  })
})

describe('product helpers', () => {
  it('related: same category first, never the same listing', () => {
    const r = relatedProducts(h.products as any, h.products[0] as any)
    expect(r.map(p => p.id)).toEqual([3, 4])
  })
  it('only gemstones and rudraksha are called lab-certified', () => {
    expect(aplusFor(prod(1, { category: 'Ring', name: 'Silver Gemstone Ring' }) as any).certified).toBe(true)
    expect(aplusFor(prod(1, { category: 'Pendant', name: 'Baglamukhi Locket', subtitle: 'Gold · 9 g' }) as any).certified).toBe(false)
    expect(aplusFor(prod(1, { category: 'Rudraksha' }) as any).certified).toBe(true)
    expect(aplusFor(prod(1, { category: 'Idols' }) as any).certified).toBe(false)
  })
})
