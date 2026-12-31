// Thin maroon strip above the header.
import { FEATURE_I18N } from "@/config/features";

export const ANNOUNCEMENTS = [
  "Talk to a verified astrologer for 30 minutes",
  "Lab-certified gemstones",
  "Free delivery across India",
];

export function AnnounceBar({ items = ANNOUNCEMENTS }: { items?: string[] }) {
  return (
    <div className="announce">
      <div className="wrap">
        <div className="items">{items.map(t => <span key={t}>{t}</span>)}</div>
        {FEATURE_I18N && (
          <div className="lang" role="group" aria-label="Language">
            <b aria-current="true">English</b><i></i><span lang="hi">हिंदी</span>
          </div>
        )}
      </div>
    </div>
  );
}
