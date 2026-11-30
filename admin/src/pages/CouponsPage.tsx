import React, { useState, useEffect } from "react";
import { Plus, Pencil, Trash2, X } from "lucide-react";
import { Coupon } from "../types/admin";
import { adminFetch } from "../services/apiClient";
import { useAdminAuth } from "../context/AdminAuthContext";
import { ConfirmModal } from "../components/common/ConfirmModal";

const inr = (n: number) => `₹${n.toLocaleString("en-IN", { maximumFractionDigits: 2 })}`;

function describeDiscount(c: Coupon) {
  if (c.type === "percent") return `${c.value}% off`;
  if (c.type === "flat") return `${inr(c.value)} off`;
  return `Pay ${inr(c.value)} (test)`;
}

// What the storefront shows when a coupon has no label of its own
// (packages/shared-state/src/CartContext.tsx in the Ishavya repo).
function defaultLabel(type: Coupon["type"], value: number | string) {
  return type === "flat" ? `₹${value} OFF` : `${value}% OFF sacred items`;
}

function isExpired(c: Coupon) {
  return !!c.expiryDate && new Date(c.expiryDate).getTime() < Date.now();
}

// "2026-10-31T18:29:59+00:00" → "2026-10-31", the day it ends in India.
function toDateInput(iso: string | null) {
  if (!iso) return "";
  return new Date(iso).toLocaleDateString("en-CA", { timeZone: "Asia/Kolkata" });
}

type FormState = { code: string; value: string; minimumOrder: string; expiryDate: string; label: string; isActive: boolean; firstOrderOnly: boolean };
const EMPTY_FORM: FormState = { code: "", value: "", minimumOrder: "", expiryDate: "", label: "", isActive: true, firstOrderOnly: false };

