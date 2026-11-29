import React, { useState, useEffect, useRef } from "react";
import { X, Images, Plus, ArrowUp, ArrowDown, Trash2, CheckCircle2, AlertTriangle, Loader2, RefreshCw } from "lucide-react";
import { Product } from "../../types/admin";
import { adminFetch } from "../../services/apiClient";

interface ProductGalleryModalProps {
  product: Product | null;
  onClose: () => void;
  onSaved: () => Promise<void> | void;
}

type UrlCheck = { ok: boolean; contentType?: string; error?: string };

export const ProductGalleryModal: React.FC<ProductGalleryModalProps> = ({ product, onClose, onSaved }) => {
  // Only the extra shots are editable. Slot 1 is the hero and is always `img`,
  // because the storefront opens the gallery on the photo clicked in the grid.
  const [extras, setExtras] = useState<string[]>([]);
  const [newUrl, setNewUrl] = useState("");
  const [checks, setChecks] = useState<Record<string, UrlCheck>>({});
  const [isChecking, setIsChecking] = useState(false);
  const [isSaving, setIsSaving] = useState(false);
  // Which URLs we have already asked the server about. A ref, because the
  // effect below would otherwise read a stale `checks` and skip the request.
  const askedRef = useRef<Set<string>>(new Set());

  useEffect(() => {
    if (!product) return;
    const stored = Array.isArray(product.images) ? product.images : [];
    setExtras(stored.filter(u => !!u && u !== product.img));
    setNewUrl("");
    setChecks({});
    askedRef.current = new Set();
  }, [product?.id]);

  const checkUrls = async (urls: string[]) => {
    const pending = urls.filter(u => u && !askedRef.current.has(u));
    if (!pending.length) return;
    pending.forEach(u => askedRef.current.add(u));
    setIsChecking(true);
    try {
      const res = await adminFetch("/products/images/check", { method: "POST", body: JSON.stringify({ urls: pending }) });
      const next: Record<string, UrlCheck> = {};
      for (const r of res.results || []) next[r.url] = { ok: !!r.ok, contentType: r.contentType, error: r.error };
      setChecks(prev => ({ ...prev, ...next }));
    } catch (err: any) {
      pending.forEach(u => askedRef.current.delete(u));
      console.error("Failed to check photo URLs:", err);
    } finally {
      setIsChecking(false);
    }
  };

  // Verify whatever is on screen as soon as the gallery opens, so a photo that
  // stopped resolving is visible without the admin asking.
  useEffect(() => {
    if (!product) return;
    checkUrls([product.img, ...extras]);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [product?.id, product?.img, extras.join("|")]);

  const recheckAll = async () => {
    if (!product) return;
    setChecks({});
    askedRef.current = new Set([product.img, ...extras]);
    setIsChecking(true);
    try {
      const urls = [product.img, ...extras];
      const res = await adminFetch("/products/images/check", { method: "POST", body: JSON.stringify({ urls }) });
      const next: Record<string, UrlCheck> = {};
      for (const r of res.results || []) next[r.url] = { ok: !!r.ok, contentType: r.contentType, error: r.error };
      setChecks(next);
    } catch (err: any) {
      alert(err.message || "Could not check the photo URLs");
    } finally {
      setIsChecking(false);
    }
  };

  if (!product) return null;

  const handleAdd = () => {
    const url = newUrl.trim();
    if (!url) return;
    if (url === product.img) { alert("That is already the main photo in slot 1."); return; }
    if (extras.includes(url)) { alert("That photo is already in this gallery."); return; }
    setExtras(prev => [...prev, url]);
    setNewUrl("");
  };

  const move = (index: number, delta: number) => {
    const target = index + delta;
    if (target < 0 || target >= extras.length) return;
    setExtras(prev => {
      const next = [...prev];
      [next[index], next[target]] = [next[target], next[index]];
      return next;
    });
  };

  const remove = (index: number) => setExtras(prev => prev.filter((_, i) => i !== index));

  const broken = [product.img, ...extras].filter(u => checks[u] && !checks[u].ok);

  const handleSave = async () => {
    if (broken.length) {
      const ok = window.confirm(
        `${broken.length} photo URL(s) do not resolve as images and will show as broken slides on the website. Save anyway?`
      );
      if (!ok) return;
    }
    setIsSaving(true);
    try {
      // An empty list is sent as [] and stored as a genuinely empty array, which
      // the storefront reads as "one photo" (no dots, no thumbnail row).
      const images = extras.length ? [product.img, ...extras] : [];
      const res = await adminFetch(`/products/${product.id}/images`, { method: "PATCH", body: JSON.stringify({ images }) });
      await onSaved();
      onClose();
      if (res.message) alert(res.message);
    } catch (err: any) {
      alert(err.message || "Failed to save the gallery");
    } finally {
      setIsSaving(false);
    }
  };

  const statusFor = (url: string) => {
    const check = checks[url];
    if (!check) return <span className="text-[10px] font-semibold text-gray-400">{isChecking ? "Checking…" : "Not checked"}</span>;
    if (check.ok) {
      return (
        <span className="inline-flex items-center gap-1 text-[10px] font-bold text-emerald-700">
          <CheckCircle2 size={11} /> Resolves{check.contentType ? ` (${check.contentType})` : ""}
        </span>
      );
    }
    return (
      <span className="inline-flex items-center gap-1 text-[10px] font-bold text-[#d4183d]">
        <AlertTriangle size={11} /> {check.error || "Does not resolve as an image"}
      </span>
    );
  };

  const slotRow = (url: string, label: string, controls: React.ReactNode) => (
    <div className="flex items-center gap-3 p-2.5 rounded-xl border border-gray-200 bg-white">
      <img
        src={url}
        alt={label}
        className="w-12 h-12 rounded-lg object-cover bg-gray-100 border border-gray-200 shrink-0"
      />
      <div className="flex-1 min-w-0">
        <p className="text-[10px] font-bold text-[#5B1F24] uppercase tracking-wide">{label}</p>
        <p className="text-[11px] font-semibold text-gray-700 truncate" title={url}>{url}</p>
        {statusFor(url)}
      </div>
      <div className="flex items-center gap-1 shrink-0">{controls}</div>
    </div>
  );

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/60 backdrop-blur-xs animate-in fade-in overflow-y-auto">
      <div className="bg-white rounded-2xl max-w-lg w-full p-6 shadow-2xl border border-[#5B1F24]/10 space-y-4 my-8">
        <div className="flex items-center justify-between border-b border-gray-100 pb-3">
          <div className="flex items-center gap-2 text-[#5B1F24] min-w-0">
            <Images size={18} className="text-[#C8A044] shrink-0" />
            <div className="min-w-0">
              <h3 className="text-base font-bold truncate">Photo Gallery</h3>
              <p className="text-[11px] text-gray-500 font-medium truncate">{product.name}</p>
            </div>
          </div>
          <button onClick={onClose} className="p-1 rounded-lg text-gray-400 hover:text-gray-600 hover:bg-gray-100"><X size={18} /></button>
        </div>

        <div className="flex items-center justify-between">
          <p className="text-[11px] font-semibold text-gray-600">
            {extras.length
              ? `${extras.length + 1} photos on the product page`
              : "No gallery — the product page shows the main photo alone"}
          </p>
          <button
            type="button"
            onClick={recheckAll}
            disabled={isChecking}
            className="px-2.5 py-1.5 rounded-lg text-[11px] font-bold text-[#5B1F24] bg-[#FAF7F2] border border-[#5B1F24]/15 flex items-center gap-1.5 disabled:opacity-50"
          >
            {isChecking ? <Loader2 size={11} className="animate-spin" /> : <RefreshCw size={11} />} Check photos
          </button>
        </div>

        <div className="space-y-2">
          {slotRow(
            product.img,
            "Slot 1 · main photo",
            <span className="px-2 py-1 rounded-lg bg-[#C8A044]/15 text-[#5B1F24] font-bold text-[10px]">Locked to product</span>
          )}

          {extras.map((url, i) => (
            <React.Fragment key={`${url}-${i}`}>
              {slotRow(
                url,
                `Slot ${i + 2}`,
                <>
                  <button type="button" onClick={() => move(i, -1)} disabled={i === 0} title="Move up"
                    className="p-1.5 rounded-lg text-gray-500 hover:bg-gray-100 disabled:opacity-30"><ArrowUp size={14} /></button>
                  <button type="button" onClick={() => move(i, 1)} disabled={i === extras.length - 1} title="Move down"
                    className="p-1.5 rounded-lg text-gray-500 hover:bg-gray-100 disabled:opacity-30"><ArrowDown size={14} /></button>
                  <button type="button" onClick={() => remove(i)} title="Remove photo"
                    className="p-1.5 rounded-lg text-[#d4183d] hover:bg-[#d4183d]/10"><Trash2 size={14} /></button>
                </>
              )}
            </React.Fragment>
          ))}
        </div>

        <div>
          <label className="block text-xs font-bold text-[#5B1F24] mb-1">Add a photo URL</label>
          <div className="flex items-center gap-2">
            <input
              type="url"
              placeholder="https://nakshra.in/images/products/name-2.jpg"
              value={newUrl}
              onChange={e => setNewUrl(e.target.value)}
              onKeyDown={e => { if (e.key === "Enter") { e.preventDefault(); handleAdd(); } }}
              className="flex-1 h-10 px-3 rounded-xl border border-gray-200 text-xs font-medium outline-none"
            />
            <button type="button" onClick={handleAdd} disabled={!newUrl.trim()}
              className="px-3 h-10 rounded-xl text-xs font-bold text-white bg-[#5B1F24] hover:bg-[#7A2A30] flex items-center gap-1.5 disabled:opacity-50">
              <Plus size={14} /> Add
            </button>
          </div>
          <p className="text-[10px] text-gray-500 font-medium mt-1">
            House convention: same filename as the main photo with <code>-2</code>, <code>-3</code> suffixes, square 1000×1000 JPEG.
          </p>
        </div>

        {!!broken.length && (
          <div className="flex items-start gap-2 p-2.5 rounded-xl border border-[#d4183d]/30 bg-[#d4183d]/5">
            <AlertTriangle size={14} className="text-[#d4183d] shrink-0 mt-0.5" />
            <p className="text-[11px] font-semibold text-[#d4183d]">
              {broken.length} photo URL(s) above do not resolve as images. They would render as broken slides on the website.
            </p>
          </div>
        )}

        <div className="flex items-center justify-end gap-2.5 pt-3 border-t border-gray-100">
          <button type="button" onClick={onClose} className="px-4 py-2.5 rounded-xl text-xs font-semibold text-gray-700 bg-gray-100">Cancel</button>
          <button type="button" onClick={handleSave} disabled={isSaving}
            className="px-5 py-2.5 rounded-xl text-xs font-bold text-white bg-[#5B1F24] hover:bg-[#7A2A30] shadow-md flex items-center gap-1.5 disabled:opacity-50">
            <Images size={14} />
            <span>{isSaving ? "Saving…" : "Save Gallery"}</span>
          </button>
        </div>
      </div>
    </div>
  );
};
