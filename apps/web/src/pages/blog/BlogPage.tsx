// The blog, from the agency's blog page: category chips, the latest post as a
// large feature, then the rest in a grid. Posts come from src/data/blogData.
import { Link } from "react-router";
import { useBlogIndex, minutes, type BlogPostWithAuthor } from "@/features/blog";
import { Reveal } from "@/components/site/Reveal";
import "@/styles/agency/pages/blog.css";
import { useSeo, STATIC_PAGES } from "@/seo";

export function BlogPage() {
  useSeo(STATIC_PAGES["/blog"]);
  const b = useBlogIndex();
  const f = b.featured;
  return (
    <div className="ish pg-blog">
      <section className="page-hero">
        <div className="wrap">
          <nav className="crumbs" aria-label="Breadcrumb"><Link to="/">Home</Link><span>Blog</span></nav>
          <div className="ph-row">
            <div>
              <h1>The Ishavya <em>Blog</em></h1>
              <p className="lede">Calm, practical writing on Vedic astrology, gemstones and ritual, by the astrologers you can talk to here.</p>
            </div>
            <div className="chips-row" role="group" aria-label="Blog categories">
              {b.categories.map(c => (
                <button key={c} type="button" className={c === b.category ? "chip active" : "chip"} aria-pressed={c === b.category} onClick={() => b.setCategory(c)}>{c}</button>
              ))}
            </div>
          </div>
        </div>
      </section>
      <div className="wrap">
        {f && (
          <Link to={`/blog/${f.slug}`} className="j-feature">
            <div className="ph"><img src={f.cardImage} alt="" /></div>
            <div>
              <span className="cat">{f.category} · Latest</span>
              <h2>{f.title}</h2>
              <p>{f.excerpt}</p>
              <div className="by">
                {f.author.avatar && <img src={f.author.avatar} alt="" />}
                <span><b style={{ color: "var(--ink)" }}>{f.author.name}</b><br />{f.date} · {minutes(f.readTime)} read</span>
              </div>
            </div>
          </Link>
        )}
        <div className="j-grid">
          {b.grid.map((p, i) => <PostCard key={p.slug} post={p} index={i} />)}
          {!b.grid.length && !f && <div className="empty" style={{ gridColumn: "1/-1" }}>No articles here yet.</div>}
        </div>
      </div>
    </div>
  );
}

export function PostCard({ post: p, index = 0 }: { post: BlogPostWithAuthor; index?: number }) {
  return (
    <Reveal as={Link} to={`/blog/${p.slug}`} className="post" index={index}>
      <div className="ph"><img src={p.cardImage} alt="" loading="lazy" /></div>
      <span className="cat">{p.category}</span>
      <h4>{p.title}</h4>
      <span className="by">{p.author.name} · {minutes(p.readTime)} read</span>
    </Reveal>
  );
}
