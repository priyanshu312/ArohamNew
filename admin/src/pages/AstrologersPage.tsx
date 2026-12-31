import React, { useState, useEffect } from "react";
import {
  Users,
  Search,
  CheckCircle2,
  XCircle,
  Clock,
  Video,
  FileText,
  Calendar,
  Sparkles,
  Eye,
  Plus,
  MessageSquare,
  ShieldCheck,
  Award,
  BookOpen,
  History,
  AlertTriangle,
  UserX,
  PhoneCall,
  ChevronRight,
  ExternalLink,
  Trash2,
  Lock,
  Unlock,
  RefreshCw
} from "lucide-react";
import { adminFetch } from "../services/apiClient";
import { ProfileChangesPanel } from "../components/astrologers/ProfileChangesPanel";
import { ContactAttemptsPanel } from "../components/astrologers/ContactAttemptsPanel";
import { API_BASE_URL } from "../config/apiConfig";

// Per-minute chat isn't offered (slot booking only). Kept, not deleted:
// set to true to show the per-minute price again.
const SHOW_PER_MINUTE = false;

const DEFAULT_PHOTO = "https://images.unsplash.com/photo-1544005313-94ddf0286df2?fm=webp&q=80";

// Why an approved astrologer isn't shown to customers (backend listingStatus).
const MISSING_LABEL: Record<string, string> = {
  approval: "Not approved",
  blocked: "Blocked",
  bio: "Needs a bio",
  slots: "Needs weekly slots",
};

/** "On the site" or what is missing, for an approved astrologer. */
const SiteStatus: React.FC<{ listed?: boolean; missing?: string[] }> = ({ listed, missing }) => {
  if (listed) {
    return <span className="px-2 py-0.5 rounded-full text-[9px] font-bold bg-emerald-50 text-emerald-800 border border-emerald-200">On the site</span>;
  }
  // "approval" and "blocked" already show in the status pill next to this.
  const why = (missing || []).filter((m) => m !== "approval" && m !== "blocked").map((m) => MISSING_LABEL[m] || m);
  if (!why.length) return null;
  return <span className="px-2 py-0.5 rounded-full text-[9px] font-bold bg-amber-50 text-amber-900 border border-amber-200">Hidden: {why.join(", ")}</span>;
};

type Summary = Partial<Record<"applications" | "approved" | "listed" | "notListed" | "rejected" | "blocked" | "profileChanges" | "contactAttempts", number>>;

type TabType =
  | "APPLICATIONS"
  | "ROUND_1"
  | "ROUND_2"
  | "VERIFICATION"
  | "APPROVED"
  | "LIVE"
  | "REJECTED"
  | "INACTIVE"
  | "CALENDAR"
  | "LOGS"
  | "PROFILE_CHANGES"
  | "CONTACT_ATTEMPTS";

