// The agency page heading: breadcrumb, big serif title with an italic
// accent, and a one-line lede.
import type { ReactNode } from "react";
import { Link } from "react-router";

export interface PageHeroProps {
  /** Plain part of the title, then the italic accent: "Privacy " + "policy". */
  title: string;
  accent?: string;
  lede?: ReactNode;
  crumb: string;
  dark?: boolean;
  children?: ReactNode;
}

export function PageHero({ title, accent, lede, crumb, dark, children }: PageHeroProps) {
  return (
    <section className={dark ? "page-hero dark" : "page-hero"}>
      <div className="wrap">
        <nav className="crumbs" aria-label="Breadcrumb"><Link to="/">Home</Link><span>{crumb}</span></nav>
        <h1>{title}{accent && <em>{accent}</em>}</h1>
        {lede && <p className="lede">{lede}</p>}
        {children}
      </div>
    </section>
  );
}
