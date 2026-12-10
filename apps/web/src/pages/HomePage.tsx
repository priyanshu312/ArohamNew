// The home page, from the agency's index.html, on real products, astrologers,
// reviews and posts. Pujas and kits have no section while they're off.
import { useHome } from "@/features/home";
import { FEATURE_HOME_STATS } from "@/config/features";
import { Hero } from "./home/Hero";
import { ConcernPicker } from "./home/ConcernPicker";
import { AstrologersOnline } from "./home/AstrologersOnline";
import { ShopRails } from "./home/ShopRails";
import { ProcessFilm } from "./home/ProcessFilm";
import { Bridge } from "./home/Bridge";
import { Reviews } from "./home/Reviews";
import { Reels } from "./home/Reels";
import { BlogTeaser } from "./home/BlogTeaser";
import { Promise } from "./home/Promise";
import "@/styles/agency/pages/index.css";

function TrustBar() {
  return (
    <div className="trustbar">
      <div className="t"><span className="n">480<sup>+</sup></span><span className="l">Astrologers,<br />interviewed in person</span></div>
      <div className="t"><span className="n">2.1M</span><span className="l">Consultations<br />since 2018</span></div>
      <div className="t"><span className="n">11</span><span className="l">Indian languages<br />spoken</span></div>
      <div className="t"><span className="n">100<sup>%</sup></span><span className="l">Gemstones with<br />lab certificate</span></div>
    </div>
  );
}

export function HomePage() {
  const home = useHome();
  return (
    <div className="ish pg-index">
      <Hero {...home.hero} />
      {FEATURE_HOME_STATS && <TrustBar />}
      <ConcernPicker concerns={home.concerns} concernId={home.concernId} setConcernId={home.setConcernId} match={home.match} />
      <AstrologersOnline chips={home.chips} chip={home.chip} setChip={home.setChip} astrologers={home.astrologers} />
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
