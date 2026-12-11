// A product page in the agency layout: gallery and buy box, the image-led
// sections, tabs (with reviews), the ask-an-astrologer band and related
// products. Data and actions come from the product feature hooks.
import { useEffect, useState } from "react";
import { Link, useParams, useSearchParams } from "react-router";
import "@/styles/agency/pages/product.css";
import { inr } from "@/components/site/format";
import { ProductCard } from "@/components/site/ProductCard";
import { Reveal } from "@/components/site/Reveal";
import {
  relatedProducts, useBuyBox, useDeliveryCheck, useProductDetail, useReviewForm,
} from "@/features/product";
import { APlusSection } from "./product/APlusSection";
import { BuyBox } from "./product/BuyBox";
import { Gallery } from "./product/Gallery";
import { ProductTabs, type TabKey } from "./product/ProductTabs";
import { Reviews } from "./product/Reviews";
import { useSeo, productMeta } from "@/seo";

const scrollToTabs = () => document.getElementById("product-tabs")?.scrollIntoView({ behavior: "smooth", block: "start" });

export function ProductDetailPage() {
  const { slug } = useParams<{ slug: string }>();
  const { product, products, isLoading, variants, reviews } = useProductDetail(slug);
  const buy = useBuyBox(product);
  const delivery = useDeliveryCheck();
  // "Rate & review" in My Orders links here with ?review=1: open the reviews
  // tab and the form, and bring them into view.
  const [searchParams] = useSearchParams();
  const wantsReview = searchParams.get("review") === "1";
  const form = useReviewForm(reviews, wantsReview);
  const [tab, setTab] = useState<TabKey>(wantsReview ? "reviews" : "desc");

  useSeo(product ? productMeta({
    slug: product.slug, name: product.name, subtitle: product.subtitle, category: product.category,
    price: product.price, img: product.img, images: product.images, description: product.description,
    shortDesc: product.shortDesc, stock: product.stock,
    rating: reviews.summary.count ? reviews.summary : undefined,
  }) : null);
  useEffect(() => {
    if (!wantsReview || !product) return;
    const t = setTimeout(scrollToTabs, 300);
    return () => clearTimeout(t);
  }, [wantsReview, product]);

  if (!product) {
    if (isLoading) return <ProductSkeleton />;
    return (
      <div className="ish pg-product">
        <div className="wrap" style={{ padding: "80px 0 120px" }}>
          <div className="empty"><b>We couldn’t find that product</b>It may have sold out or moved.<div style={{ marginTop: 16 }}><Link to="/shop" className="btn btn-dark btn-sm">Back to the shop</Link></div></div>
        </div>
      </div>
    );
  }

  const showReviews = () => { setTab("reviews"); scrollToTabs(); };
  const rating = reviews.summary.count
    ? reviews.summary
    : { average: Number(product.rating) || 0, count: Number(product.reviews) || 0 };
  const related = relatedProducts(products, product);
  const categoryHref = product.category ? `/shop?category=${encodeURIComponent(product.category)}` : "/shop";

  return (
    <div className="ish pg-product">
      <div className="wrap">
        <nav className="crumbs" aria-label="Breadcrumb" style={{ paddingTop: 36 }}>
          <Link to="/">Home</Link>
          <Link to="/shop"><span>Sacred Shop</span></Link>
          {product.category && <Link to={categoryHref}><span>{product.category}</span></Link>}
          <span>{product.name}</span>
        </nav>
        <section className="pd">
          <Gallery product={product} />
          <BuyBox product={product} options={variants} rating={rating} buy={buy} delivery={delivery} onShowReviews={showReviews} />
        </section>

        <APlusSection product={product} />

        <ProductTabs product={product} tab={tab} setTab={setTab} reviewCount={rating.count}
          reviews={<Reviews state={reviews} form={form} />} />

        <Reveal className="ask">
          <div>
            <h3>Not sure it <em>suits your chart</em>?</h3>
            <p>Every order gets a free chart check before it ships. Or book a 30-minute consultation with an astrologer first.</p>
          </div>
          <Link to="/consult" className="btn">Ask an astrologer <span className="arr">→</span></Link>
        </Reveal>

        {related.length > 0 && (
          <>
            <div className="sec-head" style={{ marginBottom: 30 }}>
              <h2 className="sec-title" style={{ margin: 0 }}>You may also <em>like</em></h2>
              <Link to={categoryHref} className="link">See all</Link>
            </div>
            <div className="products compact" style={{ paddingBottom: 100 }}>
              {related.map((p, i) => <ProductCard key={p.id} product={p} index={i} />)}
            </div>
          </>
        )}
      </div>

      <div className="mbar">
        <div className="p">{product.name.length > 22 ? `${product.name.slice(0, 22)}…` : product.name}<b>{inr(buy.total)}</b></div>
        <button type="button" className="btn btn-primary" onClick={buy.add} disabled={!buy.inStock}>{buy.inStock ? "Add to cart" : "Out of stock"}</button>
      </div>
    </div>
  );
}

// Same shape as the loaded page (breadcrumb row, square photo, buy box), so
// nothing moves when the product arrives.
function ProductSkeleton() {
  return (
    <div className="ish pg-product" aria-busy="true" aria-label="Loading product">
      <div className="wrap">
        <div className="crumbs" style={{ paddingTop: 36 }}><span className="sk" style={{ width: 220 }}>&nbsp;</span></div>
        <section className="pd">
          <div className="gallery" style={{ gridTemplateColumns: "minmax(0,1fr)" }}>
            <div className="stage" />
          </div>
          <div className="pd-info">
            <span className="sk" style={{ width: 120 }}>&nbsp;</span>
            <h1><span className="sk" style={{ width: "80%" }}>&nbsp;</span></h1>
            <p><span className="sk" style={{ width: "55%" }}>&nbsp;</span></p>
            <p><span className="sk" style={{ width: 140, height: 34 }}>&nbsp;</span></p>
          </div>
        </section>
      </div>
    </div>
  );
}
