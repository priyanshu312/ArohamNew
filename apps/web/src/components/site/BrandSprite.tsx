// The logo symbols (#lg-body, #lg-flame, #lg-word) and gradients (#lg-gold,
// #lg-fire) that the header, footer and loaders reference with <use>. Rendered
// once, in the layout. The SVG is the agency's, copied unchanged.
import sprite from "@/styles/agency/sprite.svg?raw";

export function BrandSprite() {
  return <div aria-hidden="true" style={{ display: "contents" }} dangerouslySetInnerHTML={{ __html: sprite }} />;
}

/** The mark (flame in a body) and the wordmark, as the header draws them. */
export function BrandLogo() {
  return (
    <>
      <svg className="brand-mark" viewBox="0 0 673 673" aria-hidden="true"><use href="#lg-body" fill="#5C1620" /><use href="#lg-flame" fill="#F26A1B" /></svg>
      <svg className="brand-word" viewBox="0 0 1395 162" aria-hidden="true"><use href="#lg-word" fill="#2B1413" /></svg>
    </>
  );
}
