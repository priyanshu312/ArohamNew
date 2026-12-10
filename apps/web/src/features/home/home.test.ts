import { describe, expect, it, vi } from 'vitest'
vi.mock('@/config/features', () => ({ FEATURE_PUJA: false, FEATURE_KITS: false }))
import { matchConcern, topAstrologers } from './concerns'
import { buildRails, lowestPrice } from './rails'
import { bySpecialty, specialtyChips } from './astrologerChips'
import { shopScore, toReviewCards } from './reviews'
import { buildReels } from './reels'

let n = 0
const p = (over: any = {}) => ({ id: ++n, slug: `p${n}`, name: `P${n}`, subtitle: '', price: 500, original: 500, img: '', rating: 4, reviews: 0, stock: 5, ...over })
const a = (over: any = {}) => ({ id: `a${++n}`, name: 'A', title: '', experience: '5+ Years Exp', rating: 5, consultations: 0, specialties: ['Vedic Kundali'], languages: [], avatar: '', status: 'offline', pricePerMin: 20, ...over })

describe('matchConcern', () => {
  it('suggests the best in-stock product for the concern and links its shop filter', () => {
    const wealth = p({ purpose: 'Wealth, Peace', rating: 4.9, reviews: 10 })
    const r = matchConcern('money', { products: [p({ purpose: 'Health' }), p({ purpose: 'Wealth', stock: 0 }), wealth], astrologers: [] })
    expect(r.product).toBe(wealth)
    expect(r.products[0]).toBe(wealth)
    expect(r.shopHref).toBe('/shop?purposes=Wealth')
  })
  it('prefers a whole category where the concern names one', () => {
    const vastu = p({ category: 'Vastu', purpose: 'Protection' })
    const r = matchConcern('home', { products: [p({ purpose: 'Home Harmony', rating: 5 }), vastu], astrologers: [] })
    expect(r.product).toBe(vastu)
    expect(r.shopHref).toBe('/shop?categories=Vastu')
  })
  it('has no product when nothing fits, and falls back to the first concern for unknown ids', () => {
    expect(matchConcern('career', { products: [p({ purpose: 'Wealth' })], astrologers: [] }).product).toBeNull()
    expect(matchConcern('nope', { products: [], astrologers: [] }).concern.id).toBe('career')
  })
  it('suggests online astrologers first, then by rating', () => {
    const list = [a({ name: 'off', rating: 5 }), a({ name: 'on-low', status: 'online', rating: 4 }), a({ name: 'on-high', status: 'online', rating: 5 })] as any
    expect(topAstrologers(list, 2).map((x: any) => x.name)).toEqual(['on-high', 'on-low'])
  })
})

describe('buildRails', () => {
  it('keeps rows with at least three products and leaves out sold-out ones', () => {
    const L = [p({ category: 'Gemstone' }), p({ category: 'Gemstone' }), p({ category: 'Gemstone', stock: 0 }), p({ price: 900 }), p({ price: 2000 })]
    const ids = buildRails(L as any).map(r => r.id)
    expect(ids).toContain('trending')
    expect(ids).toContain('under-1000')
    expect(ids).not.toContain('gemstones') // two in stock
    expect(ids).not.toContain('value') // nothing discounted
  })
  it('ranks the value row by discount', () => {
    const L = [p({ price: 900, original: 1000 }), p({ price: 500, original: 1000 }), p({ price: 700, original: 1000 })]
    expect(buildRails(L as any).find(r => r.id === 'value')!.products.map(x => x.price)).toEqual([500, 700, 900])
  })
  it('finds the lowest price', () => {
    expect(lowestPrice([p({ price: 900 }), p({ price: 450 }), p({ price: 0 })] as any)).toBe(450)
    expect(lowestPrice([])).toBeNull()
  })
})

describe('astrologer chips', () => {
  it('lists the most common specialties and filters by them', () => {
    const list = [a({ specialties: ['Vedic Kundali', 'Tarot'] }), a({ specialties: ['Vedic Kundali'] }), a({}), a({}), a({})] as any
    expect(specialtyChips(list)).toEqual(['All', 'Vedic Kundali', 'Tarot'])
    expect(bySpecialty(list, 'Tarot')).toHaveLength(1)
    expect(bySpecialty(list, 'All')).toHaveLength(4)
  })
})

describe('reviews', () => {
  it('averages product ratings weighted by review count, or nothing without reviews', () => {
    expect(shopScore([p({ rating: 5, reviews: 3 }), p({ rating: 4, reviews: 1 }), p({ rating: 1, reviews: 0 })] as any)).toEqual({ average: 4.8, count: 4 })
    expect(shopScore([p({})] as any)).toBeNull()
  })
  it('turns reviews into cards', () => {
    const cards = toReviewCards([{ id: 'r1', rating: 4.6, title: 'Lovely', body: 'Arrived fast', name: 'Asha', verified: true, productName: 'Neelam', productSlug: 'neelam' } as any])
    expect(cards[0]).toEqual({ id: 'r1', stars: 5, text: 'Lovely. Arrived fast', product: 'Neelam', productHref: '/shop/neelam', name: 'Asha', verified: true, city: '', photo: '' })
  })
})

describe('buildReels', () => {
  it('shows all six reels and links each to a real product', () => {
    const rud = p({ category: 'Rudraksha', reviews: 3 })
    const reels = buildReels([rud, p({ category: 'Gemstone' }), p({ purpose: 'Wealth' })] as any)
    expect(reels.map(r => r.id)).toEqual(['r1', 'r2', 'r3', 'r4', 'r5', 'r6'])
    expect(reels[0].product).toBe(rud)
  })
})
