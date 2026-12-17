// Astrologers' attempts to share phone numbers, emails, UPI IDs or social
// media in consultation chats. The database hides the details from customers
// automatically and records each attempt; this panel shows them per astrologer
// so an admin can warn, suspend or ban (Partner Agreement, section 5).
// Suspending uses the status switch on the Live Astrologers tab.
import React, { useEffect, useState } from "react";
import { RefreshCw, ShieldAlert } from "lucide-react";
import { adminFetch } from "../../services/apiClient";

interface Attempt {
  id: string;
  session_id: string;
  kinds: string[];
  original_text: string;
  created_at: string;
}

interface Row {
  astrologer_id: string;
  total: number;
  recent: number;
  last_at: string;
  attempts: Attempt[];
  astrologer?: { full_name?: string; email?: string; avatar_url?: string; status?: string } | null;
}

const KIND_LABELS: Record<string, string> = {
  phone: "Phone number",
  number: "Long number",
  email: "Email",
  upi: "UPI ID",
  link: "WhatsApp/Telegram/social link",
  handle: "Social handle",
  mention: "Mentions WhatsApp, calling or a number",
};

export const ContactAttemptsPanel: React.FC = () => {
  const [rows, setRows] = useState<Row[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [open, setOpen] = useState<string | null>(null);

  const load = async () => {
    setLoading(true);
    setError("");
    try {
      const res: any = await adminFetch("/astrologers/contact-attempts");
      setRows(Array.isArray(res?.astrologers) ? res.astrologers : []);
    } catch (e: any) {
      setError(e?.message || "Couldn't load contact attempts.");
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => { load(); }, []);

  return (
    <div className="p-4 space-y-4">
      <div className="flex items-center justify-between gap-3">
        <p className="text-xs text-amber-900/70 font-medium">
          Customers never see these details: they're hidden in the chat automatically. Warn first, then suspend or ban
          from the Live Astrologers tab.
        </p>
        <button onClick={load} className="flex items-center gap-1.5 px-3 py-1.5 rounded-xl border border-[#5B1F24]/20 text-xs font-bold text-[#5B1F24] hover:bg-amber-50 shrink-0">
          <RefreshCw className="w-3.5 h-3.5" /> Refresh
        </button>
      </div>
      {error && <p role="alert" className="p-3 rounded-xl bg-red-50 border border-red-200 text-xs font-bold text-red-800">{error}</p>}
      {loading ? (
        <div className="text-center py-12 text-gray-500 font-semibold">Loading contact attempts…</div>
      ) : rows.length === 0 ? (
        <div className="text-center py-12 text-gray-400 font-semibold">No astrologer has tried to share contact details.</div>
      ) : (
        <div className="overflow-x-auto">
          <table className="w-full text-left">
            <thead className="bg-[#FAF7F2] text-amber-900/80 uppercase font-bold border-b border-[#5B1F24]/10">
              <tr>
                <th className="px-4 py-3">Astrologer</th>
                <th className="px-4 py-3">Last 30 days</th>
                <th className="px-4 py-3">Total</th>
                <th className="px-4 py-3">Latest</th>
                <th className="px-4 py-3" />
              </tr>
            </thead>
            <tbody>
              {rows.map((r) => (
                <React.Fragment key={r.astrologer_id}>
                  <tr className="border-b border-[#5B1F24]/5">
                    <td className="px-4 py-3">
                      <p className="font-bold text-[#5B1F24]">{r.astrologer?.full_name || "Astrologer"}</p>
                      <p className="text-[10px] text-gray-500">{r.astrologer?.email || r.astrologer_id}{r.astrologer?.status ? ` · ${r.astrologer.status}` : ""}</p>
                    </td>
                    <td className="px-4 py-3">
                      <span className={`inline-flex items-center gap-1 px-2 py-0.5 rounded-full font-bold ${r.recent > 0 ? "bg-red-50 text-red-700" : "bg-gray-50 text-gray-500"}`}>
                        {r.recent > 0 && <ShieldAlert className="w-3 h-3" />}{r.recent}
                      </span>
                    </td>
                    <td className="px-4 py-3 font-bold">{r.total}</td>
                    <td className="px-4 py-3 text-gray-600">{new Date(r.last_at).toLocaleString("en-IN")}</td>
                    <td className="px-4 py-3 text-right">
                      <button
                        onClick={() => setOpen(open === r.astrologer_id ? null : r.astrologer_id)}
                        className="px-3 py-1.5 rounded-xl border border-[#5B1F24]/20 font-bold text-[#5B1F24] hover:bg-amber-50"
                      >
                        {open === r.astrologer_id ? "Hide messages" : "Review messages"}
                      </button>
                    </td>
                  </tr>
                  {open === r.astrologer_id && (
                    <tr className="bg-[#FAF7F2]">
                      <td colSpan={5} className="px-4 py-3 space-y-2">
                        {r.attempts.map((a) => (
                          <div key={a.id} className="p-3 rounded-xl bg-white border border-[#5B1F24]/10">
                            <p className="text-[10px] text-gray-500 mb-1">
                              {new Date(a.created_at).toLocaleString("en-IN")} · {a.kinds.map((k) => KIND_LABELS[k] || k).join(", ")} · chat {a.session_id.slice(0, 8)}
                            </p>
                            <p className="whitespace-pre-wrap text-gray-800">{a.original_text}</p>
                          </div>
                        ))}
                        {r.total > r.attempts.length && (
                          <p className="text-[10px] text-gray-500">Showing the latest {r.attempts.length} of {r.total}.</p>
                        )}
                      </td>
                    </tr>
                  )}
                </React.Fragment>
              ))}
            </tbody>
          </table>
        </div>
      )}
    </div>
  );
};
