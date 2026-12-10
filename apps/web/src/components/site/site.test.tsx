import { fireEvent, render, screen, within } from '@testing-library/react'
import { MemoryRouter } from 'react-router'
import { QueryClientProvider } from '@tanstack/react-query'
import userEvent from '@testing-library/user-event'
import { http, HttpResponse } from 'msw'
import { server } from '../../../test/msw/server'
import { createTestQueryClient } from '../../../test/utils/renderWithQuery'
import { beforeEach, describe, expect, it, vi } from 'vitest'

const h = vi.hoisted(() => ({
  cart: { cartCount: 0, openCart: vi.fn(), toast: null as string | null },
  wishlist: [] as any[],
  account: { kind: 'signIn', label: 'Sign in', signIn: vi.fn() } as any,
}))
vi.mock('@ishavya/shared-state', () => ({ useCart: () => h.cart, useWishlist: () => ({ wishlist: h.wishlist }) }))
vi.mock('@/features/auth', () => ({ useAccountLink: () => h.account }))
vi.mock('@/features/search', () => ({
  useSiteSearch: () => ({ query: '', setQuery: vi.fn(), results: null, nothingFound: false, suggestions: ['Rudraksha'] }),
}))

import { SiteHeader } from './SiteHeader'
import { SiteFooter } from './SiteFooter'
import { SiteToast } from './SiteToast'
import { AnnounceBar } from './AnnounceBar'

// The favourites icon (the mobile menu has a text link with the same name).
const favIcon = () => screen.getAllByRole('link', { name: 'Favourites' }).find(a => a.classList.contains('icon-btn'))!

const inRouter = (ui: React.ReactNode, path = '/') => render(<QueryClientProvider client={createTestQueryClient()}><MemoryRouter initialEntries={[path]}>{ui}</MemoryRouter></QueryClientProvider>)

beforeEach(() => {
  h.cart = { cartCount: 0, openCart: vi.fn(), toast: null }
  h.wishlist = []
  h.account = { kind: 'signIn', label: 'Sign in', signIn: vi.fn() }
})

describe('SiteHeader', () => {
  it('links the launch menu and hides puja and wallet', () => {
    inRouter(<SiteHeader />)
    const menu = screen.getByRole('navigation', { name: 'Main' })
    expect(within(menu).getByRole('link', { name: 'Consult' })).toHaveAttribute('href', '/consult')
    expect(within(menu).getByRole('link', { name: 'Sacred Shop' })).toHaveAttribute('href', '/shop')
    expect(within(menu).getByRole('link', { name: 'Blog' })).toHaveAttribute('href', '/blog')
    expect(screen.queryByText(/Book a Puja/)).toBeNull()
    expect(screen.queryByText(/Recharge/)).toBeNull()
  })

  it('marks the current section', () => {
    inRouter(<SiteHeader />, '/shop')
    expect(screen.getByRole('link', { name: 'Sacred Shop' })).toHaveClass('on')
  })

  it('shows cart and favourite counts and opens the cart', () => {
    h.cart.cartCount = 3
    h.wishlist = [{}, {}]
    inRouter(<SiteHeader />)
    // The drawer is off: the cart icon is a link to the /cart page.
    const cart = screen.getByRole('link', { name: 'Open cart' })
    expect(cart).toHaveTextContent('3')
    expect(cart).toHaveAttribute('href', '/cart')
    expect(favIcon()).toHaveTextContent('2')
  })

  it('hides the favourites badge when empty', () => {
    inRouter(<SiteHeader />)
    expect(favIcon().querySelector('.fav-count')).not.toBeVisible()
  })

  it('asks a signed-out visitor to sign in, and links a signed-in one to their account', () => {
    inRouter(<SiteHeader />)
    fireEvent.click(screen.getByRole('button', { name: 'Sign in' }))
    expect(h.account.signIn).toHaveBeenCalled()
    h.account = { kind: 'link', to: '/profile', label: 'My account', signIn: vi.fn() }
    inRouter(<SiteHeader />)
    expect(screen.getAllByRole('link', { name: 'My account' })[0]).toHaveAttribute('href', '/profile')
  })

  it('opens the mobile menu and the search overlay', () => {
    inRouter(<SiteHeader />)
    const burger = screen.getByRole('button', { name: 'Menu' })
    fireEvent.click(burger)
    expect(burger).toHaveAttribute('aria-expanded', 'true')
    expect(document.querySelector('header.site')).toHaveClass('open')

    fireEvent.click(screen.getByRole('button', { name: 'Search' }))
    const dialog = screen.getByRole('dialog', { name: 'Search Ishavya' })
    expect(within(dialog).getByRole('button', { name: 'Rudraksha' })).toBeInTheDocument()
    fireEvent.keyDown(window, { key: 'Escape' })
    expect(screen.queryByRole('dialog')).toBeNull()
  })
})

describe('SiteFooter', () => {
  it('links only to pages that exist at launch', () => {
    inRouter(<SiteFooter />)
    const hrefs = screen.getAllByRole('link').map(a => a.getAttribute('href'))
    expect(hrefs).toEqual(expect.arrayContaining(['/consult', '/shop?category=Rudraksha', '/profile?tab=orders', '/returns', '/terms', '/privacy', '/disclaimer']))
    expect(hrefs.some(h => /pujas|kits|wallet/.test(h || ''))).toBe(false)
  })

  it('saves a newsletter email through the backend and confirms it', async () => {
    let body: any = null
    server.use(http.post('*/api/subscribers', async ({ request }) => { body = await request.json(); return HttpResponse.json({ success: true }) }))
    inRouter(<SiteFooter />)
    const input = screen.getByRole('textbox', { name: 'Email' })
    await userEvent.type(input, 'not-an-email')
    await userEvent.click(screen.getByRole('button', { name: 'Subscribe →' }))
    expect(screen.getByRole('alert')).toHaveTextContent('valid email')
    await userEvent.clear(input)
    await userEvent.type(input, 'asha@example.com')
    await userEvent.click(screen.getByRole('button', { name: 'Subscribe →' }))
    expect(await screen.findByRole('button', { name: 'Subscribed ✓' })).toBeInTheDocument()
    expect(body).toEqual({ email: 'asha@example.com' })
  })
})

describe('SiteToast and AnnounceBar', () => {
  it('names the product added and offers the cart', () => {
    h.cart.toast = 'Blue Sapphire'
    inRouter(<SiteToast />)
    const toast = screen.getByRole('status')
    expect(toast).toHaveClass('show')
    expect(toast).toHaveTextContent('Blue Sapphire added to your cart.')
    expect(within(toast).getByRole('link', { name: 'View cart →' })).toHaveAttribute('href', '/cart')
  })

  it('announces slot booking and free shipping', () => {
    render(<AnnounceBar />)
    expect(screen.getByText('Book a 30-minute consultation with a verified astrologer')).toBeInTheDocument()
    expect(screen.getByText('Free shipping on every order')).toBeInTheDocument()
  })
})
