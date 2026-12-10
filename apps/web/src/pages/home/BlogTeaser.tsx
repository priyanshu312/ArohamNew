// "Read before you wear": the latest three posts.
import { Link } from "react-router";
import { Reveal } from "@/components/site/Reveal";
import type { HomeModel } from "@/features/home";

export function BlogTeaser({ posts }: Pick<HomeModel, "posts">) {
  if (!posts.length) return null;
  return (
    <section className="sec" id="blog" style={{ paddingTop: "20px" }}>
      <div className="wrap">
        <Reveal className="sec-head">
          <div><h2>Read before you <em>wear</em></h2></div>
          <Link to="/blog" className="link">Visit the blog</Link>
        </Reveal>
        <div className="blog-grid">
          {posts.map((p, i) => (
            <Reveal as={Link} to={`/blog/${p.slug}`} className="post" key={p.slug} index={i}>
              <div className="ph"><img src={p.coverImage} alt="" loading="lazy" /></div>
              <span className="cat">{p.category}</span>
              <h4>{p.title}</h4>
              <span className="by">{p.author.name} · {p.readTime}</span>
            </Reveal>
          ))}
        </div>
      </div>
    </section>
  );
}
