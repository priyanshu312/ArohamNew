// Lets any page open the header's search overlay (e.g. the 404 page).
const EVENT = "ish:open-search";
export const openSiteSearch = () => window.dispatchEvent(new Event(EVENT));
export const onOpenSiteSearch = (fn: () => void) => {
  window.addEventListener(EVENT, fn);
  return () => window.removeEventListener(EVENT, fn);
};