export const CouponsPage: React.FC = () => {
  const { isSuperAdmin } = useAdminAuth();
  const [coupons, setCoupons] = useState<Coupon[]>([]);
  const [isLoading, setIsLoading] = useState(true);
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [formOpen, setFormOpen] = useState(false);
  const [editing, setEditing] = useState<Coupon | null>(null);
  const [form, setForm] = useState<FormState>(EMPTY_FORM);
  const [deleteTarget, setDeleteTarget] = useState<Coupon | null>(null);

  const loadCoupons = async () => {
    setIsLoading(true);
    try {
      const res = await adminFetch("/coupons");
      if (res.success && res.coupons) setCoupons(res.coupons);
    } catch (err) { console.error("Failed to fetch coupons:", err); }
    finally { setIsLoading(false); }
  };

  useEffect(() => { loadCoupons(); }, []);

  const openCreate = () => { setEditing(null); setForm(EMPTY_FORM); setFormOpen(true); };
  const openEdit = (c: Coupon) => {
    setEditing(c);
    setForm({
      code: c.code, value: String(c.value), minimumOrder: c.minimumOrder ? String(c.minimumOrder) : "",
      expiryDate: toDateInput(c.expiryDate), label: c.label, isActive: c.isActive, firstOrderOnly: c.firstOrderOnly,
    });
    setFormOpen(true);
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setIsSubmitting(true);
    try {
      const body = { value: form.value, minimumOrder: form.minimumOrder, expiryDate: form.expiryDate, label: form.label, isActive: form.isActive, firstOrderOnly: form.firstOrderOnly };
      if (editing) {
        await adminFetch(`/coupons/${editing.id}`, { method: "PATCH", body: JSON.stringify(body) });
      } else {
        await adminFetch("/coupons", { method: "POST", body: JSON.stringify({ ...body, code: form.code }) });
      }
      setFormOpen(false);
      await loadCoupons();
    } catch (err: any) { alert(err.message || "Failed to save coupon"); }
    finally { setIsSubmitting(false); }
  };

  const toggleActive = async (c: Coupon) => {
    try {
      await adminFetch(`/coupons/${c.id}`, { method: "PATCH", body: JSON.stringify({ isActive: !c.isActive }) });
      await loadCoupons();
    } catch (err: any) { alert(err.message || "Failed to update coupon"); }
  };

  const handleDelete = async () => {
    if (!deleteTarget) return;
    setIsSubmitting(true);
    try {
      await adminFetch(`/coupons/${deleteTarget.id}`, { method: "DELETE" });
      setDeleteTarget(null);
      await loadCoupons();
    } catch (err: any) { alert(err.message || "Failed to delete coupon"); }
    finally { setIsSubmitting(false); }
  };

  const inputClass = "w-full h-10 px-3 rounded-xl border border-gray-200 text-xs font-medium outline-none";

  return (
    <div className="space-y-6">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <h2 className="text-xl font-bold text-[#5B1F24]" style={{ fontFamily: "Cinzel, serif" }}>Coupons</h2>
          <p className="text-xs text-gray-500 font-medium mt-0.5">Discount codes shoppers can use at checkout. Changes apply on the website straight away.</p>
        </div>
        <button onClick={openCreate} className="px-4 py-2.5 rounded-xl bg-[#5B1F24] hover:bg-[#7A2A30] text-white font-bold text-xs shadow-md flex items-center gap-2 cursor-pointer">
          <Plus size={16} /><span>New Coupon</span>
        </button>
      </div>

      {isLoading ? <div className="text-center py-12 text-xs font-semibold text-gray-500">Loading coupons...</div> : !coupons.length ? (
        <div className="bg-white rounded-2xl p-12 text-center border border-[#5B1F24]/10">
          <p className="text-sm font-semibold text-[#5B1F24]">No coupons yet.</p>
          <p className="text-xs text-gray-500 mt-1">Create one with the button above.</p>
        </div>
      ) : (
        <div className="bg-white rounded-2xl border border-[#5B1F24]/10 overflow-hidden">
          <div className="overflow-x-auto">
            <table className="w-full text-left text-xs">
              <thead className="bg-[#FAF7F2] text-[#5B1F24] uppercase font-bold border-b border-[#5B1F24]/10">
                <tr>
                  <th className="p-3.5">Code</th>
                  <th className="p-3.5">Discount</th>
                  <th className="p-3.5">Min. order</th>
                  <th className="p-3.5">Expires</th>
                  <th className="p-3.5 text-right">Paid uses</th>
                  <th className="p-3.5 text-right">Discount given</th>
                  <th className="p-3.5 text-right">Revenue</th>
                  <th className="p-3.5">Status</th>
                  <th className="p-3.5 text-right">Actions</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-gray-100 font-medium">
                {coupons.map(c => {
                  const expired = isExpired(c);
                  const isTest = c.type === "fixed_total";
                  return (
                    <tr key={c.id} className="hover:bg-[#FAF7F2]/50 transition-colors">
                      <td className="p-3.5">
                        <p className="font-bold text-[#5B1F24] tracking-wide">{c.code}</p>
                        <p className="text-[10px] text-gray-500 line-clamp-1">{c.label || defaultLabel(c.type, c.value)}</p>
                      </td>
                      <td className="p-3.5">
                        <p className="font-bold text-[#5B1F24]">{describeDiscount(c)}</p>
                        {c.firstOrderOnly && <span className="inline-block mt-1 px-2 py-0.5 rounded-md bg-[#C8A044]/15 text-[#5B1F24] font-bold text-[10px]">First order only</span>}
                      </td>
                      <td className="p-3.5 text-gray-600">{c.minimumOrder ? inr(c.minimumOrder) : "—"}</td>
                      <td className={`p-3.5 ${expired ? "text-[#d4183d] font-bold" : "text-gray-600"}`}>
                        {c.expiryDate ? `${expired ? "Expired " : ""}${new Date(c.expiryDate).toLocaleDateString("en-IN", { timeZone: "Asia/Kolkata", day: "numeric", month: "short", year: "numeric" })}` : "Never"}
                      </td>
                      <td className="p-3.5 text-right font-bold text-[#5B1F24]">{c.uses}</td>
                      <td className="p-3.5 text-right text-gray-600">{inr(c.discountGiven)}</td>
                      <td className="p-3.5 text-right text-gray-600">{inr(c.revenue)}</td>
                      <td className="p-3.5">
                        {isTest ? (
                          <span className="px-2.5 py-1 rounded-lg bg-gray-100 text-gray-500 font-bold text-[11px]" title="Controlled by TEST_COUPON_ENABLED on the API server">Server setting</span>
                        ) : (
                          <button
                            onClick={() => toggleActive(c)}
                            className={`px-2.5 py-1 rounded-lg font-bold text-[11px] cursor-pointer ${c.isActive ? "bg-emerald-100 text-emerald-800 hover:bg-emerald-200" : "bg-gray-100 text-gray-500 hover:bg-gray-200"}`}
                            title={c.isActive ? "Click to switch off" : "Click to switch on"}
                          >
                            {c.isActive ? "Active" : "Off"}
                          </button>
                        )}
                      </td>
                      <td className="p-3.5">
                        <div className="flex items-center justify-end gap-1.5">
                          {c.type === "percent" && (
                            <button onClick={() => openEdit(c)} className="p-2 rounded-lg text-[#5B1F24] hover:bg-[#FAF7F2] cursor-pointer" title="Edit"><Pencil size={14} /></button>
                          )}
                          {isSuperAdmin && !isTest && c.uses === 0 && (
                            <button onClick={() => setDeleteTarget(c)} className="p-2 rounded-lg text-[#d4183d] hover:bg-red-50 cursor-pointer" title="Delete"><Trash2 size={14} /></button>
                          )}
                        </div>
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        </div>
      )}

      <p className="text-[11px] text-gray-500">
        Paid uses count orders whose payment went through with that code. Refunded orders still count, because the coupon was used. A coupon with paid uses can't be deleted, only switched off, so its figures stay here.
      </p>

      {formOpen && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/60 backdrop-blur-xs overflow-y-auto">
          <form onSubmit={handleSubmit} className="bg-white rounded-2xl max-w-md w-full p-6 shadow-2xl border border-[#5B1F24]/10 space-y-4 my-8">
            <div className="flex items-center justify-between">
              <h3 className="text-base font-bold text-[#5B1F24]" style={{ fontFamily: "Cinzel, serif" }}>{editing ? `Edit ${editing.code}` : "New Coupon"}</h3>
              <button type="button" onClick={() => setFormOpen(false)} className="p-1.5 rounded-lg hover:bg-gray-100 cursor-pointer"><X size={16} /></button>
            </div>

            <div>
              <label className="block text-xs font-bold text-[#5B1F24] mb-1">Coupon code</label>
              <input
                type="text" placeholder="e.g. DIWALI15" value={form.code}
                onChange={e => setForm({ ...form, code: e.target.value.toUpperCase().replace(/[^A-Z0-9]/g, "") })}
                className={`${inputClass} tracking-wide ${editing ? "bg-gray-50 text-gray-500" : ""}`}
                maxLength={20} minLength={3} required disabled={!!editing}
              />
              {editing
                ? <p className="text-[10px] text-gray-500 mt-1">The code can't change once created. Past uses are recorded against it.</p>
                : <p className="text-[10px] text-gray-500 mt-1">3–20 letters or numbers. Shoppers can type it in any case.</p>}
            </div>

            <div className="grid grid-cols-2 gap-3">
              <div>
                <label className="block text-xs font-bold text-[#5B1F24] mb-1">Discount (%) <span className="text-[10px] font-medium text-gray-500">(max 60%)</span></label>
                <input type="number" placeholder="15" min={1} max={60} step="0.01" value={form.value} onChange={e => setForm({ ...form, value: e.target.value })} className={inputClass} required />
              </div>
              <div>
                <label className="block text-xs font-bold text-[#5B1F24] mb-1">Min. order (₹, optional)</label>
                <input type="number" placeholder="None" min={0} value={form.minimumOrder} onChange={e => setForm({ ...form, minimumOrder: e.target.value })} className={inputClass} />
              </div>
            </div>

            <div>
              <label className="block text-xs font-bold text-[#5B1F24] mb-1">Expires after (optional)</label>
              <input type="date" value={form.expiryDate} onChange={e => setForm({ ...form, expiryDate: e.target.value })} className={inputClass} />
              <p className="text-[10px] text-gray-500 mt-1">Works until the end of this day. Leave empty to never expire.</p>
            </div>

            <div>
              <label className="block text-xs font-bold text-[#5B1F24] mb-1">Text shoppers see (optional)</label>
              <input type="text" placeholder={form.value ? defaultLabel("percent", form.value) : "e.g. 15% OFF for Diwali"} value={form.label} onChange={e => setForm({ ...form, label: e.target.value })} className={inputClass} maxLength={80} />
              <p className="text-[10px] text-gray-500 mt-1">Leave empty to show the text above. It updates by itself if you change the discount.</p>
            </div>

            <label className="flex items-start gap-2 text-xs font-semibold text-[#5B1F24] cursor-pointer">
              <input type="checkbox" className="mt-0.5" checked={form.firstOrderOnly} onChange={e => setForm({ ...form, firstOrderOnly: e.target.checked })} />
              <span>
                First order only
                <span className="block text-[10px] font-medium text-gray-500">Refused to shoppers who already have a confirmed or delivered order.</span>
              </span>
            </label>

            <label className="flex items-center gap-2 text-xs font-semibold text-[#5B1F24] cursor-pointer">
              <input type="checkbox" checked={form.isActive} onChange={e => setForm({ ...form, isActive: e.target.checked })} />
              Active: shoppers can use it now
            </label>

            <div className="flex justify-end gap-2 pt-2">
              <button type="button" onClick={() => setFormOpen(false)} className="px-4 py-2.5 rounded-xl bg-gray-100 hover:bg-gray-200 text-xs font-bold cursor-pointer">Cancel</button>
              <button type="submit" disabled={isSubmitting} className="px-4 py-2.5 rounded-xl bg-[#5B1F24] hover:bg-[#7A2A30] text-white text-xs font-bold disabled:opacity-60 cursor-pointer">
                {isSubmitting ? "Saving..." : editing ? "Save changes" : "Create coupon"}
              </button>
            </div>
          </form>
        </div>
      )}

      <ConfirmModal
        isOpen={!!deleteTarget}
        title="Delete Coupon"
        message={`Delete ${deleteTarget?.code}? Shoppers won't be able to use it. Its past uses stay on the payment records. To pause it instead, switch it off.`}
        confirmText="Delete Coupon"
        onConfirm={handleDelete}
        onClose={() => setDeleteTarget(null)}
        isLoading={isSubmitting}
      />
    </div>
  );
};
