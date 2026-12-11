import { PolicyLayout } from "@/components/site/PolicyLayout";
import { useSeo, STATIC_PAGES } from "@/seo";

// The agency's disclaimer, as they wrote it.
export function DisclaimerPage() {
  useSeo(STATIC_PAGES["/disclaimer"]);
  return (
    <PolicyLayout
      title=""
      accent="Disclaimer"
      crumb="Disclaimer"
      lede="Please read this before you consult or buy."
      updated="5 December 2026"
      callout="Astrology offers guidance and perspective, not guaranteed outcomes. It is not a substitute for medical, legal, financial or psychological advice."
    >
      <h2>1. Nature of readings</h2>
      <p>Consultations on Ishavya reflect each astrologer's interpretation of Vedic and related traditions. Different astrologers may read the same chart differently. We do not guarantee any result, prediction or outcome.</p>
      <h2>2. Not professional advice</h2>
      <p>Please don't stop or delay medical treatment, legal action or financial decisions because of a reading. For health, legal, financial or mental-health concerns, consult a qualified professional. If you are in distress, please contact a helpline or emergency services immediately.</p>
      <h2>3. Remedies</h2>
      <p>Gemstones, rudraksha, yantras and pujas are traditional spiritual practices. Their effects are a matter of faith and are not scientifically established. Product certificates confirm authenticity and quality, not spiritual effect.</p>
      <h2>4. Independent astrologers</h2>
      <p>Astrologers are independent professionals. While we vet them carefully, their views are their own and not those of Ishavya.</p>
      <h2>5. Blog content</h2>
      <p>Blog articles are for general information and may not apply to your chart. Ask an astrologer before acting on them.</p>
    </PolicyLayout>
  );
}
