// Renders overlays (search, toast, modals) at the end of <body>, inside the
// agency style scope. Fixed-position overlays must not sit inside the header:
// its backdrop-filter would make them position against the header instead.
import type { ReactNode } from "react";
import { createPortal } from "react-dom";

export function IshPortal({ children }: { children: ReactNode }) {
  return createPortal(<div className="ish ish-layer">{children}</div>, document.body);
}
