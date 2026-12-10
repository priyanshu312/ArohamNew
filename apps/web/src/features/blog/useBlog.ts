// The blog index (category chips, a featured post and the grid) and a single
// article (with its author and "keep reading"). Built on useBlogPosts, so an
// author linked to an astrologer always shows that astrologer's current details.
import { useState } from "react";
import { useAstrologers } from "@/features/consult";
import { useBlogPosts, type BlogPostWithAuthor } from "./useBlogPosts";

export const ALL = "All";
export const minutes = (readTime: string) => readTime.replace(/\s*read$/i, "");

export function useBlogIndex() {
  const { posts } = useBlogPosts();
  const [category, setCategory] = useState(ALL);
  const categories = [ALL, ...new Set(posts.map(p => p.category))];
  const [featured, ...rest] = posts;
  const inCategory = (p: BlogPostWithAuthor) => category === ALL || p.category === category;
  return {
    categories,
    category,
    setCategory,
    featured: featured && inCategory(featured) ? featured : null,
    grid: rest.filter(inCategory),
  };
}

export function useArticle(slug: string | undefined) {
  const { posts } = useBlogPosts();
  const { astrologers } = useAstrologers();
  const post = posts.find(p => p.slug === slug) ?? null;
  const astrologer = post?.author.astrologerId ? astrologers.find(a => a.id === post.author.astrologerId) ?? null : null;
  const more = posts.filter(p => p.slug !== slug).slice(0, 3);
  return { post, astrologer, more };
}
