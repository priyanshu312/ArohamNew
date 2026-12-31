// The agency header: logo, menu, search, favourites, account and cart.
import { useCallback, useEffect, useState } from "react";
import { Link, NavLink, useLocation } from "react-router";
import { useCart, useWishlist } from "@ishavya/shared-state";
import { useAccountLink } from "@/features/auth";
import { FEATURE_CART_DRAWER, FEATURE_KUNDLI, FEATURE_PUJA, FEATURE_WALLET } from "@/config/features";
import { BrandLogo } from "./BrandSprite";
import { BagIcon, BurgerIcon, HeartIcon, SearchIcon, UserIcon, WalletIcon } from "./icons";
import { SearchOverlay } from "./SearchOverlay";
import { IshPortal } from "./IshPortal";
import { onOpenSiteSearch } from "./openSearch";

const on = ({ isActive }: { isActive: boolean }) => (isActive ? "on" : undefined);

export function SiteHeader() {
  const { cartCount, openCart } = useCart();
  const { wishlist } = useWishlist();
  const account = useAccountLink();
  const { pathname } = useLocation();
  const [scrolled, setScrolled] = useState(false);
  // The mobile menu remembers the page it was opened on, so moving to
  // another page closes it.
  const [menuPath, setMenuPath] = useState<string | null>(null);
  const menuOpen = menuPath === pathname;
  const [searchOpen, setSearchOpen] = useState(false);

  useEffect(() => {
    const onScroll = () => setScrolled(scrollY > 10);
    onScroll();
    addEventListener("scroll", onScroll, { passive: true });
    return () => removeEventListener("scroll", onScroll);
  }, []);

  useEffect(() => onOpenSiteSearch(() => setSearchOpen(true)), []);

  // "/" opens search, unless the person is typing somewhere.
  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      const typing = /INPUT|TEXTAREA|SELECT/.test((document.activeElement as HTMLElement | null)?.tagName || "");
      if (e.key === "/" && !typing) { e.preventDefault(); setSearchOpen(true); }
    };
    addEventListener("keydown", onKey);
    return () => removeEventListener("keydown", onKey);
  }, []);

  const closeSearch = useCallback(() => setSearchOpen(false), []);

  const accountIcon = account.kind === "signIn"
    ? <button type="button" className="icon-btn acct-btn" aria-label={account.label} onClick={account.signIn}><UserIcon /></button>
    : <Link to={account.to} className="icon-btn acct-btn" aria-label={account.label}><UserIcon /></Link>;

  return (
    <>
      <header className={["site", scrolled && "scrolled", menuOpen && "open"].filter(Boolean).join(" ")} id="header">
        <div className="wrap nav">
          <Link to="/" className="brand" aria-label="Ishavya home"><BrandLogo /></Link>
          <nav className="menu" id="menu" aria-label="Main">
            <NavLink to="/consult" className={on}>Consult</NavLink>
            <NavLink to="/shop" className={on}>Shop</NavLink>
            {FEATURE_PUJA && <NavLink to="/pujas" className={on}>Book a Puja</NavLink>}
            {FEATURE_KUNDLI && <NavLink to="/kundli" className={on}>Free Kundli</NavLink>}
            <NavLink to="/blog" className={on}>Blog</NavLink>
            <NavLink to="/about" className={on}>About us</NavLink>
            <Link to="/contact" className="m-only">Help &amp; contact</Link>
            <Link to="/wishlist" className="m-only">Favourites</Link>
            {account.kind === "signIn"
              ? <a href="#" className="m-only" onClick={e => { e.preventDefault(); account.signIn(); }}>Sign in</a>
              : <Link to={account.to} className="m-only">{account.label}</Link>}
            {account.kind === "signIn" && <Link to="/auth?role=astrologer" className="m-only">Astrologer sign in</Link>}
          </nav>
          <div className="nav-actions">
            <button type="button" className="icon-btn" aria-label="Search" onClick={() => setSearchOpen(true)}><SearchIcon /></button>
            <Link to="/wishlist" className="icon-btn" aria-label="Favourites">
              <HeartIcon />
              <span className="cart-count fav-count" hidden={wishlist.length === 0}>{wishlist.length}</span>
            </Link>
            {accountIcon}
            {FEATURE_CART_DRAWER ? (
              <button type="button" className="icon-btn" aria-label="Open cart" onClick={openCart}>
                <BagIcon /><span className="cart-count">{cartCount}</span>
              </button>
            ) : (
              <Link to="/cart" className="icon-btn" aria-label="Open cart">
                <BagIcon /><span className="cart-count">{cartCount}</span>
              </Link>
            )}
            {FEATURE_WALLET && <Link to="/wallet" className="wallet"><WalletIcon /><span>₹ 0</span> · Recharge</Link>}
            <button type="button" className="icon-btn burger" aria-label="Menu" aria-expanded={menuOpen} onClick={() => setMenuPath(menuOpen ? null : pathname)}><BurgerIcon /></button>
          </div>
        </div>
      </header>
      {searchOpen && <IshPortal><SearchOverlay onClose={closeSearch} /></IshPortal>}
    </>
  );
}