export const AstrologersPage: React.FC = () => {
  const [activeTab, setActiveTab] = useState<TabType>("APPLICATIONS");
  const [search, setSearch] = useState("");
  const [loading, setLoading] = useState(true);
  const [applications, setApplications] = useState<any[]>([]);
  const [liveAstrologers, setLiveAstrologers] = useState<any[]>([]);
  const [summary, setSummary] = useState<Summary>({});

  const loadSummary = async () => {
    try {
      const res = await adminFetch("/astrologers/summary");
      if (res?.summary) setSummary(res.summary);
    } catch (e) {}
  };
  const [historyLogs, setHistoryLogs] = useState<any[]>([]);
  const [scheduledCalendar, setScheduledCalendar] = useState<any[]>([]);

  // Dossier inspector modal
  const [selectedAppId, setSelectedAppId] = useState<string | null>(null);
  const [dossier, setDossier] = useState<any | null>(null);
  const [dossierTab, setDossierTab] = useState<"INFO" | "DOCS" | "INTERVIEWS" | "NOTES" | "STATUS" | "ACTIVATE">("INFO");
  const [dossierLoading, setDossierLoading] = useState(false);

  // Notes, Rejection, Pricing states
  const [noteText, setNoteText] = useState("");
  const [docRejectionReason, setDocRejectionReason] = useState("");

  const [interviewForm, setInterviewForm] = useState({
    roundNumber: 1,
    roundType: "PHONE",
    scheduledDate: "",
    scheduledTime: "",
    meetingLink: "",
    interviewerName: "Ishavya Senior Evaluator"
  });

  const [evalForm, setEvalForm] = useState({
    interviewId: "",
    scoreCommunication: 8,
    scoreKnowledge: 8,
    scoreConfidence: 8,
    scorePracticalReading: 8,
    scoreClientHandling: 8,
    result: "PASS",
    remarks: ""
  });

  const [pricingForm, setPricingForm] = useState({
    pricePerMin: 25,
    commissionPct: 30, // Ishavya's share; astrologers keep 70% (Astrologer Partner Agreement)
    isFeatured: false
  });

  const loadData = async (showSpinner = true) => {
    if (showSpinner) setLoading(true);
    try {
      const [onboardingResult, liveResult] = await Promise.allSettled([
        adminFetch("/onboarding/applications"),
        adminFetch("/astrologers"),
      ]);

      let apps: any[] = onboardingResult.status === "fulfilled"
        ? (onboardingResult.value.applications || [])
        : [];

      // Fallback: merge with any applications saved in LocalStorage
      try {
        const localCurrent = localStorage.getItem("Ishavya_astro_onboarding_app_current");
        if (localCurrent) {
          const parsed = JSON.parse(localCurrent);
          if (parsed && parsed.id) {
            const idx = apps.findIndex(a => a.id === parsed.id);
            if (idx !== -1) apps[idx] = parsed;
            else apps.unshift(parsed);
          }
        }
      } catch (err) {}

      setApplications(apps);

      if (liveResult.status === "fulfilled" && liveResult.value?.success && liveResult.value.astrologers) {
        setLiveAstrologers(liveResult.value.astrologers);
      }
    } catch (err) {
      console.error("Failed to load astrologers/applications data:", err);
    } finally {
      if (showSpinner) setLoading(false);
    }
  };

  const loadLogs = async (appsList: any[]) => {
    if (!appsList.length) return;
    const logsList: any[] = [];
    await Promise.allSettled(
      appsList.map(async (app) => {
        const detailData = await adminFetch(`/onboarding/applications/${app.id}`);
        if (detailData.history?.length) {
          detailData.history.forEach((hist: any) => {
            logsList.push({
              ...hist,
              candidateName: app.display_name || app.full_name,
              appNumber: app.application_number,
            });
          });
        }
      })
    );
    setHistoryLogs(logsList.sort((a, b) => (b.created_at > a.created_at ? 1 : -1)));
  };

  useEffect(() => {
    loadData(true);
    loadSummary();
  }, []);

  useEffect(() => {
    if (activeTab === "LOGS" && applications.length > 0 && historyLogs.length === 0) {
      loadLogs(applications);
    }
  }, [activeTab, applications.length]);

  const openDossier = async (id: string) => {
    setSelectedAppId(id);
    setDossierLoading(true);
    try {
      const data = await adminFetch(`/onboarding/applications/${id}`);
      if (data?.application) {
        setDossier(data);
        setDossierTab("INFO");
      }
    } catch (e) {
      console.error(e);
    } finally {
      setDossierLoading(false);
    }
  };

  const syncLocalStorageApp = (appId: string, updates: Record<string, any>) => {
    try {
      const localStr = localStorage.getItem("Ishavya_astro_onboarding_app_current");
      if (localStr) {
        const parsed = JSON.parse(localStr);
        if (parsed && (parsed.id === appId || !appId)) {
          const updated = { ...parsed, ...updates };
          localStorage.setItem("Ishavya_astro_onboarding_app_current", JSON.stringify(updated));
          localStorage.setItem(`Ishavya_astro_onboarding_app_${parsed.id}`, JSON.stringify(updated));
          window.dispatchEvent(new Event("storage"));
        }
      }
    } catch (e) {}
  };

  const handleStatusChange = async (toStatus: string) => {
    if (!selectedAppId) return;
    const name = dossier?.application?.display_name || dossier?.application?.full_name || "this astrologer";
    let reason = "Hiring decision update";
    if (toStatus === "APPROVED") {
      if (!confirm(`Approve ${name}?\n\nTheir profile is published and they get an email asking them to add weekly slots. Customers see them once they have a bio and at least one slot.`)) return;
      reason = "Approved";
    } else if (toStatus === "REJECTED") {
      const given = prompt(`Why is ${name}'s application rejected?\n\nThey receive this reason by email.`);
      if (given === null) return;
      if (!given.trim()) return alert("Please give a reason. The astrologer receives it by email.");
      reason = given.trim();
    }
    try {
      await adminFetch(`/onboarding/applications/${selectedAppId}/status`, {
        method: "PATCH",
        body: JSON.stringify({ toStatus, reason })
      });
      syncLocalStorageApp(selectedAppId, { status: toStatus });
      openDossier(selectedAppId);
      loadData();
      loadSummary();
    } catch (e: any) {
      alert(e?.message || "That didn't work. Please try again.");
    }
  };

  const handleReviewDoc = async (docId: string, status: string) => {
    if (!selectedAppId) return;
    try {
      await adminFetch(`/onboarding/applications/${selectedAppId}/documents/${docId}/review`, {
        method: "POST",
        body: JSON.stringify({ status, rejectionReason: docRejectionReason })
      });
      setDocRejectionReason("");
      openDossier(selectedAppId);
    } catch (e) {
      console.error(e);
    }
  };

  const handleAddNote = async () => {
    if (!selectedAppId || !noteText.trim()) return;
    try {
      await adminFetch(`/onboarding/applications/${selectedAppId}/notes`, {
        method: "POST",
        body: JSON.stringify({ note: noteText.trim() })
      });
      setNoteText("");
      openDossier(selectedAppId);
    } catch (e) {
      console.error(e);
    }
  };

  const handleScheduleInterview = async () => {
    if (!selectedAppId) return;
    try {
      await adminFetch(`/onboarding/applications/${selectedAppId}/interviews`, {
        method: "POST",
        body: JSON.stringify(interviewForm)
      });
      alert("Interview scheduled successfully!");
      openDossier(selectedAppId);
      loadData();
    } catch (e) {
      console.error(e);
    }
  };

  const handleRecordEvaluation = async () => {
    if (!selectedAppId || !evalForm.interviewId) return;
    try {
      await adminFetch(`/onboarding/applications/${selectedAppId}/interviews/${evalForm.interviewId}`, {
        method: "PATCH",
        body: JSON.stringify(evalForm)
      });
      alert("Evaluation score submitted successfully!");
      openDossier(selectedAppId);
      loadData();
    } catch (e) {
      console.error(e);
    }
  };

  const handleActivateGoLive = async () => {
    if (!selectedAppId) return;
    syncLocalStorageApp(selectedAppId, { status: "APPROVED", is_live: true, price_per_min: pricingForm.pricePerMin });
    try {
      await adminFetch(`/onboarding/applications/${selectedAppId}/activate`, {
        method: "POST",
        body: JSON.stringify(pricingForm)
      });
      alert("🎉 Astrologer has been activated and is now LIVE!");
      openDossier(selectedAppId);
      loadData();
    } catch (e) {
      console.error(e);
    }
  };

  // Block / unblock (optimistic UI — no full reload spinner). Blocking hides
  // the astrologer from customers at once; paid bookings stay booked.
  const handleToggleStatus = async (astrologer: any) => {
    const blocking = astrologer.status !== "BLOCKED";
    const name = astrologer.fullName || astrologer.name || "this astrologer";
    let reason = "";
    if (blocking) {
      const upcoming = Number(astrologer.upcomingBookings) || 0;
      const given = prompt(
        `Block ${name}? They disappear from the site and can't take new bookings.` +
        (upcoming ? `\n\nThey have ${upcoming} upcoming paid booking${upcoming === 1 ? "" : "s"}. Those stay booked: contact the customers and refund by hand if needed.` : "") +
        "\n\nReason (kept in the activity log):"
      );
      if (given === null) return;
      if (!given.trim()) return alert("Please give a reason for blocking.");
      reason = given.trim();
    } else if (!confirm(`Unblock ${name}? They appear on the site again if they have a bio and weekly slots.`)) {
      return;
    }
    const nextStatus = blocking ? "BLOCKED" : "ACTIVE";
    try {
      await adminFetch(`/astrologers/${astrologer.id}/status`, {
        method: "PATCH",
        body: JSON.stringify({ status: nextStatus, reason })
      });
      setLiveAstrologers(prev => prev.map(a => a.id === astrologer.id ? { ...a, status: nextStatus } : a));
      loadData(false);
      loadSummary();
    } catch (err: any) {
      alert(err.message || "Failed to update status");
    }
  };

  const BlockButton: React.FC<{ astro: any }> = ({ astro }) => (
    <button
      onClick={() => handleToggleStatus(astro)}
      className={`px-2.5 py-1 rounded-lg text-[10px] font-bold border flex items-center gap-1 ${astro.status === "BLOCKED"
        ? "bg-white text-emerald-700 border-emerald-300 hover:bg-emerald-50"
        : "bg-white text-red-700 border-red-200 hover:bg-red-50"}`}
      title={astro.status === "BLOCKED" ? "Show them on the site again" : "Hide them from customers and stop new bookings"}
    >
      {astro.status === "BLOCKED" ? <><Unlock className="w-3.5 h-3.5" /> Unblock</> : <><Lock className="w-3.5 h-3.5" /> Block</>}
    </button>
  );

  const liveById = (id: string) => liveAstrologers.find((a) => a.id === id);

  const handleDeleteAstrologer = async (astro: any) => {
    if (!confirm(`Are you sure you want to delete astrologer "${astro.fullName || astro.name}"?`)) return;
    try {
      await adminFetch(`/astrologers/${astro.id}`, { method: "DELETE" });
      setLiveAstrologers(prev => prev.filter(a => a.id !== astro.id));
      loadSummary();
    } catch (err: any) {
      alert(err.message || "Failed to delete");
    }
  };

  const handleTogglePremium = async (astro: any) => {
    const next = !astro.isPremium;
    if (!confirm(next
      ? `Mark "${astro.fullName || astro.name}" as Premium? Seekers will then book paid 30-minute slots with them instead of chatting instantly.`
      : `Remove Premium from "${astro.fullName || astro.name}"? Already-paid bookings stay booked.`)) return;
    try {
      await adminFetch(`/astrologers/${astro.id}/premium`, {
        method: "PATCH",
        body: JSON.stringify({ isPremium: next })
      });
      setLiveAstrologers(prev => prev.map(a => a.id === astro.id ? { ...a, isPremium: next } : a));
    } catch (err: any) {
      alert(err.message || "Failed to update Premium");
    }
  };


  // Tab filtering logic
  const getFilteredData = () => {
    let list = applications;
    if (activeTab === "APPLICATIONS") {
      list = applications.filter((a) => ["SUBMITTED", "PENDING_REVIEW", "UNDER_REVIEW", "SHORTLISTED", "ON_HOLD"].includes(a.status));
    } else if (activeTab === "ROUND_1") {
      list = applications.filter((a) => a.status === "INTERVIEW_ROUND_1");
    } else if (activeTab === "ROUND_2") {
      list = applications.filter((a) => a.status === "INTERVIEW_ROUND_2");
    } else if (activeTab === "VERIFICATION") {
      list = applications.filter((a) => ["DOCUMENTS_PENDING", "NEED_MORE_DOCUMENTS"].includes(a.status));
    } else if (activeTab === "APPROVED") {
      list = applications.filter((a) => a.status === "APPROVED");
    } else if (activeTab === "REJECTED") {
      list = applications.filter((a) => a.status === "REJECTED");
    } else if (activeTab === "INACTIVE") {
      list = [];
    }

    if (search.trim()) {
      const q = search.toLowerCase();
      list = list.filter(
        (a) =>
          (a.full_name || "").toLowerCase().includes(q) ||
          (a.display_name || "").toLowerCase().includes(q) ||
          (a.email || "").toLowerCase().includes(q) ||
          (a.mobile || "").includes(q)
      );
    }
    return list;
  };

  const getFilteredLiveAstrologers = () => {
    const pool = activeTab === "INACTIVE" ? liveAstrologers.filter((a) => a.status === "BLOCKED") : liveAstrologers;
    const filtered = search.trim()
      ? pool.filter((a) => {
          const q = search.toLowerCase();
          return (
            (a.fullName || "").toLowerCase().includes(q) ||
            (a.phone || "").includes(q) ||
            (a.title || "").toLowerCase().includes(q)
          );
        })
      : pool;

    return [...filtered].sort((a, b) => {
      const ta = a.createdAt ? new Date(a.createdAt).getTime() : 0;
      const tb = b.createdAt ? new Date(b.createdAt).getTime() : 0;
      if (ta !== tb) return ta - tb;
      return String(a.id).localeCompare(String(b.id));
    });
  };

  return (
    <div className="space-y-6 text-[#3C3024] font-sans">
      <div className="flex flex-col md:flex-row md:items-center justify-between gap-4 bg-white border border-[#5B1F24]/10 p-6 rounded-2xl shadow-sm">
        <div>
          <h2 className="text-xl font-bold text-[#5B1F24] font-serif flex items-center gap-2">
            <Award className="w-5 h-5 text-[#C8A044]" /> Astrologer Management Console
          </h2>
          <p className="text-xs text-amber-900/60 font-medium mt-0.5">
            Manage applicant vetting, schedule phone/video interviews, verify documents & monitor active profiles
          </p>
        </div>

        <div className="flex items-center gap-3">
          <div className="relative">
            <Search className="w-4 h-4 text-gray-400 absolute left-3 top-2.5" />
            <input
              type="text"
              placeholder="Search by name, email, phone..."
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              className="bg-[#FAF7F2] border border-[#5B1F24]/20 rounded-xl pl-9 pr-4 py-1.5 text-xs text-[#3C3024] focus:outline-none focus:border-[#5B1F24] w-64 font-semibold"
            />
          </div>
        </div>
      </div>

      {/* Tabs — Simplified onboarding flow: Applications -> Approved / Rejected.
          Round 1, Round 2, Verification & Interview Calendar are intentionally hidden
          (kept commented below so future developers can re-enable multi-round vetting). */}
      <div className="flex overflow-x-auto gap-2 border-b border-[#5B1F24]/10 pb-2 scrollbar-none">
        {[
          { id: "APPLICATIONS", label: "Applications", count: summary.applications, urgent: true },
          // { id: "ROUND_1", label: "Round 1" },
          // { id: "ROUND_2", label: "Round 2" },
          // { id: "VERIFICATION", label: "Verification" },
          { id: "APPROVED", label: "Approved", count: summary.approved },
          { id: "LIVE", label: "All astrologers", count: summary.listed, countLabel: "on the site" },
          { id: "REJECTED", label: "Rejected", count: summary.rejected },
          { id: "INACTIVE", label: "Blocked", count: summary.blocked },
          { id: "PROFILE_CHANGES", label: "Profile changes", count: summary.profileChanges, urgent: true },
          { id: "CONTACT_ATTEMPTS", label: "Contact attempts", count: summary.contactAttempts, urgent: true, countLabel: "in the last 30 days" },
          // { id: "CALENDAR", label: "Interview Calendar", icon: Calendar },
          { id: "LOGS", label: "Activity Logs", icon: History }
        ].map((tab: { id: string; label: string; icon?: any; count?: number; urgent?: boolean; countLabel?: string }) => {
          const Icon = tab.icon;
          const count = tab.count || 0;
          return (
            <button
              key={tab.id}
              onClick={() => setActiveTab(tab.id as TabType)}
              className={`px-4 py-2 rounded-xl text-xs font-semibold whitespace-nowrap transition-all flex items-center gap-1.5 ${
                activeTab === tab.id
                  ? "bg-[#5B1F24] text-white font-bold shadow-sm"
                  : "bg-white text-amber-900/70 border border-[#5B1F24]/10 hover:bg-amber-50"
              }`}
            >
              {Icon && <Icon className="w-3.5 h-3.5" />}
              {tab.label}
              {count > 0 && (
                <span
                  title={`${count} ${tab.countLabel || (tab.urgent ? "waiting for you" : "")}`.trim()}
                  className={`min-w-[18px] px-1.5 py-0.5 rounded-full text-[9px] font-extrabold leading-none ${tab.urgent
                    ? "bg-amber-400 text-[#3C1A10]"
                    : activeTab === tab.id ? "bg-white/25 text-white" : "bg-[#5B1F24]/10 text-[#5B1F24]"}`}
                >
                  {count}{tab.id === "LIVE" ? " on site" : ""}
                </span>
              )}
            </button>
          );
        })}
      </div>

      {/* Main List tables */}
      <div className="bg-white border border-[#5B1F24]/10 rounded-2xl shadow-sm overflow-hidden text-xs">
        {activeTab === "PROFILE_CHANGES" ? (
          <ProfileChangesPanel onChanged={() => { loadSummary(); loadData(false); }} />
        ) : activeTab === "CONTACT_ATTEMPTS" ? (
          <ContactAttemptsPanel />
        ) : loading ? (
          <div className="text-center py-12 text-gray-500 font-semibold">Synchronizing records...</div>
        ) : activeTab === "LIVE" || activeTab === "INACTIVE" ? (
          <div className="overflow-x-auto">
            <table className="w-full text-left">
              <thead className="bg-[#FAF7F2] text-amber-900/80 uppercase font-bold border-b border-[#5B1F24]/10">
                <tr>
                  <th className="p-4">Astrologer</th>
                  <th className="p-4">Email</th>
                  <th className="p-4">Phone</th>
                  <th className="p-4">Rating</th>
                  <th className="p-4">Price</th>
                  <th className="p-4">Premium</th>
                  <th className="p-4">Status</th>
                  <th className="p-4 text-right">Actions</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-gray-100 font-medium">
                {getFilteredLiveAstrologers().length === 0 ? (
                  <tr>
                    <td colSpan={8} className="p-8 text-center text-gray-400">{activeTab === "INACTIVE" ? "No blocked astrologers." : "No astrologers yet."}</td>
                  </tr>
                ) : (
                  getFilteredLiveAstrologers().map((astro) => (
                    <tr key={astro.id} className="hover:bg-amber-50/20">
                      <td className="p-4 flex items-center gap-3">
                        <img
                          src={astro.imageUrl || DEFAULT_PHOTO}
                          onError={(e) => { e.currentTarget.src = DEFAULT_PHOTO; }}
                          alt=""
                          className="w-8 h-8 rounded-full object-cover border border-[#C8A044]"
                        />
                        <div>
                          <p className="font-bold text-[#5B1F24]">{astro.fullName || astro.name}</p>
                          <p className="text-[10px] text-gray-450">{astro.title}</p>
                        </div>
                      </td>
                      <td className="p-4 font-semibold text-gray-650">{astro.email}</td>
                      <td className="p-4 font-semibold text-gray-650">{astro.phone}</td>
                      <td className="p-4 font-bold text-[#C8A044]">{astro.rating ? `${Number(astro.rating).toFixed(1)} ★` : <span className="text-gray-500 font-semibold">New</span>}</td>
                      <td className="p-4 font-semibold text-gray-700">
                        <p className="font-bold text-[#5B1F24]">₹{astro.consultationFee}/30 min</p>
                        {SHOW_PER_MINUTE && <p className="text-[10px] text-gray-500">₹{astro.pricePerMin || 20}/min chat</p>}
                        <p className="text-[10px] text-gray-500">{astro.weeklySlots || 0} slot{astro.weeklySlots === 1 ? "" : "s"} a week</p>
                      </td>
                      <td className="p-4">
                        <button
                          onClick={() => handleTogglePremium(astro)}
                          title={astro.isPremium ? "Remove Premium" : "Mark as Premium"}
                          className={`px-2.5 py-1 rounded-full text-[10px] font-bold border transition-colors ${astro.isPremium ? "bg-amber-500 text-white border-amber-500 hover:bg-amber-600" : "bg-white text-gray-500 border-gray-300 hover:bg-amber-50"}`}
                        >
                          {astro.isPremium ? "★ Premium" : "Make Premium"}
                        </button>
                      </td>
                      <td className="p-4">
                        <div className="flex flex-col items-start gap-1">
                          <span className={`px-2 py-0.5 rounded-full text-[9px] font-bold ${astro.status === "ACTIVE" ? "bg-emerald-50 text-emerald-800 border border-emerald-200" : "bg-red-50 text-red-800 border border-red-200"}`}>
                            {astro.status}
                          </span>
                          <SiteStatus listed={astro.listed} missing={astro.missing} />
                          {astro.upcomingBookings > 0 && <span className="text-[10px] text-gray-500">{astro.upcomingBookings} upcoming booking{astro.upcomingBookings === 1 ? "" : "s"}</span>}
                        </div>
                      </td>
                      <td className="p-4 text-right flex items-center justify-end gap-2">
                        <BlockButton astro={astro} />
                        <button
                          onClick={() => handleDeleteAstrologer(astro)}
                          className="p-1.5 hover:bg-red-50 rounded-lg text-red-600"
                          title="Delete Account"
                        >
                          <Trash2 className="w-4 h-4" />
                        </button>
                      </td>
                    </tr>
                  ))
                )}
              </tbody>
            </table>
          </div>
        ) : activeTab === "CALENDAR" ? (
          <div className="overflow-x-auto">
            <table className="w-full text-left">
              <thead className="bg-[#FAF7F2] text-amber-900/80 uppercase font-bold border-b border-[#5B1F24]/10">
                <tr>
                  <th className="p-4">Candidate</th>
                  <th className="p-4">App Number</th>
                  <th className="p-4">Round</th>
                  <th className="p-4">Scheduled Date</th>
                  <th className="p-4">Scheduled Time</th>
                  <th className="p-4">Meeting Link</th>
                  <th className="p-4">Interviewer</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-gray-100 font-medium">
                {scheduledCalendar.length === 0 ? (
                  <tr>
                    <td colSpan={7} className="p-8 text-center text-gray-400">No scheduled interviews found.</td>
                  </tr>
                ) : (
                  scheduledCalendar.map((iv) => (
                    <tr key={iv.id} className="hover:bg-amber-50/20">
                      <td className="p-4 font-bold text-[#5B1F24]">{iv.candidateName}</td>
                      <td className="p-4 font-mono font-bold text-amber-800">{iv.appNumber}</td>
                      <td className="p-4">
                        <span className="px-2 py-0.5 rounded bg-amber-100 text-amber-900 font-bold">
                          Round {iv.round_number} ({iv.round_type})
                        </span>
                      </td>
                      <td className="p-4 font-bold">{iv.scheduled_date}</td>
                      <td className="p-4 font-semibold text-gray-700">{iv.scheduled_time}</td>
                      <td className="p-4">
                        {iv.meeting_link ? (
                          <a href={iv.meeting_link} target="_blank" rel="noreferrer" className="text-[#5B1F24] font-bold underline flex items-center gap-1">
                            Join Meet <ExternalLink className="w-3.5 h-3.5" />
                          </a>
                        ) : "N/A"}
                      </td>
                      <td className="p-4 text-gray-600 font-semibold">{iv.interviewer_name}</td>
                    </tr>
                  ))
                )}
              </tbody>
            </table>
          </div>
        ) : activeTab === "LOGS" ? (
          <div className="overflow-x-auto">
            <table className="w-full text-left">
              <thead className="bg-[#FAF7F2] text-amber-900/80 uppercase font-bold border-b border-[#5B1F24]/10">
                <tr>
                  <th className="p-4">Candidate</th>
                  <th className="p-4">App Number</th>
                  <th className="p-4">Transition</th>
                  <th className="p-4">Reason / Notes</th>
                  <th className="p-4">Timestamp</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-gray-100 font-medium">
                {historyLogs.length === 0 ? (
                  <tr>
                    <td colSpan={5} className="p-8 text-center text-gray-400">No activity logs found.</td>
                  </tr>
                ) : (
                  historyLogs.map((log) => (
                    <tr key={log.id} className="hover:bg-amber-50/20">
                      <td className="p-4 font-bold text-[#5B1F24]">{log.candidateName}</td>
                      <td className="p-4 font-mono font-bold text-amber-800">{log.appNumber}</td>
                      <td className="p-4">
                        <span className="px-2 py-0.5 rounded bg-gray-100 text-gray-700 text-[10px] font-bold">
                          {log.from_status} → {log.to_status}
                        </span>
                      </td>
                      <td className="p-4 text-gray-700 italic">"{log.reason || "No remarks logged"}"</td>
                      <td className="p-4 text-[10px] text-gray-500 font-semibold">
                        {new Date(log.created_at).toLocaleString()}
                      </td>
                    </tr>
                  ))
                )}
              </tbody>
            </table>
          </div>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full text-left">
              <thead className="bg-[#FAF7F2] text-amber-900/80 uppercase font-bold border-b border-[#5B1F24]/10">
                <tr>
                  <th className="p-4">Candidate</th>
                  <th className="p-4">Phone</th>
                  <th className="p-4">Experience</th>
                  <th className="p-4">Expertise</th>
                  <th className="p-4">Languages</th>
                  <th className="p-4">Current Stage</th>
                  <th className="p-4 text-right">Actions</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-gray-100 font-medium">
                {getFilteredData().length === 0 ? (
                  <tr>
                    <td colSpan={7} className="p-8 text-center text-gray-400">No candidates found in this stage.</td>
                  </tr>
                ) : (
                  getFilteredData().map((app) => (
                    <tr key={app.id} className="hover:bg-amber-50/20">
                      <td className="p-4 flex items-center gap-3">
                        <img
                          src={app.live_avatar_url || app.profile_picture_url || DEFAULT_PHOTO}
                          onError={(e) => { e.currentTarget.src = DEFAULT_PHOTO; }}
                          alt=""
                          className="w-8 h-8 rounded-full object-cover border border-[#C8A044]"
                        />
                        <div>
                          <p className="font-bold text-[#5B1F24]">{app.display_name || app.full_name}</p>
                          <p className="text-[10px] text-amber-800 font-mono font-bold">{app.application_number}</p>
                        </div>
                      </td>
                      <td className="p-4 font-mono font-semibold text-gray-650">{app.mobile || "N/A"}</td>
                      <td className="p-4 font-bold text-gray-700">{app.years_experience || 0} Years</td>
                      <td className="p-4">
                        <div className="flex flex-wrap gap-1 max-w-xs">
                          {(app.primary_expertise || []).slice(0, 2).map((exp: string) => (
                            <span key={exp} className="px-2 py-0.5 rounded bg-amber-50 text-[#5B1F24] text-[10px] font-bold border border-[#5B1F24]/10">
                              {exp}
                            </span>
                          ))}
                        </div>
                      </td>
                      <td className="p-4 text-gray-650 font-semibold">{app.languages?.join(", ")}</td>
                      <td className="p-4">
                        <div className="flex flex-col items-start gap-1">
                          <span className="px-2.5 py-0.5 rounded-full text-[9px] font-extrabold bg-amber-100 text-[#5B1F24] border border-[#C8A044]/30">
                            {app.status}
                          </span>
                          {["APPROVED", "ACTIVATED"].includes(String(app.status).toUpperCase()) && (
                            <SiteStatus listed={app.listed} missing={app.missing} />
                          )}
                        </div>
                      </td>
                      <td className="p-4 text-right">
                        <div className="flex items-center justify-end gap-2">
                          {["APPROVED", "ACTIVATED"].includes(String(app.status).toUpperCase()) && liveById(app.id) && (
                            <BlockButton astro={liveById(app.id)} />
                          )}
                          <button
                            onClick={() => openDossier(app.id)}
                            className="px-3.5 py-1.5 bg-[#5B1F24] hover:bg-[#7A2A30] text-white font-bold rounded-xl text-[10px] flex items-center gap-1 shadow-sm"
                          >
                            <Eye className="w-3.5 h-3.5" /> View Dossier
                          </button>
                        </div>
                      </td>
                    </tr>
                  ))
                )}
              </tbody>
            </table>
          </div>
        )}
      </div>

      {/* Dossier Inspector Dialog */}
      {selectedAppId && (
        <div className="fixed inset-0 z-50 bg-black/70 backdrop-blur-xs flex items-center justify-center p-4 overflow-y-auto">
          <div className="bg-white border-2 border-[#5B1F24]/10 rounded-3xl w-full max-w-5xl max-h-[90vh] overflow-y-auto p-6 sm:p-8 space-y-6 shadow-2xl relative text-xs">
            <button
              onClick={() => setSelectedAppId(null)}
              className="absolute top-6 right-6 p-2 bg-[#FAF6F0] hover:bg-amber-100 text-[#5B1F24] rounded-full border border-[#5B1F24]/10 font-bold"
            >
              ✕
            </button>

            {dossierLoading || !dossier ? (
              <div className="py-20 text-center text-[#5B1F24] font-bold flex items-center justify-center gap-2">
                <RefreshCw className="w-5 h-5 animate-spin text-[#C8A044]" /> Fetching Dossier Records...
              </div>
            ) : (
              <>
                {/* Dossier header info */}
                <div className="flex flex-col sm:flex-row items-start sm:items-center justify-between gap-4 border-b border-amber-950/10 pb-4">
                  <div className="flex items-center gap-4">
                    {(() => {
                      // The live photo is what customers see; it can differ
                      // from the one sent with the application.
                      const live = liveById(dossier.application.id)?.imageUrl;
                      const applied = dossier.application.profile_picture_url;
                      return (
                        <div className="flex items-end gap-2">
                          <figure className="text-center">
                            <img
                              src={live || applied || DEFAULT_PHOTO}
                              onError={(e) => { e.currentTarget.src = DEFAULT_PHOTO; }}
                              alt=""
                              className="w-16 h-16 rounded-full object-cover border-2 border-[#C8A044] shadow-md"
                            />
                            {live && applied && live !== applied && <figcaption className="text-[9px] text-gray-500 mt-1">Live now</figcaption>}
                          </figure>
                          {live && applied && live !== applied && (
                            <figure className="text-center">
                              <img src={applied} alt="" className="w-10 h-10 rounded-full object-cover border border-gray-300 opacity-80" />
                              <figcaption className="text-[9px] text-gray-500 mt-1">At application</figcaption>
                            </figure>
                          )}
                        </div>
                      );
                    })()}
                    <div>
                      <div className="flex items-center gap-2">
                        <h2 className="text-xl font-bold text-[#5B1F24] font-serif">{dossier.application.display_name || dossier.application.full_name}</h2>
                        <span className="px-2.5 py-0.5 rounded-full bg-amber-150 border border-[#C8A044]/30 text-amber-900 font-mono text-[9px] font-bold">
                          {dossier.application.application_number}
                        </span>
                      </div>
                      <p className="text-amber-900/60 text-xs font-semibold mt-1">
                        {dossier.application.email} • {dossier.application.mobile}
                      </p>
                    </div>
                  </div>

                  <span className="px-3.5 py-1 bg-amber-100 border border-[#C8A044]/40 text-[#5B1F24] rounded-full font-bold">
                    {dossier.application.status}
                  </span>
                </div>

                {/* Sub tabs inside dossier — DOCS & INTERVIEWS commented out for simplified
                    Applications -> Approved / Rejected flow; uncomment to re-enable. */}
                <div className="flex overflow-x-auto gap-2 border-b border-[#5B1F24]/10 pb-2 scrollbar-none">
                  {[
                    { id: "INFO", label: "Candidate Info" },
                    // { id: "DOCS", label: `Documents (${dossier.documents.length})` },
                    // { id: "INTERVIEWS", label: `Interview Rounds (${dossier.interviews.length})` },
                    { id: "NOTES", label: `Remarks (${dossier.notes.length})` },
                    { id: "STATUS", label: "Approve / Reject" },
                    // Approve now publishes the profile too, so the separate
                    // activation step is hidden.
                    // { id: "ACTIVATE", label: "🚀 Profile Activation", disabled: true }
                  ].map((t: { id: string; label: string; disabled?: boolean }) => (
                    <button
                      key={t.id}
                      disabled={!!t.disabled}
                      onClick={() => setDossierTab(t.id as any)}
                      className={`px-3 py-1.5 rounded-xl font-semibold transition-all disabled:opacity-45 disabled:cursor-not-allowed ${
                        dossierTab === t.id ? "bg-[#5B1F24] text-white font-bold shadow-sm" : "bg-[#FAF6F0] text-amber-900/70 border border-[#5B1F24]/10 hover:bg-amber-100"
                      }`}
                    >
                      {t.label}
                    </button>
                  ))}
                </div>

                {/* Info Tab */}
                {dossierTab === "INFO" && (
                  <div className="grid grid-cols-1 md:grid-cols-2 gap-6 text-[#3C3024] font-medium">
                    <div className="bg-[#FAF6F0]/40 p-4 rounded-2xl border border-[#5B1F24]/10 space-y-2">
                      <h4 className="font-bold text-[#5B1F24] uppercase tracking-wider text-[10px] font-serif">Credential Summary</h4>
                      <p><strong>Experience:</strong> {dossier.application.years_experience} Years</p>
                      <p><strong>Primary Skills:</strong> {dossier.application.primary_expertise?.join(", ")}</p>
                      <p><strong>Topics:</strong> {dossier.application.topics?.join(", ") || "Not given"}</p>
                      <p><strong>Partner Agreement:</strong> {dossier.application.agreement_version ? `Accepted (version ${dossier.application.agreement_version}${dossier.application.agreement_accepted_at ? `, ${new Date(dossier.application.agreement_accepted_at).toLocaleDateString("en-IN")}` : ""})` : "Not accepted (applied before it existed)"}</p>
                      <p><strong>Languages:</strong> {dossier.application.languages?.join(", ")}</p>
                      <p><strong>Study Lineage:</strong> {dossier.application.learned_from}</p>
                      <p><strong>Background Notes:</strong> {dossier.application.background_description || "N/A"}</p>
                      <p>
                        <strong>Consultation Price:</strong>{" "}
                        {SHOW_PER_MINUTE && (
                          <span className="text-[#5B1F24] font-bold">
                            ₹{dossier.application.price_per_min ?? 20}/min
                          </span>
                        )}
                        {dossier.application.is_premium ? (
                          <span className="ml-2 text-amber-800 font-bold">
                            {SHOW_PER_MINUTE ? "· " : ""}₹{dossier.application.consultation_fee ?? 500}/30 min (Premium)
                          </span>
                        ) : (
                          <span className="ml-2 text-gray-500">
                            {SHOW_PER_MINUTE ? "· " : ""}₹{dossier.application.consultation_fee ?? 500}/30 min slot
                          </span>
                        )}
                      </p>
                    </div>

                    <div className="bg-[#FAF6F0]/40 p-4 rounded-2xl border border-[#5B1F24]/10 space-y-2">
                      <h4 className="font-bold text-[#5B1F24] uppercase tracking-wider text-[10px] font-serif">Financial & Identity</h4>
                      <p><strong>Aadhaar #:</strong> {dossier.application.aadhaar_number || "Not provided"}</p>
                      <p><strong>PAN #:</strong> {dossier.application.pan_number || "Not provided"}</p>
                      <p><strong>Bank A/C Holder:</strong> {dossier.application.bank_account_holder_name || "Not provided"}</p>
                      <p><strong>Bank A/C #:</strong> {dossier.application.bank_account_number || "Not provided"}</p>
                      <p><strong>Bank IFSC:</strong> {dossier.application.bank_ifsc || "Not provided"}</p>
                    </div>

                    <div className="md:col-span-2 bg-[#FAF6F0]/40 p-4 rounded-2xl border border-[#5B1F24]/10 space-y-2">
                      <h4 className="font-bold text-[#5B1F24] uppercase tracking-wider text-[10px] font-serif">Public Bio & Intro Media</h4>
                      {liveById(dossier.application.id)?.bio ? (
                        // The live bio: what customers read now.
                        <p className="italic text-gray-700 whitespace-pre-line">"{liveById(dossier.application.id).bio}"</p>
                      ) : dossier.application.bio ? (
                        <p className="italic text-gray-700 whitespace-pre-line">"{dossier.application.bio}"</p>
                      ) : (
                        <p className="text-gray-400">No public bio provided.</p>
                      )}
                      {dossier.application.intro_video_url && (
                        <p className="text-[#5B1F24] font-bold flex items-center gap-1.5 mt-2">
                          <Video className="w-4 h-4 text-[#C8A044]" /> Video Introduction: <a href={dossier.application.intro_video_url} target="_blank" rel="noreferrer" className="underline">{dossier.application.intro_video_url}</a>
                        </p>
                      )}
                    </div>
                  </div>
                )}

                {/* Documents Tab */}
                {dossierTab === "DOCS" && (
                  <div className="space-y-4">
                    <h3 className="font-bold text-[#5B1F24] font-serif">Checklist & Document Verifications</h3>
                    <div className="flex gap-2 mb-2">
                      <input
                        type="text"
                        placeholder="Log rejection or re-upload feedback remarks..."
                        value={docRejectionReason}
                        onChange={(e) => setDocRejectionReason(e.target.value)}
                        className="flex-1 bg-[#FAF6F0]/50 border border-[#5B1F24]/20 p-2 rounded-xl text-xs outline-none"
                      />
                    </div>

                    {dossier.documents.length === 0 ? (
                      <p className="text-gray-400 p-4 bg-amber-50/20 text-center rounded-xl">No documents uploaded yet.</p>
                    ) : (
                      dossier.documents.map((doc: any) => (
                        <div key={doc.id} className="p-4 bg-[#FAF6F0]/30 border border-[#5B1F24]/10 rounded-2xl flex flex-col sm:flex-row items-start sm:items-center justify-between gap-4 font-semibold">
                          <div>
                            <p className="font-bold text-[#5B1F24]">{doc.document_type.replace(/_/g, " ")}</p>
                            <p className="text-[10px] text-amber-900/60 mt-0.5">Status: {doc.status}</p>
                            {doc.file_path && (
                              <a href={doc.file_path} target="_blank" rel="noreferrer" className="text-amber-800 text-[10px] underline block mt-1">
                                View File Asset
                              </a>
                            )}
                          </div>

                          <div className="flex items-center gap-1.5">
                            <button
                              onClick={() => handleReviewDoc(doc.id, "APPROVED")}
                              className="px-3 py-1 bg-emerald-600 hover:bg-emerald-700 text-white font-bold rounded-lg text-[10px] shadow-xs cursor-pointer"
                            >
                              Approve
                            </button>
                            <button
                              onClick={() => handleReviewDoc(doc.id, "REJECTED")}
                              className="px-3 py-1 bg-rose-600 hover:bg-rose-700 text-white font-bold rounded-lg text-[10px] shadow-xs cursor-pointer"
                            >
                              Reject
                            </button>
                            <button
                              onClick={() => handleReviewDoc(doc.id, "REUPLOAD_REQUESTED")}
                              className="px-3 py-1 bg-[#C8A044] hover:bg-[#b08b39] text-white font-bold rounded-lg text-[10px] shadow-xs cursor-pointer"
                            >
                              Request Reupload
                            </button>
                          </div>
                        </div>
                      ))
                    )}
                  </div>
                )}

                {/* Interviews Tab */}
                {dossierTab === "INTERVIEWS" && (
                  <div className="space-y-6">
                    <div className="p-4 bg-[#FAF6F0]/40 border border-[#5B1F24]/10 rounded-2xl space-y-4">
                      <h4 className="font-bold text-[#5B1F24] font-serif">Schedule Evaluation Round</h4>
                      <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
                        <div>
                          <label className="block text-[10px] text-gray-500 font-bold mb-1">Round Number</label>
                          <select
                            value={interviewForm.roundNumber}
                            onChange={(e) => setInterviewForm({ ...interviewForm, roundNumber: parseInt(e.target.value) })}
                            className="w-full bg-white border border-[#5B1F24]/20 p-2 rounded-xl text-[#3C3024] font-semibold outline-none"
                          >
                            <option value={1}>Round 1 (Phone)</option>
                            <option value={2}>Round 2 (Video)</option>
                          </select>
                        </div>
                        <div>
                          <label className="block text-[10px] text-gray-500 font-bold mb-1">Interview Date</label>
                          <input
                            type="date"
                            value={interviewForm.scheduledDate}
                            onChange={(e) => setInterviewForm({ ...interviewForm, scheduledDate: e.target.value })}
                            className="w-full bg-white border border-[#5B1F24]/20 p-2 rounded-xl text-[#3C3024] font-semibold outline-none"
                          />
                        </div>
                        <div>
                          <label className="block text-[10px] text-gray-500 font-bold mb-1">Scheduled Time Slot</label>
                          <input
                            type="text"
                            placeholder="e.g. 3:30 PM"
                            value={interviewForm.scheduledTime}
                            onChange={(e) => setInterviewForm({ ...interviewForm, scheduledTime: e.target.value })}
                            className="w-full bg-white border border-[#5B1F24]/20 p-2 rounded-xl text-[#3C3024] font-semibold outline-none"
                          />
                        </div>
                        <div className="sm:col-span-3">
                          <label className="block text-[10px] text-gray-500 font-bold mb-1">Google Meet / Zoom Meeting Link (For Round 2 Video)</label>
                          <input
                            type="text"
                            placeholder="https://meet.google.com/abc-defg-hij"
                            value={interviewForm.meetingLink}
                            onChange={(e) => setInterviewForm({ ...interviewForm, meetingLink: e.target.value })}
                            className="w-full bg-white border border-[#5B1F24]/20 p-2 rounded-xl text-[#3C3024] font-semibold outline-none"
                          />
                        </div>
                      </div>
                      <button
                        onClick={handleScheduleInterview}
                        className="px-4 py-2 bg-[#5B1F24] hover:bg-[#7A2A30] text-white font-bold rounded-xl shadow-xs"
                      >
                        Schedule Round
                      </button>
                    </div>

                    {/* Record Score Evaluation Form */}
                    {dossier.interviews.some((i: any) => i.status === "PENDING") && (
                      <div className="p-4 bg-[#FAF6F0]/40 border border-[#5B1F24]/10 rounded-2xl space-y-4">
                        <h4 className="font-bold text-[#5B1F24] font-serif">Submit Score Evaluation</h4>
                        <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
                          <div>
                            <label className="block text-[10px] text-gray-500 font-bold mb-1">Choose Round</label>
                            <select
                              value={evalForm.interviewId}
                              onChange={(e) => setEvalForm({ ...evalForm, interviewId: e.target.value })}
                              className="w-full bg-white border border-[#5B1F24]/20 p-2 rounded-xl text-[#3C3024] font-semibold outline-none"
                            >
                              <option value="">-- Select Pending Round --</option>
                              {dossier.interviews.filter((i: any) => i.status === "PENDING").map((i: any) => (
                                <option key={i.id} value={i.id}>Round {i.round_number} ({i.round_type})</option>
                              ))}
                            </select>
                          </div>
                          <div>
                            <label className="block text-[10px] text-gray-500 font-bold mb-1">Communication (1-10)</label>
                            <input
                              type="number"
                              value={evalForm.scoreCommunication}
                              onChange={(e) => setEvalForm({ ...evalForm, scoreCommunication: parseInt(e.target.value) })}
                              className="w-full bg-white border border-[#5B1F24]/20 p-2 rounded-xl text-[#3C3024] font-semibold outline-none"
                            />
                          </div>
                          <div>
                            <label className="block text-[10px] text-gray-500 font-bold mb-1">Astrology Knowledge (1-10)</label>
                            <input
                              type="number"
                              value={evalForm.scoreKnowledge}
                              onChange={(e) => setEvalForm({ ...evalForm, scoreKnowledge: parseInt(e.target.value) })}
                              className="w-full bg-white border border-[#5B1F24]/20 p-2 rounded-xl text-[#3C3024] font-semibold outline-none"
                            />
                          </div>
                          <div>
                            <label className="block text-[10px] text-gray-500 font-bold mb-1">Result Decision</label>
                            <select
                              value={evalForm.result}
                              onChange={(e) => setEvalForm({ ...evalForm, result: e.target.value })}
                              className="w-full bg-white border border-[#5B1F24]/20 p-2 rounded-xl text-[#3C3024] font-semibold outline-none"
                            >
                              <option value="PASS">PASS</option>
                              <option value="FAIL">FAIL</option>
                              <option value="HOLD">HOLD</option>
                            </select>
                          </div>
                          <div className="sm:col-span-2">
                            <label className="block text-[10px] text-gray-500 font-bold mb-1">Review Remarks</label>
                            <input
                              type="text"
                              placeholder="Remarks on candidate performance..."
                              value={evalForm.remarks}
                              onChange={(e) => setEvalForm({ ...evalForm, remarks: e.target.value })}
                              className="w-full bg-white border border-[#5B1F24]/20 p-2 rounded-xl text-[#3C3024] font-semibold outline-none"
                            />
                          </div>
                        </div>
                        <button
                          onClick={handleRecordEvaluation}
                          className="px-4 py-2 bg-emerald-600 hover:bg-emerald-700 text-white font-bold rounded-xl shadow-xs"
                        >
                          Submit Evaluation
                        </button>
                      </div>
                    )}

                    {dossier.interviews.map((item: any) => (
                      <div key={item.id} className="p-4 bg-[#FAF6F0]/30 border border-[#5B1F24]/10 rounded-2xl space-y-2 font-medium">
                        <div className="flex justify-between items-center">
                          <span className="font-bold text-[#5B1F24]">Round {item.round_number} ({item.round_type})</span>
                          <span className={`px-2 py-0.5 rounded text-[9px] font-bold ${item.result === "PASS" ? "bg-emerald-50 text-emerald-800" : "bg-rose-50 text-rose-800"}`}>{item.result}</span>
                        </div>
                        <p>Score: {item.overall_score} / 10</p>
                        <p className="italic text-gray-500">"{item.remarks}"</p>
                      </div>
                    ))}
                  </div>
                )}

                {/* Notes Tab */}
                {dossierTab === "NOTES" && (
                  <div className="space-y-4">
                    <div className="flex gap-2">
                      <input
                        type="text"
                        placeholder="Type internal remarks..."
                        value={noteText}
                        onChange={(e) => setNoteText(e.target.value)}
                        className="flex-1 bg-[#FAF6F0]/50 border border-[#5B1F24]/20 p-2.5 rounded-xl text-[#3C3024] font-semibold outline-none"
                      />
                      <button
                        onClick={handleAddNote}
                        className="px-5 py-2.5 bg-[#5B1F24] hover:bg-[#7A2A30] text-white font-bold rounded-xl"
                      >
                        Log Note
                      </button>
                    </div>

                    {dossier.notes.map((n: any) => (
                      <div key={n.id} className="p-3 bg-[#FAF6F0]/30 border border-[#5B1F24]/10 rounded-xl font-medium text-[#3C3024]">
                        <p>{n.note}</p>
                        <span className="text-[9px] text-gray-400 block mt-1">{new Date(n.created_at).toLocaleString()}</span>
                      </div>
                    ))}
                  </div>
                )}

                {/* Status transitions Tab — Direct Approve / Reject for simplified flow;
                    multi-stage allowedTransitions kept commented below for future use. */}
                {dossierTab === "STATUS" && (() => {
                  const appStatus = dossier.application.status;
                  const isApproved = appStatus === "APPROVED" || appStatus === "ACTIVATED";
                  const isRejected = appStatus === "REJECTED";
                  return (
                  <div className="space-y-4">
                    <h3 className="font-bold text-[#5B1F24] font-serif">Application Decision</h3>
                    <p className="text-gray-600">
                      <b>Approve</b> publishes the profile and emails the astrologer to add weekly slots; customers see them once they have a bio and a slot.
                      {" "}<b>Reject</b> asks for a reason, which they receive by email.
                    </p>
                    <div className="flex flex-wrap gap-3">
                      <button
                        disabled={isApproved}
                        onClick={() => handleStatusChange("APPROVED")}
                        className="px-5 py-2.5 bg-emerald-600 hover:bg-emerald-700 text-white font-bold rounded-xl transition-all cursor-pointer shadow-xs flex items-center gap-1.5 disabled:opacity-45 disabled:cursor-not-allowed disabled:hover:bg-emerald-600"
                      >
                        <CheckCircle2 className="w-4 h-4" /> Approve Application
                      </button>
                      <button
                        disabled={isRejected}
                        onClick={() => handleStatusChange("REJECTED")}
                        className="px-5 py-2.5 bg-rose-600 hover:bg-rose-700 text-white font-bold rounded-xl transition-all cursor-pointer shadow-xs flex items-center gap-1.5 disabled:opacity-45 disabled:cursor-not-allowed disabled:hover:bg-rose-600"
                      >
                        <XCircle className="w-4 h-4" /> Reject Application
                      </button>
                      {/* Multi-stage transitions (Round 1 / Round 2 / Verification) — uncomment if re-enabling full vetting:
                      {(dossier.allowedTransitions || []).map((st: string) => (
                        <button
                          key={st}
                          onClick={() => handleStatusChange(st)}
                          className="px-4 py-2 bg-white text-[#5B1F24] hover:bg-[#5B1F24] hover:text-white font-bold rounded-xl border border-[#5B1F24]/20 transition-all cursor-pointer shadow-xs"
                        >
                          Transition to: {st}
                        </button>
                      ))} */}
                    </div>
                  </div>
                  );
                })()}

                {/* Activate Profile Tab */}
                {dossierTab === "ACTIVATE" && (
                  <div className="p-6 bg-[#FAF6F0]/40 border border-[#C8A044]/30 rounded-3xl space-y-4">
                    <h3 className="text-lg font-extrabold text-[#5B1F24] font-serif flex items-center gap-2">
                      <Sparkles className="w-5 h-5 text-[#C8A044]" /> Final Approval: Go Live Setup
                    </h3>
                    <p className="text-[#3C3024] font-semibold">
                      This will create the public-facing astrologer profile, provision a financial wallet balance sheet, and toggle their status to Live.
                    </p>

                    <div className="grid grid-cols-1 sm:grid-cols-2 gap-4 font-semibold text-[#3C3024]">
                      <div>
                        <label className="block text-[10px] text-gray-500 font-bold mb-1">Per-Minute Consultation Rate (₹/min)</label>
                        <input
                          type="number"
                          value={pricingForm.pricePerMin}
                          onChange={(e) => setPricingForm({ ...pricingForm, pricePerMin: Number(e.target.value) })}
                          className="w-full bg-white border border-[#5B1F24]/20 p-2.5 rounded-xl font-bold"
                        />
                      </div>
                      <div>
                        <label className="block text-[10px] text-gray-500 font-bold mb-1">Platform Commission Pct (%)</label>
                        <input
                          type="number"
                          value={pricingForm.commissionPct}
                          onChange={(e) => setPricingForm({ ...pricingForm, commissionPct: Number(e.target.value) })}
                          className="w-full bg-white border border-[#5B1F24]/20 p-2.5 rounded-xl font-bold"
                        />
                      </div>
                    </div>

                    <button
                      disabled
                      onClick={handleActivateGoLive}
                      className="w-full py-4 text-white font-extrabold rounded-xl text-sm shadow-md active:scale-95 transition-all cursor-pointer disabled:opacity-45 disabled:cursor-not-allowed disabled:active:scale-100"
                      style={{ background: "linear-gradient(135deg, #5B1F24, #7A2A30)" }}
                    >
                      {dossier.application.status === "ACTIVATED"
                        ? "✅ Profile Already Activated"
                        : "🚀 MAKE LIVE / ACTIVATE ACCOUNT NOW"}
                    </button>
                  </div>
                )}
              </>
            )}
          </div>
        </div>
      )}
    </div>
  );
};
export default AstrologersPage;
