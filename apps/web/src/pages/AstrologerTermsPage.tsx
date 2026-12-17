// The Astrologer Partner Agreement every astrologer accepts in the sign-up
// wizard (step 6). The accepted version is stored with the application;
// change PARTNER_AGREEMENT_VERSION in config/astrologyServices.ts (and in the
// backend's routes/astrologerOnboarding.js) whenever this text changes.
// Draft text: to be reviewed by a lawyer before launch (docs/ui-migration/later.md).
import { PolicyLayout } from "@/components/site/PolicyLayout";
import { useSeo } from "@/seo";

const SECTIONS: { title: string; points: string[] }[] = [
  {
    title: "1. Who this agreement is between",
    points: [
      "This agreement is between Ishavya (\"Ishavya\", \"we\") and you, an astrologer offering consultations on ishavya.com (\"you\", \"the astrologer\").",
      "You join as an independent professional, not as an employee of Ishavya. You decide what guidance to give, within this agreement and the law.",
    ],
  },
  {
    title: "2. Your earnings from consultations",
    points: [
      "You set your own fee for a 30-minute consultation. Ishavya may introduce minimum and maximum fees later, with notice.",
      "You receive 70% of the price the customer paid for each completed consultation. Ishavya keeps 30%.",
      "If Ishavya has to charge GST on a consultation, your 70% is worked out on the price without GST.",
      "Ishavya pays the payment gateway charges out of its own share. They are not deducted from your 70%.",
    ],
  },
  {
    title: "3. Commission on products you recommend",
    points: [
      "When you recommend an Ishavya product in a consultation chat and that customer buys that product within 7 days, you earn 10% of what the customer paid for it, after any coupon discount and without shipping or cash-on-delivery charges.",
      "Only the product you recommended counts. If more than one astrologer recommended the same product to the customer, the most recent recommendation earns the commission.",
      "The commission becomes payable once the order is delivered. It is cancelled if the order is cancelled, fails or is refunded.",
      "Buying a product you recommended yourself does not earn a commission.",
    ],
  },
  {
    title: "4. Payouts",
    points: [
      "Earnings are paid weekly, every Monday, by bank transfer to the account you gave during sign-up. Each payout covers earnings that became payable up to the previous Sunday.",
      "You can see every earning, its status and every payout in your astrologer dashboard.",
      "Ishavya deducts tax at source (TDS) from payouts where the law requires it and gives you the details. You are responsible for your own income tax, and for GST registration if your turnover requires it.",
    ],
  },
  {
    title: "5. Keep every consultation on Ishavya",
    points: [
      "Do not share, or ask for, phone numbers, email addresses, UPI IDs, social media handles or any other way to contact a customer outside Ishavya, and do not take payments outside Ishavya.",
      "Ishavya automatically hides contact details in chat and records each attempt.",
      "Breaking this rule leads to a warning first, then suspension of your account, and then a permanent ban. Ishavya may skip steps for serious or repeated cases, and may withhold earnings linked to consultations moved off the platform.",
    ],
  },
  {
    title: "6. Your profile",
    points: [
      "Your profile photo must be a clear, recent, decent photo of you. Your name, bio, experience and skills must be true.",
      "Changes to your photo, display name, bio, title, experience, methods, topics and languages are reviewed by Ishavya before customers see them. Ishavya may reject a change and will tell you why.",
      "Ishavya may reject or remove any profile that is misleading, offensive or unsafe.",
    ],
  },
  {
    title: "7. Conduct during consultations",
    points: [
      "Be respectful and honest. Do not make guarantees about health, legal, financial or personal outcomes, and do not give medical, legal or financial advice in place of a qualified professional.",
      "Do not pressure customers into buying products or extra consultations.",
      "Keep everything customers share with you confidential and use it only for their consultation.",
    ],
  },
  {
    title: "8. Changes and ending the agreement",
    points: [
      "Ishavya may change this agreement or the fee shares with notice by email or in your dashboard. Continuing to offer consultations after a change takes effect means you accept it.",
      "You may stop offering consultations at any time. Ishavya may suspend or end your account for breaking this agreement. Earnings already payable are still paid, except as stated in section 5.",
    ],
  },
  {
    title: "9. Law",
    points: [
      "This agreement is governed by the laws of India. Disputes are subject to the courts named in Ishavya's Terms of use.",
    ],
  },
];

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
      updated="17 December 2026"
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
