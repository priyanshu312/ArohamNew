import { act, renderHook } from '@testing-library/react'
import { describe, expect, it, vi } from 'vitest'

vi.mock('@/features/consult', () => ({
  useAstrologers: () => ({ astrologers: [{ id: 'm1', name: 'Manish Dhiman', title: 'Acharya', avatar: 'm.jpg', experience: '12 yrs', rating: 5, languages: ['Hindi'] }] }),
}))
vi.mock('@/features/blog/api', () => ({ listBlogAuthors: async () => ({}) }))
vi.mock('@tanstack/react-query', () => ({ useQuery: () => ({ data: { 'nepal-origin-5-mukhi-rudraksha-bead-guide': 'm1' } }) }))

import { useArticle, useBlogIndex, minutes, ALL } from '@/features/blog'
import { BLOG_POSTS } from '@/data/blogData'

describe('blog hooks', () => {
  it('features the latest post and filters by category', () => {
    const r = renderHook(() => useBlogIndex()).result
    expect(r.current.category).toBe(ALL)
    expect(r.current.featured?.slug).toBe(BLOG_POSTS[0].slug)
    expect(r.current.grid).toHaveLength(BLOG_POSTS.length - 1)
    const other = BLOG_POSTS.find(p => p.category !== BLOG_POSTS[0].category)!
    act(() => r.current.setCategory(other.category))
    expect(r.current.featured).toBeNull()
    expect(r.current.grid.every(p => p.category === other.category)).toBe(true)
  })

  it('finds an article with its linked astrologer and three more posts', () => {
    const r = renderHook(() => useArticle('nepal-origin-5-mukhi-rudraksha-bead-guide')).result
    expect(r.current.post?.author.name).toBe('Manish Dhiman')
    expect(r.current.astrologer?.id).toBe('m1')
    expect(r.current.more).toHaveLength(3)
    expect(r.current.more.some(p => p.slug === 'nepal-origin-5-mukhi-rudraksha-bead-guide')).toBe(false)
  })

  it('returns no post for an unknown slug', () => {
    expect(renderHook(() => useArticle('nope')).result.current.post).toBeNull()
  })

  it('shortens read time', () => {
    expect(minutes('6 min read')).toBe('6 min')
  })
})
