import { useTranslation } from "react-i18next";
import { PolicyLayout } from "@/components/site/PolicyLayout";
import { useSeo, STATIC_PAGES } from "@/seo";

export function ReturnPolicyPage() {
  useSeo(STATIC_PAGES["/returns"]);
  const { t } = useTranslation();
  return (
    <PolicyLayout title="Refunds & " accent="cancellation" crumb="Refunds & cancellation" lede={t("returns.subtitle", "7-Day Worry-Free Guarantee for all sacred items.")} updated="13 September 2026">

          <section>
            <h2>
              1. 7-Day Return Window
            </h2>
            <p>
              {t("returns.desc", "If you don't feel the energy shift or are unsatisfied, return any item within 7 days of delivery for a full refund.")}
            </p>
          </section>
    </PolicyLayout>
  );
}
