// One blog post, from the agency's article page: header, cover, text, share
// buttons, an author card (the linked astrologer, with "Book a slot"), the
// post's recommended product, and three more posts.
import { useState } from "react";
import { Link, useParams } from "react-router";
import { useArticle, minutes } from "@/features/blog";
import { inr } from "@/components/site/format";
import { NotFoundPage } from "@/pages/NotFoundPage";
import { PostCard } from "./BlogPage";
import "@/styles/agency/pages/article.css";
import { useSeo, articleMeta } from "@/seo";

export function ArticlePage() {
  const { slug } = useParams();
  const { post: p, astrologer: a, more } = useArticle(slug);
  const [copied, setCopied] = useState(false);
  useSeo(p ? articleMeta(p, a?.name) : null);
  if (!p) return <NotFoundPage />;

  const url = typeof window !== "undefined" ? window.location.href : "";
  const copy = async () => {
    try { await navigator.clipboard?.writeText(url); setCopied(true); } catch { /* clipboard blocked: nothing to do */ }
  };
  const rec = p.recommendedProduct;

  return (
    <div className="ish pg-article">
      <div className="wrap">
        <nav className="crumbs" aria-label="Breadcrumb" style={{ paddingTop: 36 }}>
          <Link to="/">Home</Link><Link to="/blog"><span>Blog</span></Link><span>{p.category}</span>
        </nav>
        <header className="art-head">
          <span className="cat">{p.category}</span>
          <h1>{p.title}</h1>
          <p className="dek">{p.excerpt}</p>
          <div className="art-by">
            {p.author.avatar && <img src={p.author.avatar} alt="" />}
            <span><b style={{ color: "var(--ink)" }}>{p.author.name}</b><br />{p.date} · {minutes(p.readTime)} read</span>
          </div>
        </header>
        <div className="art-img"><img src={p.coverImage} alt="" /></div>
        <div className="art">
          <article>
            {/* Our own static article HTML from src/data/blogData.ts, never user input. */}
            <div className="prose" dangerouslySetInnerHTML={{ __html: p.bodyHtml }} />
            <div className="share">
              Share:{" "}
              <a className="chip" href={`https://wa.me/?text=${encodeURIComponent(`${p.title} ${url}`)}`} target="_blank" rel="noopener noreferrer">WhatsApp</a>
              <button type="button" className="chip" onClick={copy}>{copied ? "Link copied" : "Copy link"}</button>
            </div>
            <p className="muted" style={{ fontSize: 13, marginTop: 20 }}>
              Astrology offers guidance, not certainty. Please don't stop medical, legal or financial advice because of a reading.{" "}
              <Link to="/disclaimer" style={{ textDecoration: "underline" }}>Disclaimer</Link>
            </p>
          </article>
          <aside className="author-card">
            {a ? (
              <div className="card">
                <span className="card-title">Written by</span>
                <div className="who">
                  {a.avatar && <img src={a.avatar} alt="" />}
                  <div>
                    <b>{a.name}</b>
                    <span className="muted" style={{ fontSize: 13.5 }}>
                      {[a.experience, a.rating ? `${a.rating.toFixed(1)}★` : "", a.languages.join(", ")].filter(Boolean).join(" · ")}
                    </span>
                  </div>
                </div>
                {a.bio && <p style={{ fontSize: 14.5, color: "var(--ink-2)", margin: "14px 0 18px" }}>{a.bio.split(". ")[0].replace(/\.$/, "")}.</p>}
                <Link to={`/consult?book=${a.id}`} className="btn btn-primary btn-block btn-sm">Book a slot with {a.name.split(" ")[0]}</Link>
              </div>
            ) : (
              <div className="card">
                <span className="card-title">Have a question?</span>
                <p style={{ fontSize: 14.5, color: "var(--ink-2)", marginBottom: 16 }}>Book a 30-minute consultation with one of our verified astrologers.</p>
                <Link to="/consult" className="btn btn-primary btn-block btn-sm">Book a consultation</Link>
              </div>
            )}
            {rec && (
              <div className="card">
                <span className="card-title">Related on Ishavya</span>
                <Link to={`/shop/${rec.slug}`} className="mini-line" style={{ borderTop: "1px dashed var(--line-strong)" }}>
                  <img src={rec.image} alt="" />
                  <div><b>{rec.title}</b><small>{inr(rec.price)}</small></div>
                  <span style={{ color: "var(--saffron-dark)" }}>→</span>
                </Link>
              </div>
            )}
          </aside>
        </div>
      </div>
      {more.length > 0 && (
        <section className="section-gap" style={{ background: "var(--peach)" }}>
          <div className="wrap">
            <div className="sec-head" style={{ marginBottom: 30 }}>
              <h2 className="sec-title" style={{ margin: 0 }}>Keep <em>reading</em></h2>
              <Link to="/blog" className="link">Visit the blog</Link>
            </div>
            <div className="blog-grid">{more.map((m, i) => <PostCard key={m.slug} post={m} index={i} />)}</div>
          </div>
        </section>
      )}
    </div>
  );
}
