// Weekly astrologer payouts, paid by hand. For each astrologer: what they're
// owed up to Monday 00:00 IST (finished consultations at 70% plus commissions
// on delivered products), their bank details and the items behind it. After
// sending the bank transfer, enter its reference (UTR) and mark it paid: the
// items are then locked to that payout and can never be paid again.
import React, { useEffect, useState } from "react";
import { RefreshCw, Banknote, CheckCircle2 } from "lucide-react";
import { adminFetch } from "../services/apiClient";

interface Item { id: string; title: string; amount: number; date: string }
interface Due {
  astrologer_id: string;
  total: number;
  consultations: Item[];
  commissions: Item[];
  astrologer?: { full_name?: string; email?: string; phone?: string; status?: string } | null;
  bank?: { holder?: string; account?: string; ifsc?: string; pan?: string } | null;
}
interface Payout {
  id: string; astrologer_id: string; amount: number; utr: string; period_end: string; paid_by?: string; created_at: string;
  astrologer?: { full_name?: string } | null;
}

const inr = (n: number) => `₹${Number(n || 0).toLocaleString("en-IN", { maximumFractionDigits: 2 })}`;
const when = (iso: string) => new Date(iso).toLocaleString("en-IN", { dateStyle: "medium", timeStyle: "short" });

