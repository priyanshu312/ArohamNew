// Blog posts with their author: the linked astrologer's current name and
// photo when the post has one, otherwise the author written in the post.
import { useQuery } from "@tanstack/react-query";
import { BLOG_POSTS, type BlogPost } from "@/data/blogData";
import { useAstrologers, type Astrologer } from "@/features/consult";
import { listBlogAuthors } from "./api";

export type BlogAuthor = BlogPost["author"] & { astrologerId?: string };
export type BlogPostWithAuthor = Omit<BlogPost, "author"> & { author: BlogAuthor };

export function withAuthor(post: BlogPost, authorIds: Record<string, string>, astrologers: Astrologer[]): BlogPostWithAuthor {
  const astro = astrologers.find(a => a.id === authorIds[post.slug]);
  if (!astro) return post;
  return {
    ...post,
    author: { name: astro.name, role: astro.title, avatar: astro.avatar, astrologerId: astro.id },
  };
}

export function useBlogPosts() {
  const { astrologers } = useAstrologers();
  const authors = useQuery({ queryKey: ["blog-authors"], queryFn: listBlogAuthors, staleTime: 5 * 60_000 });
  const ids = authors.data ?? {};
  return { posts: BLOG_POSTS.map(p => withAuthor(p, ids, astrologers)) };
}
