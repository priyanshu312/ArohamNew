// The home page, from the agency's index.html, on real products, astrologers,
// reviews and posts. Pujas and kits have no section while they're off.
import { useHome } from "@/features/home";
import { FEATURE_HOME_STATS, FEATURE_KUNDLI } from "@/config/features";
import { Hero, TrustBar } from "./home/Hero";
import { ConcernPicker } from "./home/ConcernPicker";
import { KundliBand } from "./home/KundliBand";
import { AstrologersOnline } from "./home/AstrologersOnline";
import { ShopRails } from "./home/ShopRails";
import { ProcessFilm } from "./home/ProcessFilm";
import { Bridge } from "./home/Bridge";
import { Reviews } from "./home/Reviews";
import { Reels } from "./home/Reels";
import { BlogTeaser } from "./home/BlogTeaser";
import { Promise } from "./home/Promise";
import "@/styles/agency/pages/index.css";
import { useSeo, STATIC_PAGES } from "@/seo";

export function HomePage() {
  useSeo(STATIC_PAGES["/"]);
  const home = useHome();
  return (
    <div className="ish pg-index">
      <Hero {...home.hero} />
      {FEATURE_HOME_STATS && <TrustBar />}
      <ConcernPicker concerns={home.concerns} concernId={home.concernId} setConcernId={home.setConcernId} match={home.match} />
      {FEATURE_KUNDLI && <KundliBand />}
      <AstrologersOnline chips={home.chips} chip={home.chip} setChip={home.setChip} astrologers={home.astrologers} bookingFor={home.bookingFor} />
      <ShopRails featured={home.featured} rails={home.rails} />
      <ProcessFilm />
      <Bridge />
      <Reviews reviews={home.reviews} score={home.score} />
      <Reels reels={home.reels} />
      <BlogTeaser posts={home.posts} />
      <Promise />
    </div>
  );
}