export const PayoutsPage: React.FC = () => {
  const [due, setDue] = useState<Due[]>([]);
  const [history, setHistory] = useState<Payout[]>([]);
  const [cutoff, setCutoff] = useState("");
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [notice, setNotice] = useState("");
  const [utr, setUtr] = useState<Record<string, string>>({});
  const [open, setOpen] = useState<string | null>(null);
  const [busy, setBusy] = useState<string | null>(null);

  const load = async () => {
    setLoading(true);
    setError("");
    try {
      const res: any = await adminFetch("/payouts");
      setDue(Array.isArray(res?.due) ? res.due : []);
      setHistory(Array.isArray(res?.history) ? res.history : []);
      setCutoff(res?.cutoff || "");
    } catch (e: any) {
      setError(e?.message || "Couldn't load payouts.");
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => { load(); }, []);

  const markPaid = async (d: Due) => {
    const ref = (utr[d.astrologer_id] || "").trim();
    if (!ref) {
      setError("Enter the bank reference (UTR) of the transfer first.");
      return;
    }
    const name = d.astrologer?.full_name || "this astrologer";
    if (!window.confirm(`Record ${inr(d.total)} paid to ${name} with reference ${ref}?`)) return;
    setBusy(d.astrologer_id);
    setError("");
    setNotice("");
    try {
      await adminFetch("/payouts", {
        method: "POST",
        body: JSON.stringify({
          astrologerId: d.astrologer_id,
          utr: ref,
          transactionIds: d.consultations.map((i) => i.id),
          commissionIds: d.commissions.map((i) => i.id),
        }),
      });
      setNotice(`Recorded ${inr(d.total)} paid to ${name}.`);
      setUtr((u) => ({ ...u, [d.astrologer_id]: "" }));
      await load();
    } catch (e: any) {
      setError(e?.message || "That didn't work. Please refresh and try again.");
    } finally {
      setBusy(null);
    }
  };

  return (
    <div className="space-y-6 text-xs">
      <div className="flex items-center justify-between gap-3">
        <div>
          <h1 className="text-xl font-bold text-[#5B1F24]">Astrologer payouts</h1>
          <p className="text-amber-900/70 font-medium mt-1">
            Paid every Monday by bank transfer. Includes earnings up to {cutoff ? when(cutoff) : "Monday 00:00"} IST: 70% of each
            finished consultation and 10% commission on delivered products. Tax (TDS) is not deducted automatically.
          </p>
        </div>
        <button onClick={load} className="flex items-center gap-1.5 px-3 py-1.5 rounded-xl border border-[#5B1F24]/20 font-bold text-[#5B1F24] hover:bg-amber-50 shrink-0">
          <RefreshCw className="w-3.5 h-3.5" /> Refresh
        </button>
      </div>

      {error && <p role="alert" className="p-3 rounded-xl bg-red-50 border border-red-200 font-bold text-red-800">{error}</p>}
      {notice && <p role="status" className="p-3 rounded-xl bg-emerald-50 border border-emerald-200 font-bold text-emerald-800">{notice}</p>}

      <section className="bg-white border border-[#5B1F24]/10 rounded-2xl shadow-sm overflow-hidden">
        <h2 className="px-4 py-3 font-bold text-[#5B1F24] border-b border-[#5B1F24]/10 flex items-center gap-2">
          <Banknote className="w-4 h-4" /> To pay this week
        </h2>
        {loading ? (
          <div className="text-center py-12 text-gray-500 font-semibold">Loading payouts…</div>
        ) : due.length === 0 ? (
          <div className="text-center py-12 text-gray-400 font-semibold">Nothing to pay this week.</div>
        ) : (
          <div className="divide-y divide-[#5B1F24]/10">
            {due.map((d) => (
              <div key={d.astrologer_id} className="p-4 space-y-3">
                <div className="flex flex-wrap items-start justify-between gap-3">
                  <div>
                    <p className="font-bold text-sm text-[#5B1F24]">{d.astrologer?.full_name || "Astrologer"}</p>
                    <p className="text-[10px] text-gray-500">{d.astrologer?.email || d.astrologer_id}{d.astrologer?.phone ? ` · ${d.astrologer.phone}` : ""}</p>
                  </div>
                  <p className="text-xl font-black text-emerald-700">{inr(d.total)}</p>
                </div>
                <div className="p-3 rounded-xl bg-[#FAF7F2] grid grid-cols-1 md:grid-cols-4 gap-2">
                  <p><span className="text-gray-500">Account holder</span><br /><b>{d.bank?.holder || "—"}</b></p>
                  <p><span className="text-gray-500">Account number</span><br /><b className="font-mono">{d.bank?.account || "—"}</b></p>
                  <p><span className="text-gray-500">IFSC</span><br /><b className="font-mono">{d.bank?.ifsc || "—"}</b></p>
                  <p><span className="text-gray-500">PAN</span><br /><b className="font-mono">{d.bank?.pan || "—"}</b></p>
                </div>
                <button onClick={() => setOpen(open === d.astrologer_id ? null : d.astrologer_id)} className="font-bold text-[#5B1F24] underline">
                  {open === d.astrologer_id ? "Hide" : "Show"} {d.consultations.length} consultation(s) and {d.commissions.length} commission(s)
                </button>
                {open === d.astrologer_id && (
                  <ul className="space-y-1">
                    {[...d.consultations, ...d.commissions].map((i) => (
                      <li key={i.id} className="flex justify-between gap-3 px-3 py-1.5 rounded-lg bg-white border border-[#5B1F24]/10">
                        <span>{i.title} · <span className="text-gray-500">{when(i.date)}</span></span>
                        <b>{inr(i.amount)}</b>
                      </li>
                    ))}
                  </ul>
                )}
                <div className="flex flex-col md:flex-row gap-2 md:items-center">
                  <input
                    type="text"
                    placeholder="Bank reference (UTR) of the transfer"
                    value={utr[d.astrologer_id] || ""}
                    onChange={(e) => setUtr((u) => ({ ...u, [d.astrologer_id]: e.target.value }))}
                    className="flex-1 bg-[#FAF7F2] border border-[#5B1F24]/20 rounded-xl px-3 py-2 focus:outline-none focus:border-[#5B1F24]"
                  />
                  <button
                    disabled={busy === d.astrologer_id}
                    onClick={() => markPaid(d)}
                    className="flex items-center justify-center gap-1.5 px-4 py-2 rounded-xl bg-emerald-600 text-white font-bold disabled:opacity-50"
                  >
                    <CheckCircle2 className="w-3.5 h-3.5" /> Mark as paid
                  </button>
                </div>
              </div>
            ))}
          </div>
        )}
      </section>

      <section className="bg-white border border-[#5B1F24]/10 rounded-2xl shadow-sm overflow-hidden">
        <h2 className="px-4 py-3 font-bold text-[#5B1F24] border-b border-[#5B1F24]/10">Recent payouts</h2>
        {history.length === 0 ? (
          <div className="text-center py-8 text-gray-400 font-semibold">No payouts recorded yet.</div>
        ) : (
          <table className="w-full text-left">
            <thead className="bg-[#FAF7F2] text-amber-900/80 uppercase font-bold">
              <tr>
                <th className="px-4 py-2">Astrologer</th>
                <th className="px-4 py-2">Amount</th>
                <th className="px-4 py-2">UTR</th>
                <th className="px-4 py-2">Paid on</th>
                <th className="px-4 py-2">By</th>
              </tr>
            </thead>
            <tbody>
              {history.map((h) => (
                <tr key={h.id} className="border-t border-[#5B1F24]/5">
                  <td className="px-4 py-2 font-bold">{h.astrologer?.full_name || h.astrologer_id}</td>
                  <td className="px-4 py-2">{inr(h.amount)}</td>
                  <td className="px-4 py-2 font-mono">{h.utr}</td>
                  <td className="px-4 py-2">{when(h.created_at)}</td>
                  <td className="px-4 py-2">{h.paid_by || "—"}</td>
                </tr>
              ))}
            </tbody>
          </table>
        )}
      </section>
    </div>
  );
};
