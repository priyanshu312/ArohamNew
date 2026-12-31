import { fireEvent, render, screen, within } from '@testing-library/react'
import { MemoryRouter, Route, Routes, useLocation } from 'react-router'
import { describe, expect, it, vi } from 'vitest'

const h = vi.hoisted(() => ({ products: [] as any[], loading: false }))
vi.mock('@ishavya/shared-hooks/useProducts', async (orig) => ({
  ...(await orig<any>()),
  useProducts: () => ({ products: h.products, loading: h.loading }),
}))
vi.mock('@ishavya/shared-state', () => ({ useCart: () => ({ addToCart: vi.fn() }), useWishlist: () => ({ toggleWishlist: vi.fn(), isInWishlist: () => false }) }))
vi.mock('@ishavya/shared-auth', () => ({ useAuth: () => ({ isLoggedIn: false, user: null }) }))
vi.mock('@/features/product', () => ({ useProductEvents: () => vi.fn() }))

import { ShopPage } from './ShopPage'

const item = (id: number, over: any = {}) => ({
  id, slug: `p${id}`, name: `Product ${id}`, price: 500, original: 500, img: `/${id}.jpg`, stock: 5,
  category: 'Yantra', purpose: 'Wealth', rating: 0, reviews: 0, ...over,
})
const catalogue = () => [
  item(1, { name: 'Shree Yantra', price: 2500, rating: 4.8, reviews: 12 }),
  item(2, { name: 'Panchmukhi Rudraksha', category: 'Rudraksha', purpose: 'Peace', price: 300 }),
  item(3, { name: 'Neelam Ring', category: 'Ring', purpose: 'Career', price: 30000 }),
  ...Array.from({ length: 6 }, (_, i) => item(10 + i, { name: `Vastu ${i}`, category: 'Vastu' })),
]

function Url() { const l = useLocation(); return <output data-testid="url">{l.search}</output> }
const show = (url = '/shop') => render(
  <MemoryRouter initialEntries={[url]}>
    <Routes><Route path="/shop" element={<><ShopPage /><Url /></>} /></Routes>
  </MemoryRouter>,
)
const url = () => screen.getByTestId('url').textContent
const cards = () => document.querySelectorAll('.product').length

describe('ShopPage (agency layout)', () => {
  it('lists every product with real review counts, and the ask-an-astrologer card after six', () => {
    h.products = catalogue()
    show()
    expect(screen.getByRole('heading', { level: 1 })).toHaveTextContent('Shop gemstones, rudraksha and yantras')
    expect(cards()).toBe(9)
    expect(screen.getByText('★').parentElement).toHaveTextContent('4.8 · 12 reviews')
    expect(document.querySelectorAll('.p-rating')).toHaveLength(1)
    expect(screen.getByRole('link', { name: /Ask an astrologer/ })).toHaveAttribute('href', '/consult')
    expect(screen.getByText('Free shipping on every order')).toBeInTheDocument()
  })

  it('a category tile filters the list and the URL; pressing it again clears it', () => {
    h.products = catalogue()
    show()
    // The tiles, not the phone bar's chips (no CSS here, so both are in the tree).
    const tile = within(document.querySelector('.cat-tiles') as HTMLElement).getByRole('button', { name: /Yantras/ })
    fireEvent.click(tile)
    expect(cards()).toBe(1)
    expect(url()).toBe('?category=Yantra')
    expect(screen.getByRole('heading', { level: 1 })).toHaveTextContent('Yantras')
    fireEvent.click(tile)
    expect(cards()).toBe(9)
    expect(url()).toBe('')
  })

  it('price, purpose and search combine, and each shows as a removable pill', () => {
    h.products = catalogue()
    show()
    const filters = screen.getByRole('complementary', { name: 'Filters' })
    fireEvent.click(within(filters).getByLabelText('Under ₹1,000'))
    expect(cards()).toBe(7)
    fireEvent.click(within(filters).getByLabelText('Peace'))
    expect(cards()).toBe(1)
    expect(url()).toContain('price=u1')
    fireEvent.click(screen.getByRole('button', { name: 'Remove filter Peace' }))
    expect(cards()).toBe(7)
    const hero = document.querySelector('.page-hero') as HTMLElement
    fireEvent.change(within(hero).getByRole('searchbox', { name: 'Search the shop' }), { target: { value: 'vastu 3' } })
    expect(cards()).toBe(1)
    expect(url()).toContain('q=vastu+3')
  })

  it('phone bar: its search, chips and sort drive the same filters', () => {
    h.products = catalogue()
    show()
    const bar = document.querySelector('.mf') as HTMLElement
    fireEvent.click(within(bar).getByRole('button', { name: 'Search' }))
    const field = within(bar).getByRole('searchbox', { name: 'Search the shop' })
    fireEvent.change(field, { target: { value: 'vastu 3' } })
    expect(cards()).toBe(1)
    // Closing the field clears the search.
    fireEvent.click(within(bar).getByRole('button', { name: 'Search' }))
    expect(cards()).toBe(9)
    fireEvent.click(within(screen.getByRole('group', { name: 'Categories' })).getByRole('button', { name: 'Yantras' }))
    expect(url()).toBe('?category=Yantra')
    const filters = screen.getByRole('complementary', { name: 'Filters' })
    fireEvent.click(within(filters).getByLabelText('Price: low to high'))
    expect(url()).toContain('sort=price-asc')
    expect(within(bar).getByRole('button', { name: /Filter/ })).toHaveClass('on')
  })

  it('reads filters and sort from the URL, and sorting updates it', () => {
    h.products = catalogue()
    show('/shop?category=Yantra&sort=price-asc')
    const sort = screen.getByRole('combobox', { name: 'Sort by' })
    expect(sort).toHaveValue('price-asc')
    fireEvent.change(sort, { target: { value: 'rating' } })
    expect(url()).toContain('sort=rating')
    expect(url()).toContain('category=Yantra')
  })

  it('says when nothing matches and offers to clear the filters', () => {
    h.products = catalogue()
    show('/shop?q=zzz')
    expect(screen.getByText('Nothing matches these filters')).toBeInTheDocument()
    fireEvent.click(screen.getByRole('button', { name: 'Clear filters' }))
    expect(cards()).toBe(9)
  })

  it('shows a loading state before the catalogue arrives', () => {
    h.products = []
    h.loading = true
    show()
    expect(screen.getByText('Loading the shop…')).toBeInTheDocument()
    h.loading = false
  })
})
