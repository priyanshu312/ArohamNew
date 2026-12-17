// Astrologer dashboard → Wallet: consultations and product commissions, each
// with its status, and the totals for the next Monday payout.
import { RefreshCw } from "lucide-react";
import { SERIF } from "@ishavya/shared-config/theme";
import { FEATURE_ASTRO_WITHDRAW } from "@/config/features";
import { describeAmount, formatInr, STATUS_LABELS, useEarnings, type EarningStatus } from "@/features/astrologer/useEarnings";

const STATUS_STYLES: Record<EarningStatus, string> = {
  waiting: "bg-amber-50 text-amber-800 border-amber-200",
  payable: "bg-emerald-50 text-emerald-800 border-emerald-200",
  paid: "bg-purple-50 text-purple-800 border-purple-200",
  reversed: "bg-gray-100 text-gray-600 border-gray-200",
};

export function EarningsTab() {
  const { items, totals, loading, error, reload } = useEarnings();

  return (
    <div className="p-6 sm:p-8 space-y-6 max-w-5xl mx-auto w-full overflow-y-auto">
      <div className="flex flex-wrap items-start justify-between gap-3">
        <div>
          <h2 className="text-xl font-bold text-[#5B1F24]" style={{ fontFamily: SERIF }}>Earnings</h2>
          <p className="text-xs text-amber-900/70">
            You earn 70% of each consultation and 10% on products you recommend in chat. Payouts go to your bank account every Monday.
          </p>
        </div>
        <div className="flex items-center gap-2">
          <button onClick={reload} className="flex items-center gap-1.5 px-3 py-2 rounded-xl border border-amber-900/20 text-xs font-bold text-[#5B1F24] hover:bg-amber-50">
            <RefreshCw size={13} /> Refresh
          </button>
          <button
            disabled={!FEATURE_ASTRO_WITHDRAW}
            title={FEATURE_ASTRO_WITHDRAW ? undefined : "Coming soon"}
            className="px-4 py-2 rounded-xl font-bold text-xs bg-gradient-to-r from-emerald-600 to-emerald-700 text-white shadow disabled:opacity-50 disabled:cursor-not-allowed"
          >
            Withdraw{FEATURE_ASTRO_WITHDRAW ? "" : " (coming soon)"}
          </button>
        </div>
      </div>

      <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
        <div className="p-5 rounded-3xl bg-white border border-emerald-200">
          <p className="text-xs text-emerald-800 font-bold uppercase tracking-wider mb-1">Next payout</p>
          <h3 className="text-2xl font-black text-emerald-600">{formatInr(totals.payable)}</h3>
          <p className="text-[11px] text-amber-900/60 mt-1">Paid on Monday</p>
        </div>
        <div className="p-5 rounded-3xl bg-white border border-amber-200">
          <p className="text-xs text-amber-800 font-bold uppercase tracking-wider mb-1">Waiting for delivery</p>
          <h3 className="text-2xl font-black text-amber-700">{formatInr(totals.waiting)}</h3>
          <p className="text-[11px] text-amber-900/60 mt-1">Product commissions, payable once delivered</p>
        </div>
        <div className="p-5 rounded-3xl bg-white border border-purple-200">
          <p className="text-xs text-purple-800 font-bold uppercase tracking-wider mb-1">Paid so far</p>
          <h3 className="text-2xl font-black text-purple-700">{formatInr(totals.paid)}</h3>
          <p className="text-[11px] text-amber-900/60 mt-1">Sent to your bank account</p>
        </div>
      </div>

      <div className="bg-white border border-amber-900/15 rounded-3xl p-6">
        <h3 className="text-sm font-bold text-[#5B1F24] mb-4" style={{ fontFamily: SERIF }}>All earnings</h3>
        {error && <p role="alert" className="mb-3 p-3 rounded-xl bg-red-50 border border-red-200 text-xs font-bold text-red-800">{error}</p>}
        {loading ? (
          <p className="p-8 text-center text-xs text-amber-900/60">Loading your earnings…</p>
        ) : items.length === 0 ? (
          <p className="p-8 text-center text-xs text-amber-900/60 bg-amber-50/50 rounded-2xl border border-amber-900/10">
            No earnings yet. Finished consultations and commissions on products you recommend will show here.
          </p>
        ) : (
          <ul className="divide-y divide-amber-900/5">
            {items.map((i) => (
              <li key={`${i.kind}-${i.id}`} className="py-3 flex flex-wrap items-center justify-between gap-2 text-xs">
                <div>
                  <p className="font-bold text-[#4A3E31]">{i.title}</p>
                  <p className="text-[11px] text-amber-900/60">{new Date(i.date).toLocaleString("en-IN", { dateStyle: "medium", timeStyle: "short" })}</p>
                </div>
                <div className="flex items-center gap-3">
                  <span className={`font-bold ${i.status === "reversed" ? "text-gray-400 line-through" : "text-emerald-700"}`}>{describeAmount(i)}</span>
                  <span className={`px-2.5 py-0.5 rounded-full text-[10px] font-bold border ${STATUS_STYLES[i.status]}`}>{STATUS_LABELS[i.status]}</span>
                </div>
              </li>
            ))}
          </ul>
        )}
      </div>
    </div>
  );
}
