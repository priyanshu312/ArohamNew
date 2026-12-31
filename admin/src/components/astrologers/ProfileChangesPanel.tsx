// Astrologers' profile changes waiting for review: photo, display name, bio,
// title, experience, methods, topics and languages. Nothing reaches the live
// profile customers see until it's approved here. A rejection needs a reason,
// which the astrologer sees in their dashboard.
import React, { useEffect, useState } from "react";
import { CheckCircle2, XCircle, RefreshCw } from "lucide-react";
import { adminFetch } from "../../services/apiClient";

interface Change {
  id: string;
  astrologer_id: string;
  field: string;
  old_value: unknown;
  new_value: unknown;
  created_at: string;
  astrologer?: { full_name?: string; email?: string; avatar_url?: string } | null;
}

const FIELD_LABELS: Record<string, string> = {
  avatar_url: "Photo",
  full_name: "Display name",
  bio: "Bio",
  title: "Title",
  experience_years: "Experience (years)",
  specialties: "Methods",
  topics: "Topics",
  languages: "Languages",
};

function Value({ field, value }: { field: string; value: unknown }) {
  if (value === null || value === undefined || value === "") return <span className="text-gray-400">(empty)</span>;
  if (field === "avatar_url") {
    return <img src={String(value)} alt="" className="w-28 h-28 rounded-xl object-cover border border-[#C8A044]" />;
  }
  if (Array.isArray(value)) return <span>{value.join(", ")}</span>;
  return <span className="whitespace-pre-wrap">{String(value)}</span>;
}

export const ProfileChangesPanel: React.FC<{ onChanged?: () => void }> = ({ onChanged }) => {
  const [changes, setChanges] = useState<Change[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [busy, setBusy] = useState<string | null>(null);
  const [reasons, setReasons] = useState<Record<string, string>>({});

  const load = async () => {
    setLoading(true);
    setError("");
    try {
      const res: any = await adminFetch("/astrologers/profile-changes?status=PENDING");
      setChanges(Array.isArray(res?.changes) ? res.changes : []);
    } catch (e: any) {
      setError(e?.message || "Couldn't load profile changes.");
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => { load(); }, []);

  const act = async (id: string, action: "approve" | "reject") => {
    const reason = (reasons[id] || "").trim();
    if (action === "reject" && !reason) {
      setError("Write a reason before rejecting. The astrologer sees it.");
      return;
    }
    setBusy(id);
    setError("");
    try {
      await adminFetch(`/astrologers/profile-changes/${id}/${action}`, {
        method: "POST",
        body: JSON.stringify(action === "reject" ? { reason } : {}),
      });
      setChanges((list) => list.filter((c) => c.id !== id));
      onChanged?.();
    } catch (e: any) {
      setError(e?.message || "That didn't work. Please try again.");
    } finally {
      setBusy(null);
    }
  };

  return (
    <div className="p-4 space-y-4">
      <div className="flex items-center justify-between">
        <p className="text-xs text-amber-900/70 font-medium">
          Customers keep seeing the current profile until you approve a change.
        </p>
        <button onClick={load} className="flex items-center gap-1.5 px-3 py-1.5 rounded-xl border border-[#5B1F24]/20 text-xs font-bold text-[#5B1F24] hover:bg-amber-50">
          <RefreshCw className="w-3.5 h-3.5" /> Refresh
        </button>
      </div>
      {error && <p role="alert" className="p-3 rounded-xl bg-red-50 border border-red-200 text-xs font-bold text-red-800">{error}</p>}
      {loading ? (
        <div className="text-center py-12 text-gray-500 font-semibold">Loading changes…</div>
      ) : changes.length === 0 ? (
        <div className="text-center py-12 text-gray-400 font-semibold">No profile changes waiting for review.</div>
      ) : (
        changes.map((c) => (
          <div key={c.id} className="border border-[#5B1F24]/10 rounded-2xl p-4 space-y-3">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <div>
                <p className="font-bold text-[#5B1F24]">
                  {c.astrologer?.full_name || "Astrologer"} · {FIELD_LABELS[c.field] || c.field}
                </p>
                <p className="text-[10px] text-gray-500">
                  {c.astrologer?.email || c.astrologer_id} · submitted {new Date(c.created_at).toLocaleString("en-IN")}
                </p>
              </div>
            </div>
            <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
              <div className="p-3 rounded-xl bg-[#FAF7F2]">
                <p className="text-[10px] uppercase font-bold text-gray-500 mb-1">Now live</p>
                <Value field={c.field} value={c.old_value} />
              </div>
              <div className="p-3 rounded-xl bg-amber-50 border border-amber-200">
                <p className="text-[10px] uppercase font-bold text-amber-800 mb-1">Requested</p>
                <Value field={c.field} value={c.new_value} />
              </div>
            </div>
            <div className="flex flex-col md:flex-row gap-2 md:items-center">
              <input
                type="text"
                placeholder="Reason, if rejecting (the astrologer sees this)"
                value={reasons[c.id] || ""}
                onChange={(e) => setReasons((r) => ({ ...r, [c.id]: e.target.value }))}
                className="flex-1 bg-[#FAF7F2] border border-[#5B1F24]/20 rounded-xl px-3 py-2 text-xs focus:outline-none focus:border-[#5B1F24]"
              />
              <button
                disabled={busy === c.id}
                onClick={() => act(c.id, "approve")}
                className="flex items-center justify-center gap-1.5 px-4 py-2 rounded-xl bg-emerald-600 text-white text-xs font-bold disabled:opacity-50"
              >
                <CheckCircle2 className="w-3.5 h-3.5" /> Approve
              </button>
              <button
                disabled={busy === c.id}
                onClick={() => act(c.id, "reject")}
                className="flex items-center justify-center gap-1.5 px-4 py-2 rounded-xl bg-red-600 text-white text-xs font-bold disabled:opacity-50"
              >
                <XCircle className="w-3.5 h-3.5" /> Reject
              </button>
            </div>
          </div>
        ))
      )}
    </div>
  );
};
