import { describe, expect, it } from 'vitest'
import { BLOG_POSTS } from '@/data/blogData'
import { withAuthor } from './useBlogPosts'

const astro: any = { id: 'a1', name: 'Manish Dhiman', title: 'Vedic Astrologer', avatar: '/m.jpg' }

describe('blog authors', () => {
  it("shows the linked astrologer's current details", () => {
    const post = BLOG_POSTS[0]
    expect(withAuthor(post, { [post.slug]: 'a1' }, [astro]).author)
      .toEqual({ name: 'Manish Dhiman', role: 'Vedic Astrologer', avatar: '/m.jpg', astrologerId: 'a1' })
  })
  it("keeps the post's own author when unlinked or the astrologer isn't listed", () => {
    const post = BLOG_POSTS[0]
    expect(withAuthor(post, {}, [astro]).author).toEqual(post.author)
    expect(withAuthor(post, { [post.slug]: 'gone' }, [astro]).author).toEqual(post.author)
  })
  it('has unique slugs (the database links posts by slug)', () => {
    expect(new Set(BLOG_POSTS.map(p => p.slug)).size).toBe(BLOG_POSTS.length)
  })
})
