import { describe, expect, it } from 'vitest'
import { isEmpty, searchSite } from './searchSite'

const product = (over: any = {}) => ({ id: 1, slug: 'five-mukhi', name: '5 Mukhi Rudraksha', subtitle: 'Nepal bead', category: 'Rudraksha', price: 1499, original: 1999, img: '/p.jpg', ...over })
const astro = (over: any = {}) => ({ id: 'a1', name: 'Manish Dhiman', title: 'Vedic', experience: '12+ Years Exp', rating: 5, consultations: 0, specialties: ['Career', 'Marriage'], languages: ['Hindi'], avatar: '/a.jpg', status: 'online', pricePerMin: 20, ...over })
const post = (over: any = {}) => ({ slug: 'shani-guide', title: 'Shani and you', category: 'Vedic Astrology', readTime: '5 min read', coverImage: '/b.jpg', ...over })
const data = { products: [product(), product({ id: 2, slug: 'neelam', name: 'Blue Sapphire', category: 'Gemstone', description: ['For Shani'] })], astrologers: [astro() as any], posts: [post()] }

describe('searchSite', () => {
  it('waits for at least two letters', () => {
    expect(searchSite('', data)).toBeNull()
    expect(searchSite(' r ', data)).toBeNull()
  })

  it('finds products by name, category and description, linking to the product', () => {
    const r = searchSite('rudra', data)!
    expect(r.products).toEqual([{ href: '/shop/five-mukhi', title: '5 Mukhi Rudraksha', detail: 'Rudraksha · Nepal bead', image: '/p.jpg', price: 1499 }])
    expect(searchSite('shani', data)!.products.map(p => p.href)).toEqual(['/shop/neelam'])
  })

  it('finds astrologers by specialty and posts by title, case-insensitively', () => {
    const r = searchSite('MARRIAGE', data)!
    expect(r.astrologers).toMatchObject([{ href: '/consult', title: 'Manish Dhiman', round: true }])
    expect(searchSite('shani', data)!.posts).toMatchObject([{ href: '/blog/shani-guide', detail: 'Vedic Astrology · 5 min read' }])
  })

  it('reports when nothing matches', () => {
    expect(isEmpty(searchSite('zzz', data)!)).toBe(true)
    expect(isEmpty(searchSite('rudra', data)!)).toBe(false)
  })
})
