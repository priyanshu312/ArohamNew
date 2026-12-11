// Frequently asked questions, in the agency's page style (the agency has not
// drawn a separate FAQ page; this reuses their hero and accordion).
import { Link } from "react-router";
import { FAQS, FAQ_TOPICS } from "@/features/support";
import { FaqList } from "./FaqList";
import { useSeo, STATIC_PAGES, faqLd } from "@/seo";

const FAQ_META = {
  ...STATIC_PAGES["/faq"],
  jsonLd: [faqLd(FAQ_TOPICS.flatMap(t => FAQS[t.id]))],
};

export function FAQPage() {
  useSeo(FAQ_META);
  return (
    <div className="ish pg-faq">
      <section className="page-hero">
        <div className="wrap">
          <nav className="crumbs" aria-label="Breadcrumb"><Link to="/">Home</Link><span>FAQ</span></nav>
          <h1>Frequently asked <em>questions</em></h1>
          <p className="lede">Consultations, orders, products and your account. Can't find it? <Link className="link" to="/contact">Contact us</Link>.</p>
        </div>
      </section>
      <div className="wrap" style={{ maxWidth: 860, paddingBottom: 100 }}>
        {FAQ_TOPICS.map(t => (
          <section key={t.id} style={{ marginBottom: 44 }} aria-labelledby={`faq-${t.id}`}>
            <h2 className="sec-title" id={`faq-${t.id}`} style={{ fontSize: 30, marginBottom: 10 }}>{t.label}</h2>
            <FaqList items={FAQS[t.id]} />
          </section>
        ))}
      </div>
    </div>
  );
}
