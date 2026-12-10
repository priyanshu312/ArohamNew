import { useNavigate } from "react-router";
import { NavagrahaHero } from "@/components/home/NavagrahaHero";
import { ShopConsultCards } from "@/components/home/ShopConsultCards";
import { HowItsMade } from "@/components/home/HowItsMade";
import { ProductsAndCombos } from "@/components/home/ProductsAndCombos";
import { WhyIshavya } from "@/components/home/WhyIshavya";
import { VideoTestimonials } from "@/components/home/VideoTestimonials";
import { CommunityComments } from "@/components/home/CommunityComments";
import { Newsletter } from "@/components/home/Newsletter";
import { COMBOS } from "@ishavya/shared-config/data";
import { IshavyaProduct } from "@ishavya/shared-types/product";
import { useCart } from "@ishavya/shared-state";
import { useProducts, groupVariants } from "@ishavya/shared-hooks/useProducts";
import { AstroChatWidget } from "@/components/product/AstroChatWidget";
import { FEATURE_CHAT, FEATURE_CRAFTSMANSHIP, FEATURE_NEWSLETTER, FEATURE_CUSTOMER_STORIES, FEATURE_REVIEWS, FEATURE_WHY_ISHAVYA } from "@/config/features";

export function HomePage() {
  const navigate = useNavigate();
  const { addToCart } = useCart();
  const { products } = useProducts();

  const goToShop = () => navigate("/shop");
  const goToProduct = (p: IshavyaProduct) => navigate(`/shop/${p.slug}`);

  // The showcase picks the first few products, so it has to be given one of
  // each kind. Handed the raw list it showed only Meru Shree Yantra: its nine
  // size options are the first nine rows in the shop's order. One listing per
  // category, in that order, shows the range instead.
  const listings = groupVariants(products);
  const showcase = listings.filter((p, i) => listings.findIndex(q => q.category === p.category) === i);

  const handleAddCombo = (name: string) => {
    const combo = COMBOS.find(c => c.name === name);
    // Use first product as placeholder for combo if no exact match, though normally combo should be its own item
    if (combo && products.length > 0) { 
      addToCart({ ...products[0], name: combo.name, price: combo.price, original: combo.original }, 1); 
    }
  };

  return (
    <main>
      <NavagrahaHero onShop={goToShop} onConsult={() => navigate("/consult")} />
      <ShopConsultCards products={showcase} onShop={goToShop} onProductClick={goToProduct} />
      {FEATURE_CRAFTSMANSHIP && <HowItsMade />}
      <ProductsAndCombos products={listings} onProductClick={goToProduct} onAddToCart={p => addToCart(p)} onAddCombo={handleAddCombo} />
      {FEATURE_WHY_ISHAVYA && <WhyIshavya />}
      {FEATURE_CUSTOMER_STORIES && <VideoTestimonials />}
      {FEATURE_REVIEWS && <CommunityComments />}
      {FEATURE_NEWSLETTER && <Newsletter />}
      {FEATURE_CHAT && <AstroChatWidget />}
    </main>
  );
}
