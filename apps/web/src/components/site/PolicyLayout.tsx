// The agency policy page: heading, a side list of every policy, the
// "last updated" line, an optional highlighted summary, and the text.
import type { ReactNode } from "react";
import { NavLink } from "react-router";
import { PageHero } from "./PageHero";

export const POLICIES = [
  { to: "/terms", label: "Terms of use" },
  { to: "/privacy", label: "Privacy policy" },
  { to: "/returns", label: "Refunds & cancellation" },
  { to: "/shipping", label: "Shipping & delivery" },
  { to: "/disclaimer", label: "Disclaimer" },
];

export interface PolicyLayoutProps {
  title: string;
  accent?: string;
  lede?: string;
  crumb: string;
  updated: string;
  callout?: ReactNode;
  children: ReactNode;
}

export function PolicyLayout({ title, accent, lede, crumb, updated, callout, children }: PolicyLayoutProps) {
  return (
    <div className="ish">
      <PageHero title={title} accent={accent} lede={lede} crumb={crumb} />
      <div className="wrap">
        <div className="legal">
          <nav className="legal-nav" aria-label="Policies">
            <h6>Policies</h6>
            {POLICIES.map(p => <NavLink key={p.to} to={p.to} className={({ isActive }) => (isActive ? "on" : undefined)}>{p.label}</NavLink>)}
          </nav>
          <div>
            <p className="updated">Last updated {updated}</p>
            {callout && <div className="callout">{callout}</div>}
            <div className="prose">{children}</div>
          </div>
        </div>
      </div>
    </div>
  );
}
