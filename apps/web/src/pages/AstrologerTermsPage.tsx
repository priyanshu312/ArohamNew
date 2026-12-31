// The Astrologer Partner Agreement every astrologer accepts in the sign-up
// wizard (step 6). The accepted version is stored with the application;
// change PARTNER_AGREEMENT_VERSION in config/astrologyServices.ts (and in the
// backend's routes/astrologerOnboarding.js) whenever this text changes.
// Draft text: to be reviewed by a lawyer before launch (docs/ui-migration/later.md).
import { PolicyLayout } from "@/components/site/PolicyLayout";
import { useSeo } from "@/seo";
import { PARTNER_AGREEMENT_SECTIONS as SECTIONS, PARTNER_AGREEMENT_UPDATED } from "@/features/astrologer/partnerAgreement";

export function AstrologerTermsPage() {
  useSeo({
    title: "Astrologer Partner Agreement | Ishavya",
    description: "The terms for astrologers offering consultations on Ishavya: earnings, product commission, payouts and conduct.",
    noindex: true,
  });
  return (
    <PolicyLayout
      title="Astrologer Partner "
      accent="Agreement"
      crumb="Astrologer Partner Agreement"
      lede="The terms for astrologers offering consultations on Ishavya."
      updated={PARTNER_AGREEMENT_UPDATED}
      callout={
        <p>
          In short: you keep 70% of every consultation and earn 10% on products you recommend that customers buy
          within 7 days. Payouts are weekly. Keep every conversation and payment on Ishavya.
        </p>
      }
    >
      {SECTIONS.map((s) => (
        <section key={s.title}>
          <h2>{s.title}</h2>
          {s.points.map((p) => <p key={p}>{p}</p>)}
        </section>
      ))}
      <p>
        Questions about this agreement: <a href="mailto:support@ishavya.com">support@ishavya.com</a>.
      </p>
    </PolicyLayout>
  );
}
