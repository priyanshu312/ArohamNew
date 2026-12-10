// Questions as the agency's accordion (native <details>, so it works without JS).
import { Link } from "react-router";
import type { Faq } from "@/features/support";

export function FaqList({ items }: { items: Faq[] }) {
  return (
    <div className="acc">
      {items.map((f, i) => (
        <details key={f.q} open={i === 0}>
          <summary>{f.q}</summary>
          <div>{f.a}{f.link && <> <Link className="link" to={f.link.to}>{f.link.label}</Link></>}</div>
        </details>
      ))}
    </div>
  );
}
