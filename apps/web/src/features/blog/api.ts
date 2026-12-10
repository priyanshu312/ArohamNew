// Who wrote each blog post. Posts live in src/data/blogData.ts; the
// post → astrologer link lives in the database (blog_post_authors), so an
// author can be changed there without a deploy.
import { supabase } from "@ishavya/shared-services";

/** post slug → astrologer id */
export async function listBlogAuthors(): Promise<Record<string, string>> {
  const { data, error } = await supabase.from("blog_post_authors").select("post_slug, astrologer_id");
  if (error) throw error;
  return Object.fromEntries((data || []).filter(r => r.astrologer_id).map(r => [r.post_slug, r.astrologer_id]));
}
