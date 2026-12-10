import { fireEvent, render, screen } from '@testing-library/react'
import { MemoryRouter } from 'react-router'
import { describe, expect, it, vi } from 'vitest'

const h = vi.hoisted(() => ({ items: [] as any[], updateQty: vi.fn(), removeFromCart: vi.fn(), products: [] as any[] }))
vi.mock('@ishavya/shared-state', () => ({
  useCart: () => ({ items: h.items, subtotal: h.items.reduce((t: number, i: any) => t + i.product.price * i.qty, 0), updateQty: h.updateQty, removeFromCart: h.removeFromCart, cartReady: true, addToCart: vi.fn() }),
  useWishlist: () => ({ toggleWishlist: vi.fn(), isInWishlist: () => false }),
}))
vi.mock('@ishavya/shared-hooks/useProducts', async (orig) => ({ ...(await orig<any>()), useProducts: () => ({ products: h.products, loading: false }) }))
vi.mock('@/features/product/useProductEvents', () => ({ useProductEvents: () => vi.fn() }))

import { cartSavings, cartSuggestions } from './useCartPage'
import { CartPage } from '@/pages/CartPage'

const prod = (id: number, over: any = {}) => ({ id, slug: `p${id}`, name: `Product ${id}`, price: 500, original: 500, img: '/x.jpg', stock: 5, category: 'Yantra', reviews: 0, ...over })

describe('cart helpers', () => {
  it('adds up savings against listed prices only', () => {
    expect(cartSavings([{ product: prod(1, { original: 800 }), qty: 2 }, { product: prod(2), qty: 1 }] as any)).toBe(600)
  })
  it('suggests popular listings not already in the cart', () => {
    const products = [prod(1, { variantGroup: 'g' }), prod(2, { variantGroup: 'g' }), prod(3, { reviews: 9 }), prod(4, { stock: 0 }), prod(5)]
    expect(cartSuggestions(products as any, [{ product: products[0], qty: 1 }] as any).map(p => p.id)).toEqual([3, 5])
  })
})

describe('CartPage', () => {
  const show = () => render(<MemoryRouter><CartPage /></MemoryRouter>)
  it('shows the empty cart with a way back to the shop', () => {
    h.items = []
    show()
    expect(screen.getByText('Your cart is empty')).toBeInTheDocument()
    expect(screen.getByRole('link', { name: 'Visit the shop' })).toHaveAttribute('href', '/shop')
  })
  it('lists lines with totals, free shipping, and stops + at the stock', () => {
    h.items = [{ product: prod(1, { original: 600, stock: 2 }), qty: 2 }]
    show()
    expect(screen.getByLabelText('Order summary')).toHaveTextContent('Free')
    expect(screen.getByLabelText('Order summary')).toHaveTextContent('You save₹200')
    expect(screen.getByRole('button', { name: 'Increase Product 1' })).toBeDisabled()
    fireEvent.click(screen.getByRole('button', { name: 'Decrease Product 1' }))
    expect(h.updateQty).toHaveBeenCalledWith(1, -1)
    fireEvent.click(screen.getByRole('button', { name: 'Remove Product 1' }))
    expect(h.removeFromCart).toHaveBeenCalledWith(1)
    expect(screen.getByRole('link', { name: /Checkout/ })).toHaveAttribute('href', '/checkout/shipping')
  })
})
