// A block that fades up when scrolled into view (the agency's .rv).
import type { CSSProperties, ElementType, ReactNode } from "react";
import { useReveal } from "./useReveal";

export function Reveal({ as: Tag = "div", className = "", style, index, children, ...rest }: {
  as?: ElementType; className?: string; style?: CSSProperties; index?: number; children?: ReactNode; [attr: string]: unknown;
}) {
  const r = useReveal(index);
  return <Tag ref={r.ref} className={`${className} ${r.className}`.trim()} style={{ ...r.style, ...style }} {...rest}>{children}</Tag>;
}
