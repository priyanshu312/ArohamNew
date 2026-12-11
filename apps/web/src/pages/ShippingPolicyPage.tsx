import { useTranslation } from "react-i18next";
import { PolicyLayout } from "@/components/site/PolicyLayout";
import { useSeo, STATIC_PAGES } from "@/seo";

export function ShippingPolicyPage() {
  useSeo(STATIC_PAGES["/shipping"]);
  const { t } = useTranslation();
  return (
    <PolicyLayout title="Shipping & " accent="delivery" crumb="Shipping & delivery" lede={t("shipping.subtitle", "Fast, secure, and sacred dispatch to your doorstep across India.")} updated="13 September 2026">

          
          <section>
            <h2>
              {t("shipping.sec1_title", "1. Processing & Temple Consecration")}
            </h2>
            <p>
              {t("shipping.sec1_desc", "Every order is consecrated individually by Vedic scholars. Consecration takes 24-48 hours before dispatch.")}
            </p>
          </section>

          <section>
            <h2>
              {t("shipping.sec2_title", "2. Delivery Timelines")}
            </h2>
            <p>
              {t("shipping.sec2_desc", "Major cities: 2-4 business days. Other regions: 4-6 business days.")}
            </p>
          </section>
    </PolicyLayout>
  );
}
