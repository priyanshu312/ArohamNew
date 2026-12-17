import { useState, useEffect, useRef } from "react";
import { useNavigate } from "react-router";
import { supabase } from "@ishavya/shared-services";
import { api } from "@ishavya/shared-api";
import { MAROON, GOLD, IVORY, SANS, SERIF } from "@ishavya/shared-config/theme";
import { useAuth } from "@ishavya/shared-auth";
import { useProducts } from "@ishavya/shared-hooks/useProducts";
import { generateUUID } from "@ishavya/shared-utils/uuid";
import { AstrologerOnboardingWizard } from "../components/astrologer/AstrologerOnboardingWizard";
import { AstrologerOnboardingStatus } from "../components/astrologer/AstrologerOnboardingStatus";
import { FEATURE_ASTRO_PROFILE_MODAL, FEATURE_ASTRO_REVIEWS, FEATURE_ASTRO_WITHDRAW } from "@/config/features";
import { SlotAvailabilityPanel } from "../components/astrologer/SlotAvailabilityPanel";
import { ProfileSettingsTab } from "../components/astrologer/ProfileSettingsTab";
import { ProfileCompletionModal } from "../components/astrologer/ProfileCompletionModal";
import { useConsultSocket } from "@/hooks/useConsultSocket";
import { ASTROLOGER_CHAT_NOTICE } from "@/config/chatSafety";
import { settleSentMessage } from "@/features/astrologer/chatMessages";
import {
  AlertTriangle,
  Send,
  UserCheck,
  ShieldCheck,
  Sparkles,
  MessageCircle,
  Clock,
  Check,
  X,
  User,
  Camera,
  Star,
  DollarSign,
  TrendingUp,
  BookOpen,
  ShoppingBag,
  Award,
  AlertCircle,
  PhoneCall,
  Wallet,
  MessageSquare,
  FileText,
  Settings,
  ArrowUpRight,
  Calendar,
  CheckCircle2,
  Lock,
  ThumbsUp,
  LogOut,
  BarChart2,
  Bell,
  Headphones,
  Users,
  Layers,
  Activity,
  ChevronLeft,
  RefreshCw,
  Search
} from "lucide-react";
import { useSeo, PRIVATE_PAGES } from "@/seo";

const PRESET_AVATARS = [
  "https://images.unsplash.com/photo-1544005313-94ddf0286df2?auto=format&fit=crop&w=200&q=80&fm=webp",
  "https://images.unsplash.com/photo-1507003211169-0a1dd7228f2d?auto=format&fit=crop&w=200&q=80&fm=webp",
  "https://images.unsplash.com/photo-1573496359142-b8d87734a5a2?auto=format&fit=crop&w=200&q=80&fm=webp",
  "https://images.unsplash.com/photo-1580489944761-15a19d654956?auto=format&fit=crop&w=200&q=80&fm=webp"
];

const QUICK_ASTRO_RESPONSES = [
  "Hari Om! Please share your Exact Time & Date of Birth.",
  "I am analyzing your Prashna Kundali planetary positions right now.",
  "Your Rahu Mahadasha is active. I recommend wearing a 5 Mukhi Rudraksha.",
  "According to your 7th House position, Jupiter brings strong marriage prospects."
];

type MainTab = "overview" | "workstation" | "slots" | "wallet" | "reviews" | "remedies" | "profile";

export function AstrologerDashboard() {
  useSeo(PRIVATE_PAGES.dashboard);
  const navigate = useNavigate();
  const { user, logout } = useAuth();

  const mockStrForId = localStorage.getItem("Ishavya_mock_session");
  const currentUserObj = user || (mockStrForId ? JSON.parse(mockStrForId) : null);
  // Use a valid UUID syntax fallback instead of 'astro-1' to prevent Postgres syntax errors when executing queries.
  const currentAstroId = currentUserObj?.id || "00000000-0000-0000-0000-000000000001";

  // Collect all possible IDs this astrologer might be known by
  const getAllAstroIds = (): string[] => {
    const ids = new Set<string>();
    ids.add(currentAstroId);
    try {
      const mockStr = localStorage.getItem("Ishavya_mock_session");
      if (mockStr) {
        const mock = JSON.parse(mockStr);
        if (mock?.id) ids.add(mock.id);
        if (mock?.astrologerProfile?.id) ids.add(mock.astrologerProfile.id);
      }
    } catch (e) {}
    return Array.from(ids);
  };


  const [activeTab, setActiveTab] = useState<MainTab>("overview");
  const [sessions, setSessions] = useState<any[]>([]);
  const [activeSession, setActiveSession] = useState<any>(null);
  const [messages, setMessages] = useState<any[]>([]);
  const [reply, setReply] = useState("");

  const [isChatOnline, setIsChatOnline] = useState(true);
  const [filterTab, setFilterTab] = useState<"all" | "active">("all");

  const [isChatOnlineRef, setIsChatOnlineRef] = useState(isChatOnline);
  useEffect(() => {
    setIsChatOnlineRef(isChatOnline);
  }, [isChatOnline]);

  const [dbTransactions, setDbTransactions] = useState<any[]>([]);
  const [seekerNames, setSeekerNames] = useState<Record<string, string>>({});
  const [dbReviews, setDbReviews] = useState<any[]>([]);
  const [dbRemedyProducts, setDbRemedyProducts] = useState<any[]>([]);
  const [remedySearch, setRemedySearch] = useState("");
  const [showRemedyDropdown, setShowRemedyDropdown] = useState(false);
  const { products: hookRemedyProducts } = useProducts();
  const remedyProducts = dbRemedyProducts.length > 0 ? dbRemedyProducts : hookRemedyProducts;
  const [financialStats, setFinancialStats] = useState({
    todayEarnings: 0,
    monthlyEarnings: 0,
    lifetimeEarnings: 0,
    totalConsultations: 0,
    averageRating: 4.95
  });


  const [profile, setProfile] = useState({
    name: user?.user_metadata?.full_name || "Acharya Astrologer",
    email: user?.email || "",
    phone: user?.user_metadata?.phone || "",
    dob: "",
    title: "Senior Vedic Jyotish & Prashna Kundali Master",
    experience: "8",
    specialty: "Vedic Kundali",
    languages: "Hindi, English, Sanskrit, Gujarati",
    degree: "Jyotish Acharya (BHU, Varanasi)",
    bio: "PENDING_WIZARD_COMPLETION",
    avatar: PRESET_AVATARS[0],
    pricePerMin: "20",
    consultationFee: "500"
  });

  const [showProfileWizard, setShowProfileWizard] = useState(false);
  const [profileCompleted, setProfileCompleted] = useState<boolean>(() => {
    try {
      return localStorage.getItem(`Ishavya_astro_profile_completed_${currentAstroId}`) === "true";
    } catch {
      return false;
    }
  });

  useEffect(() => {
    try {
      const done = localStorage.getItem(`Ishavya_astro_profile_completed_${currentAstroId}`) === "true";
      if (done) setProfileCompleted(true);
    } catch {}
  }, [currentAstroId]);

  const [onboardingApp, setOnboardingApp] = useState<any>(() => {
    try {
      const stored = localStorage.getItem(`Ishavya_astro_onboarding_app_${currentAstroId}`) ||
                     localStorage.getItem("Ishavya_astro_onboarding_app_current");
      return stored ? JSON.parse(stored) : null;
    } catch (e) {
      return null;
    }
  });
  const [bypassedOnboarding, setBypassedOnboarding] = useState(() => {
    try {
      const stored = localStorage.getItem(`Ishavya_astro_wizard_done_${currentAstroId}`);
      return stored === "true";
    } catch (e) {
      return false;
    }
  });
  const [astroStatus, setAstroStatus] = useState<string>("");

  const mergeOnboardingIntoProfile = (prev: typeof profile, app: any): typeof profile => {
    if (!app) return prev;
    const defaultTitle = "Senior Vedic Jyotish & Prashna Kundali Master";
    const defaultBio = "PENDING_WIZARD_COMPLETION";
    const primarySpec = Array.isArray(app.primary_expertise)
      ? app.primary_expertise.join(", ")
      : typeof app.primary_expertise === "string"
        ? app.primary_expertise
        : "";
    const langs = Array.isArray(app.languages)
      ? app.languages.join(", ")
      : typeof app.languages === "string"
        ? app.languages
        : "";
    const derivedTitle = app.highest_degree
      ? `${app.highest_degree}${primarySpec ? ` • ${primarySpec}` : ""}`
      : prev.title;

    return {
      ...prev,
      name: !prev.name || prev.name === "Acharya Astrologer" ? (app.full_name || app.display_name || prev.name) : prev.name,
      email: prev.email || app.email || "",
      phone: prev.phone || app.mobile || app.phone || "",
      dob: prev.dob || app.date_of_birth || "",
      title: !prev.title || prev.title === defaultTitle ? derivedTitle : prev.title,
      experience: !prev.experience || prev.experience === "8" ? (app.years_experience != null && app.years_experience !== "" ? String(app.years_experience) : prev.experience) : prev.experience,
      specialty: !prev.specialty || prev.specialty === "Vedic Kundali" ? (primarySpec || prev.specialty) : prev.specialty,
      languages: !prev.languages || prev.languages === "Hindi, English, Sanskrit, Gujarati" ? (langs || prev.languages) : prev.languages,
      degree: !prev.degree || prev.degree === "Jyotish Acharya (BHU, Varanasi)" ? (app.highest_degree || prev.degree) : prev.degree,
      bio: !prev.bio || prev.bio === defaultBio ? (app.bio || "") : prev.bio,
      avatar: !prev.avatar || prev.avatar === PRESET_AVATARS[0] ? (app.profile_picture_url || prev.avatar) : prev.avatar,
      pricePerMin: !prev.pricePerMin || prev.pricePerMin === "20" ? (app.price_per_min != null && app.price_per_min !== "" ? String(app.price_per_min) : prev.pricePerMin) : prev.pricePerMin,
      consultationFee: !prev.consultationFee || prev.consultationFee === "500" ? (app.consultation_fee != null && app.consultation_fee !== "" ? String(app.consultation_fee) : prev.consultationFee) : prev.consultationFee,
    };
  };

  useEffect(() => {
    if (onboardingApp && !profileCompleted) {
      setProfile(prev => mergeOnboardingIntoProfile(prev, onboardingApp));
    }
  }, [onboardingApp, profileCompleted]);

  useEffect(() => {
    const fetchOnboardingStatus = async () => {
      if (!currentAstroId || currentAstroId === "00000000-0000-0000-0000-000000000001") return;
      try {
        const data: any = await api(`/admin/onboarding/applications/${currentAstroId}`);
        if (data?.application) {
          setOnboardingApp(data.application);
          localStorage.setItem(`Ishavya_astro_onboarding_app_${currentAstroId}`, JSON.stringify(data.application));
          if (String(data.application.status).toUpperCase() === "REJECTED") {
            setBypassedOnboarding(false);
          }
          if (!profileCompleted) {
            setProfile(prev => mergeOnboardingIntoProfile(prev, data.application));
          }
        }
      } catch (e) {}
    };

    fetchOnboardingStatus();
  }, [currentAstroId]);

  useEffect(() => {
    const wizardDone = localStorage.getItem(`Ishavya_astro_wizard_done_${currentAstroId}`);
    if (wizardDone || profileCompleted) {
      return;
    }
    setShowProfileWizard(true);
  }, [profileCompleted, currentAstroId]);

  const [acceptedSessionIds, setAcceptedSessionIds] = useState<Set<string>>(() => {
    try {
      const stored = localStorage.getItem("Ishavya_accepted_session_ids");
      return stored ? new Set(JSON.parse(stored)) : new Set();
    } catch (e) {
      return new Set();
    }
  });


  const syncProfileToDBAndLocal = async (p: typeof profile) => {
    if (!currentAstroId) return;

    let languagesList: string[] = ["Hindi", "English"];
    if (Array.isArray(p.languages)) {
      languagesList = p.languages;
    } else if (typeof p.languages === "string") {
      languagesList = p.languages.split(",").map(l => l.trim()).filter(Boolean);
    }

    const formattedObj = {
      id: currentAstroId,
      name: p.name || "Acharya Astrologer",
      title: p.title || "Senior Vedic Astrologer",
      experience: `${p.experience || 5}+ Years Exp`,
      rating: 4.95,
      consultations: 0,
      specialties: p.specialty
        ? (Array.isArray(p.specialty)
            ? p.specialty
            : String(p.specialty).split(",").map((s: string) => s.trim()).filter(Boolean))
        : ["Vedic Kundali"],
      languages: languagesList,
      avatar: p.avatar || PRESET_AVATARS[0],
      status: isChatOnline ? "online" : "offline",
      pricePerMin: parseFloat(p.pricePerMin) || 20,
      consultationFee: parseInt(p.consultationFee) || 500,
      bio: p.bio || ""
    };

    try {
      const existing = JSON.parse(localStorage.getItem("Ishavya_registered_astrologers") || "[]");
      const idx = existing.findIndex((a: any) => a.id === currentAstroId);
      let updated = [...existing];
      if (idx !== -1) {
        updated[idx] = { ...updated[idx], ...formattedObj };
      } else {
        updated.unshift(formattedObj);
      }
      localStorage.setItem("Ishavya_registered_astrologers", JSON.stringify(updated));
      window.dispatchEvent(new Event("storage"));
    } catch (e) {}

    try {
      await api("/admin/onboarding/profile", {
        method: "PUT",
        body: JSON.stringify({
          title: p.title,
          experience_years: parseInt(p.experience, 10) || 5,
          specialties: formattedObj.specialties,
          languages: languagesList,
          bio: p.bio,
          avatar_url: p.avatar,
          is_online: isChatOnline,
        }),
      });
    } catch (e) {
      console.error("[AstrologerDashboard] Failed to save profile to backend:", e);
    }
  };

  useEffect(() => {
    let mockSession: any = null;
    try {
      const stored = localStorage.getItem("Ishavya_mock_session");
      if (stored) mockSession = JSON.parse(stored);
    } catch (e) {}

    const currentUser = user || mockSession;
    const isAstroRole =
      (currentUser as any)?.role === "astrologer" ||
      (currentUser?.user_metadata as any)?.role === "astrologer" ||
      mockSession?.role === "astrologer";

    if (!currentUser) {
      // No redirect - the inline Scholar Portal login UI handles this
      return;
    }

    const astroId = currentUser?.id;
    if (!astroId) return;

    let currentP = { ...profile };
    try {
      const cached = localStorage.getItem(`Ishavya_astro_profile_${astroId}`);
      if (cached) {
        const parsed = JSON.parse(cached);
        currentP = { ...currentP, ...parsed };
        setProfile(currentP);
        if (currentP.bio && currentP.bio !== "PENDING_WIZARD_COMPLETION" && currentP.bio.trim() !== "") {
          localStorage.setItem(`Ishavya_astro_wizard_done_${astroId}`, "true");
          setShowProfileWizard(false);
        }
      }
    } catch (e) {}

    const fetchAndSyncAstroProfile = async () => {
      try {
        let cachedApp: any = onboardingApp;
        if (!cachedApp) {
          try {
            const rawApp = localStorage.getItem(`Ishavya_astro_onboarding_app_${astroId}`);
            if (rawApp) cachedApp = JSON.parse(rawApp);
          } catch (e) {}
        }

        const { data } = await supabase
          .from("astrologers")
          .select("*")
          .eq("id", astroId)
          .maybeSingle();

        if (data) {
          const baseWithApp = mergeOnboardingIntoProfile(currentP, cachedApp);
          const dbProfile = {
            name: data.full_name || data.name || baseWithApp.name,
            email: data.email || baseWithApp.email,
            phone: data.phone || baseWithApp.phone,
            dob: data.dob || baseWithApp.dob || "",
            title: data.title || baseWithApp.title,
            experience: String(data.experience_years ?? baseWithApp.experience),
            specialty: Array.isArray(data.specialties) ? data.specialties.join(", ") : (data.specialties || baseWithApp.specialty),
            languages: Array.isArray(data.languages) ? data.languages.join(", ") : (data.languages || baseWithApp.languages),
            degree: data.degree || baseWithApp.degree,
            bio: data.bio && data.bio !== "PENDING_WIZARD_COMPLETION" ? data.bio : (baseWithApp.bio !== "PENDING_WIZARD_COMPLETION" ? baseWithApp.bio : ""),
            avatar: data.avatar_url || baseWithApp.avatar,
            pricePerMin: String(data.price_per_min ?? baseWithApp.pricePerMin),
            consultationFee: String(data.consultation_fee ?? baseWithApp.consultationFee ?? "500")
          };

          const hasSavedDbBio = Boolean(data.bio && data.bio !== "PENDING_WIZARD_COMPLETION" && data.bio.trim() !== "");
          if (data.status) {
            setAstroStatus(String(data.status).toUpperCase());
          }
          if (typeof data.is_online === "boolean") {
            setIsChatOnline(data.is_online);
          } else {
            setIsChatOnline(true);
            broadcastStatus(true);
          }
          
          setProfile(dbProfile);
          localStorage.setItem(`Ishavya_astro_profile_${astroId}`, JSON.stringify(dbProfile));
          const alreadyCompletedLocally = (() => {
            try {
              return localStorage.getItem(`Ishavya_astro_profile_completed_${astroId}`) === "true";
            } catch {
              return false;
            }
          })();

          if (hasSavedDbBio || alreadyCompletedLocally) {
            setProfileCompleted(true);
            localStorage.setItem(`Ishavya_astro_profile_completed_${astroId}`, "true");
            localStorage.setItem(`Ishavya_astro_wizard_done_${astroId}`, "true");
            setShowProfileWizard(false);
          } else {
            setProfileCompleted(false);
            if (!localStorage.getItem(`Ishavya_astro_wizard_done_${astroId}`)) {
              setShowProfileWizard(true);
            }
          }
        } else if (cachedApp) {
          const merged = mergeOnboardingIntoProfile(currentP, cachedApp);
          setProfile(merged);
          localStorage.setItem(`Ishavya_astro_profile_${astroId}`, JSON.stringify(merged));
          const alreadyCompletedLocally = (() => {
            try {
              return localStorage.getItem(`Ishavya_astro_profile_completed_${astroId}`) === "true";
            } catch {
              return false;
            }
          })();
          if (alreadyCompletedLocally) {
            setProfileCompleted(true);
            setShowProfileWizard(false);
          } else {
            setProfileCompleted(false);
            if (!localStorage.getItem(`Ishavya_astro_wizard_done_${astroId}`)) {
              setShowProfileWizard(true);
            }
          }
        }
      } catch (e) {}
    };

    fetchAndSyncAstroProfile();

    const syncAll = () => {
      fetchSessions();
      fetchDatabaseData();
    };

    window.addEventListener("storage", syncAll);
    window.addEventListener("focus", syncAll);

    fetchSessions();
    fetchDatabaseData();

    const sub = supabase
      .channel(`incoming-requests-${currentAstroId}`)
      .on("postgres_changes", { event: "*", schema: "public", table: "chat_sessions", filter: `astrologer_id=eq.${currentAstroId}` }, () => {
        fetchSessions();
        fetchDatabaseData();
      })
      .subscribe();

    return () => {
      window.removeEventListener("storage", syncAll);
      window.removeEventListener("focus", syncAll);
      supabase.removeChannel(sub);
    };
  }, [user, currentAstroId]);

  useConsultSocket(Boolean(currentAstroId && currentAstroId !== "00000000-0000-0000-0000-000000000001"), (type, data) => {
    if (type === "session:new" && data?.session) {
      const incoming = data.session;
      setAcceptedSessionIds((prev) => {
        if (!prev.has(incoming.id)) return prev;
        const copy = new Set(prev);
        copy.delete(incoming.id);
        try { localStorage.setItem("Ishavya_accepted_session_ids", JSON.stringify(Array.from(copy))); } catch {}
        return copy;
      });
      setActiveSession((prev: any) => (prev && prev.id === incoming.id ? { ...prev, ...incoming } : prev));
      fetchSessions();
    }
    if (type === "session:status" && data?.session) {
      const updated = data.session;
      setSessions((prev) => prev.map((s) => (s.id === updated.id ? { ...s, ...updated } : s)));
      setActiveSession((prev: any) => (prev && prev.id === updated.id ? { ...prev, ...updated } : prev));
      if (["completed", "ended", "declined"].includes(updated.status)) {
        setAcceptedSessionIds((prev) => {
          if (!prev.has(updated.id)) return prev;
          const copy = new Set(prev);
          copy.delete(updated.id);
          try { localStorage.setItem("Ishavya_accepted_session_ids", JSON.stringify(Array.from(copy))); } catch {}
          return copy;
        });
        try { localStorage.removeItem(`Ishavya_session_start_time_${updated.id}`); } catch {}
        fetchSessions();
        fetchDatabaseData();
      }
    }
    if (type === "chat:message" && data?.sessionId === activeSession?.id && data?.message) {
      const m = data.message;
      const text = m.text || m.message_text;
      if (text === "Namaste! Astrologer will join your chat soon.") return;
      const newMsg = {
        ...m,
        sender: m.sender || m.sender_type,
        text,
        recommendedProduct: m.recommended_product_slug ? remedyProducts.find((p) => p.slug === m.recommended_product_slug) : null,
      };
      setMessages((prev) => {
        const idx = prev.findIndex((x) => x.id === newMsg.id || (x.text?.trim() === newMsg.text?.trim() && x.sender === newMsg.sender));
        if (idx !== -1) {
          const copy = [...prev];
          copy[idx] = newMsg;
          return copy;
        }
        return [...prev, newMsg];
      });
    }
  });

  const [isSeekerTyping, setIsSeekerTyping] = useState(false);
  const seekerTypingTimerRef = useRef<any>(null);
  const messagesEndRef = useRef<HTMLDivElement | null>(null);

  const scrollToBottom = () => {
    messagesEndRef.current?.scrollIntoView({ behavior: "smooth" });
  };

  useEffect(() => {
    scrollToBottom();
  }, [messages, isSeekerTyping]);

  useEffect(() => {
    if (!activeSession?.id) return;

    fetchMessages(activeSession.id);

    const channel = supabase
      .channel(`astro-messages-${activeSession.id}`)
      .on("postgres_changes", { event: "INSERT", schema: "public", table: "chat_messages", filter: `session_id=eq.${activeSession.id}` }, payload => {
        if (payload.new) {
          const newMsg = {
            id: payload.new.id,
            session_id: payload.new.session_id,
            sender: payload.new.sender || payload.new.sender_type,
            text: payload.new.text || payload.new.message_text,
            created_at: payload.new.created_at || new Date().toISOString(),
            recommendedProduct: payload.new.recommended_product_slug ? remedyProducts.find(p => p.slug === payload.new.recommended_product_slug) : null
          };
          setMessages(prev => {
            const index = prev.findIndex(m => m.id === newMsg.id || (m.text?.trim() === newMsg.text?.trim() && m.sender === newMsg.sender));
            if (index !== -1) {
              const updated = [...prev];
              updated[index] = newMsg;
              return updated;
            }
            return [...prev, newMsg];
          });
        }
      })
      .subscribe();

    const astroTypingChannel = supabase
      .channel(`typing-${activeSession.id}`)
      .on("broadcast", { event: "typing" }, payload => {
        if (payload.payload?.sender === "user") {
          setIsSeekerTyping(true);
          if (seekerTypingTimerRef.current) clearTimeout(seekerTypingTimerRef.current);
          seekerTypingTimerRef.current = setTimeout(() => setIsSeekerTyping(false), 3000);
        }
      })
      .on("broadcast", { event: "end-chat" }, () => {
        fetchSessions();
        setActiveSession(prev => prev ? { ...prev, status: "completed" } : null);
      })
      .subscribe();

    const syncSeekerTypingStorage = () => {
      try {
        const lastTyping = localStorage.getItem(`Ishavya_typing_${activeSession.id}_user`);
        if (lastTyping && Date.now() - Number(lastTyping) < 3000) {
          setIsSeekerTyping(true);
          if (seekerTypingTimerRef.current) clearTimeout(seekerTypingTimerRef.current);
          seekerTypingTimerRef.current = setTimeout(() => setIsSeekerTyping(false), 3000);
        }
      } catch (e) {}
    };

    window.addEventListener("storage", syncSeekerTypingStorage);

    return () => {
      if (seekerTypingTimerRef.current) clearTimeout(seekerTypingTimerRef.current);
      window.removeEventListener("storage", syncSeekerTypingStorage);
      supabase.removeChannel(channel);
      supabase.removeChannel(astroTypingChannel);
    };
  }, [activeSession?.id]);

  const handleReplyChange = (val: string) => {
    setReply(val);
    if (!activeSession?.id) return;

    try {
      localStorage.setItem(`Ishavya_typing_${activeSession.id}_astrologer`, String(Date.now()));
      window.dispatchEvent(new Event("storage"));
    } catch (e) {}

    try {
      supabase.channel(`typing-${activeSession.id}`).send({
        type: "broadcast",
        event: "typing",
        payload: { sender: "astrologer", timestamp: Date.now() }
      });
    } catch (e) {}
  };

  const fetchDatabaseData = async () => {
    try {
      let loadedTxns: any[] = [];
      try {
        const res: any = await api("/consult/earnings/mine");
        if (Array.isArray(res?.transactions)) {
          loadedTxns = res.transactions;
        }
      } catch {
        const allIds = getAllAstroIds();
        const { data: txns } = await supabase
          .from("astrologer_transactions")
          .select("*")
          .in("astrologer_id", allIds)
          .order("created_at", { ascending: false });
        loadedTxns = txns || [];
      }

      const todayStart = new Date();
      todayStart.setHours(0, 0, 0, 0);

      const monthStart = new Date();
      monthStart.setDate(1);
      monthStart.setHours(0, 0, 0, 0);

      let todaySum = 0;
      let monthSum = 0;
      let lifetimeSum = 0;

      loadedTxns.forEach(t => {
        const amount = Number(t.amount) || 0;
        const created = new Date(t.created_at || Date.now()).getTime();
        lifetimeSum += amount;
        if (created >= todayStart.getTime()) todaySum += amount;
        if (created >= monthStart.getTime()) monthSum += amount;
      });

      setDbTransactions(loadedTxns);
      setFinancialStats(prev => ({
        ...prev,
        todayEarnings: todaySum,
        monthlyEarnings: monthSum,
        lifetimeEarnings: lifetimeSum,
        totalConsultations: loadedTxns.length
      }));
    } catch (e) {}

    try {
      const { data: revs } = await supabase
        .from("astrologer_reviews")
        .select("*")
        .eq("astrologer_id", currentAstroId)
        .order("created_at", { ascending: false });

      if (revs && revs.length > 0) {
        setDbReviews(revs);
        const avg = revs.reduce((acc, r) => acc + (Number(r.rating) || 5), 0) / revs.length;
        setFinancialStats(prev => ({ ...prev, averageRating: Number(avg.toFixed(2)) }));
      }
    } catch (e) {}



    try {
      const { data: prods } = await supabase
        .from("products")
        .select("*")
        .eq("is_active", true)
        .order("name", { ascending: true });
      if (prods && prods.length > 0) {
        const mapped = prods.map(p => ({
          ...p,
          price: p.price / 100
        }));
        setDbRemedyProducts(mapped);
      }
    } catch (e) {}
  };

  const handleLogout = async () => {
    try {
      localStorage.removeItem("Ishavya_astro_onboarding_app_current");
      localStorage.removeItem("Ishavya_mock_session");
      localStorage.removeItem(`Ishavya_astro_onboarding_app_${currentAstroId}`);
      localStorage.removeItem(`Ishavya_astro_profile_${currentAstroId}`);
      localStorage.removeItem(`Ishavya_astro_wizard_done_${currentAstroId}`);
      localStorage.removeItem(`Ishavya_astro_profile_completed_${currentAstroId}`);
      await logout();
    } catch (e) {}
    navigate("/auth?role=astrologer");
  };

  const toggleChatOnline = async () => {
    const nextStatus = !isChatOnline;
    setIsChatOnline(nextStatus);
    broadcastStatus(nextStatus);
  };



  const broadcastStatus = async (statusBool: boolean) => {
    try {
      const existing = JSON.parse(localStorage.getItem("Ishavya_registered_astrologers") || "[]");
      if (Array.isArray(existing) && existing.length > 0) {
        const updated = existing.map((a: any) => {
          if (a.id === currentAstroId || !user?.id) {
            return { ...a, status: statusBool ? "online" : "offline" };
          }
          return a;
        });
        localStorage.setItem("Ishavya_registered_astrologers", JSON.stringify(updated));
      }

      localStorage.setItem("Ishavya_global_online_status", JSON.stringify({
        userId: currentAstroId,
        isOnline: statusBool,
        timestamp: Date.now()
      }));

      window.dispatchEvent(new Event("storage"));
    } catch (e) {}

    try {
      if (currentAstroId && currentAstroId !== "00000000-0000-0000-0000-000000000001") {
        await api("/admin/onboarding/profile", {
          method: "PUT",
          body: JSON.stringify({ is_online: statusBool }),
        });
      }
    } catch (e) {}
  };

  const fetchSessions = async () => {
    let sessionList: any[] = [];
    const allIds = getAllAstroIds();
    try {
      const res: any = await api("/consult/sessions");
      if (Array.isArray(res?.sessions) && res.sessions.length > 0) {
        sessionList = res.sessions;
      }
    } catch (e) {}

    if (sessionList.length === 0) {
      try {
        const orFilter = allIds.map(id => `astrologer_id.eq.${id}`).join(",");
        const { data } = await supabase
          .from("chat_sessions")
          .select("*")
          .or(orFilter)
          .order("created_at", { ascending: false });
        if (data && data.length > 0) sessionList = data;
      } catch (e) {}
    }

    try {
      const latestLocal = localStorage.getItem("Ishavya_latest_live_session");
      if (latestLocal) {
        const parsed = JSON.parse(latestLocal);
        if (allIds.includes(parsed.astrologer_id) || !parsed.astrologer_id) {
          if (!sessionList.some(s => s.id === parsed.id)) {
            sessionList.unshift(parsed);
          }
        }
      }
    } catch (e) {}

    sessionList.sort((a, b) => {
      const statusWeight = (status: string) => {
        if (status === "pending") return 3;
        if (status === "active") return 2;
        if (status === "completed") return 1;
        return 0;
      };

      const weightA = statusWeight(a.status);
      const weightB = statusWeight(b.status);

      if (weightA !== weightB) {
        return weightB - weightA;
      }

      const timeA = new Date(a.created_at || 0).getTime();
      const timeB = new Date(b.created_at || 0).getTime();
      return timeB - timeA;
    });

    setSessions(sessionList);
    fetchSeekerNames(sessionList);

    if (activeSession) {
      const match = sessionList.find(s => s.id === activeSession.id);
      if (match && (match.status !== activeSession.status || match.last_duration !== activeSession.last_duration)) {
        setActiveSession(match);
      }
    }
  };

  const fetchSeekerNames = async (sessionList: any[]) => {
    const userIds = Array.from(new Set(sessionList.map(s => s.user_id).filter(Boolean)));
    if (userIds.length === 0) return;
    try {
      const { data } = await supabase
        .from("users")
        .select("id, full_name")
        .in("id", userIds);
      if (data && data.length > 0) {
        const mapping: Record<string, string> = {};
        data.forEach(u => {
          mapping[u.id] = u.full_name;
        });
        setSeekerNames(prev => ({ ...prev, ...mapping }));
      }
    } catch (e) {}
  };

  const getTransactionUserName = (t: any) => {
    const session = sessions.find(s => s.id === t.session_id);
    if (session) {
      const resolvedName = session.user_name || session.user_email?.split("@")[0] || seekerNames[session.user_id];
      if (resolvedName) return resolvedName;
    }

    if (t.user_name && t.user_name.startsWith("Seeker #")) {
      const sliceId = t.user_name.replace("Seeker #", "").trim();
      const matchedUserId = Object.keys(seekerNames).find(key => key.slice(0, 6) === sliceId || key.slice(0, 8) === sliceId);
      if (matchedUserId) {
        return seekerNames[matchedUserId];
      }
    }

    return t.user_name || "Seeker";
  };
  const saveProfile = async () => {
    try {
      const updatedProfile = { ...profile };
      if (!updatedProfile.bio || updatedProfile.bio === "PENDING_WIZARD_COMPLETION" || updatedProfile.bio.trim() === "") {
        updatedProfile.bio = "Certified Vedic Astrologer guiding seekers with sacred remedies, Kundali readings, and traditional wisdom.";
      }
      setProfile(updatedProfile);
      setProfileCompleted(true);
      localStorage.setItem(`Ishavya_astro_profile_${currentAstroId}`, JSON.stringify(updatedProfile));
      localStorage.setItem(`Ishavya_astro_wizard_done_${currentAstroId}`, "true");
      localStorage.setItem(`Ishavya_astro_profile_completed_${currentAstroId}`, "true");
      await syncProfileToDBAndLocal(updatedProfile);
    } catch (e) {}

    setShowProfileWizard(false);
    setActiveTab("overview");
  };

  const acceptSession = async (s: any) => {
    const updatedSet = new Set(acceptedSessionIds);
    updatedSet.add(s.id);
    setAcceptedSessionIds(updatedSet);
    try {
      localStorage.setItem("Ishavya_accepted_session_ids", JSON.stringify(Array.from(updatedSet)));
      localStorage.setItem(`Ishavya_session_start_time_${s.id}`, Date.now().toString());
    } catch (e) {}

    const activeObj = { ...s, status: "active" };
    setActiveSession(activeObj);
    setActiveTab("workstation");

    try {
      const startKey = `Ishavya_session_start_time_${s.id}`;
      if (s.status === "pending" || !localStorage.getItem(startKey)) {
        localStorage.setItem(startKey, String(Date.now()));
      }
    } catch {}

    setSessions(prev => prev.map(item => item.id === s.id ? { ...item, status: "active" } : item));

    try {
      const latestLocal = localStorage.getItem("Ishavya_latest_live_session");
      if (latestLocal) {
        const parsed = JSON.parse(latestLocal);
        if (parsed.id === s.id) {
          parsed.status = "active";
          localStorage.setItem("Ishavya_latest_live_session", JSON.stringify(parsed));
          window.dispatchEvent(new Event("storage"));
        }
      }
    } catch (e) {}

    try {
      await api(`/consult/sessions/${s.id}/status`, {
        method: "PATCH",
        body: JSON.stringify({ status: "active" }),
      });
    } catch (e) {
      try {
        await supabase.from("chat_sessions").update({ status: "active", astrologer_id: currentAstroId }).eq("id", s.id);
      } catch {}
    }

    try {
      await api(`/consult/sessions/${s.id}/messages`, {
        method: "POST",
        body: JSON.stringify({ text: "Astrologer is here to help you." }),
      });
    } catch (e) {
      try {
        await supabase.from("chat_messages").insert({
          session_id: s.id,
          sender: "astrologer",
          sender_type: "astrologer",
          text: "Astrologer is here to help you.",
          message_text: "Astrologer is here to help you."
        });
      } catch {}
    }

    fetchMessages(s.id);
  };

  const rejectSession = async (s: any) => {
    try {
      await api(`/consult/sessions/${s.id}/status`, {
        method: "PATCH",
        body: JSON.stringify({ status: "declined" }),
      });
      setSessions(prev => prev.filter(item => item.id !== s.id));
      if (activeSession?.id === s.id) setActiveSession(null);
    } catch {
      setSessions(prev => prev.filter(item => item.id !== s.id));
    }
  };

  const fetchMessages = async (sessionId: string) => {
    let loadedMsgs: any[] = [];
    try {
      const res: any = await api(`/consult/sessions/${sessionId}/messages`);
      const data = res?.messages;
      if (Array.isArray(data) && data.length > 0) {
        const filtered = data.filter((m: any) => (m.text || m.message_text) !== "Namaste! Astrologer will join your chat soon.");
        loadedMsgs = filtered.map((m: any) => ({
          ...m,
          sender: m.sender || m.sender_type,
          text: m.text || m.message_text,
          recommendedProduct: m.recommended_product_slug ? remedyProducts.find(p => p.slug === m.recommended_product_slug) : null
        }));
      }
    } catch (e) {}

    try {
      const localMsgs = JSON.parse(localStorage.getItem(`Ishavya_live_chat_${sessionId}`) || "[]");
      if (Array.isArray(localMsgs) && localMsgs.length > 0) {
        const filteredLocal = localMsgs.filter(lm => lm.text !== "Namaste! Astrologer will join your chat soon.");
        filteredLocal.forEach(lm => {
          const index = loadedMsgs.findIndex(m => m.id === lm.id || (m.text?.trim() === lm.text?.trim() && m.sender === lm.sender));
          if (index === -1) {
            loadedMsgs.push(lm);
          }
        });
      }
    } catch (e) {}

    setMessages(loadedMsgs);
  };

  const sendMessage = async (customText?: string, productRemedy?: any) => {
    const messageText = customText || reply;
    if (!messageText.trim() && !productRemedy) return;
    if (!activeSession || ["completed", "ended", "declined"].includes(activeSession.status)) return;

    const newMsg = {
      id: Date.now().toString(),
      session_id: activeSession.id,
      sender: "astrologer",
      text: messageText,
      recommendedProduct: productRemedy || null,
      created_at: new Date().toISOString()
    };

    setMessages(prev => [...prev, newMsg]);
    if (!customText) setReply("");

    // The saved row can differ from what was typed: the database hides contact
    // details. Show and keep only the saved version.
    let savedRow: any = null;
    try {
      const res: any = await api(`/consult/sessions/${activeSession.id}/messages`, {
        method: "POST",
        body: JSON.stringify({
          text: messageText,
          recommended_product_slug: productRemedy?.slug || null,
        }),
      });
      savedRow = res?.message || null;
    } catch (e) {
      try {
        const { data } = await supabase.from("chat_messages").insert({
          session_id: activeSession.id,
          sender: "astrologer",
          sender_type: "astrologer",
          text: messageText,
          message_text: messageText,
          recommended_product_slug: productRemedy?.slug || null
        }).select().single();
        savedRow = data || null;
      } catch {}
    }
    if (!savedRow) return;

    const saved = {
      ...savedRow,
      sender: savedRow.sender || savedRow.sender_type || "astrologer",
      text: savedRow.text || savedRow.message_text,
      recommendedProduct: productRemedy || null,
    };
    setMessages(prev => settleSentMessage(prev, newMsg.id, saved));

    try {
      const existingKey = `Ishavya_live_chat_${activeSession.id}`;
      const existing = JSON.parse(localStorage.getItem(existingKey) || "[]");
      const updated = [...existing, saved];
      localStorage.setItem(existingKey, JSON.stringify(updated));
      window.dispatchEvent(new Event("storage"));
    } catch (e) {}
  };

  const endSession = async () => {
    if (!activeSession) return;

    const endedAt = new Date().toISOString();
    const sessionStartStr = localStorage.getItem(`Ishavya_session_start_time_${activeSession.id}`);
    const startTime = sessionStartStr ? parseInt(sessionStartStr) : new Date(activeSession.created_at || Date.now()).getTime();
    const endTime = Date.now();
    const durationMins = Math.max(1, Math.round((endTime - startTime) / (1000 * 60)));
    const ratePerMin = parseFloat(profile.pricePerMin) || 20;
    const totalAmount = durationMins * ratePerMin;

    try {
      const endChannel = supabase.channel(`typing-${activeSession.id}`);
      endChannel.subscribe(async (status) => {
        if (status === 'SUBSCRIBED') {
          await endChannel.send({
            type: "broadcast",
            event: "end-chat",
            payload: { sessionId: activeSession.id }
          });
          supabase.removeChannel(endChannel);
        }
      });
    } catch (e) {}

    let updatedLastDuration: string | undefined;
    try {
      const statusRes: any = await api(`/consult/sessions/${activeSession.id}/status`, {
        method: "PATCH",
        body: JSON.stringify({
          status: "completed",
          ended_at: endedAt,
          started_at: new Date(startTime).toISOString(),
        }),
      });
      updatedLastDuration = statusRes?.session?.last_duration;
    } catch {
      try {
        await supabase.from("chat_sessions").update({
          status: "completed",
          ended_at: endedAt
        }).eq("id", activeSession.id);
      } catch {}
    }

    try {
      localStorage.removeItem(`Ishavya_session_start_time_${activeSession.id}`);
    } catch (e) {}

    setAcceptedSessionIds(prev => {
      const copy = new Set(prev);
      copy.delete(activeSession.id);
      try {
        localStorage.setItem("Ishavya_accepted_session_ids", JSON.stringify(Array.from(copy)));
      } catch (e) {}
      return copy;
    });

    setSessions(prev => prev.map(item => item.id === activeSession.id ? { ...item, status: "completed", ...(updatedLastDuration ? { last_duration: updatedLastDuration } : {}) } : item));
    setActiveSession(prev => prev ? { ...prev, status: "completed", ...(updatedLastDuration ? { last_duration: updatedLastDuration } : {}) } : null);
    fetchDatabaseData();
    fetchSessions();
  };

  const filteredSessions = sessions.filter(s => {
    if (filterTab === "active") {
      return (s.status === "active" || s.status === "pending" || acceptedSessionIds.has(s.id)) && s.status !== "completed" && s.status !== "ended" && s.status !== "declined";
    }
    return true;
  });

  const pendingCount = sessions.filter(s => s.status === "pending").length;
  const pendingSession = sessions.find(s => s.status === "pending");

  const mockStr = localStorage.getItem("Ishavya_mock_session");
  const currentUser = user || (mockStr ? JSON.parse(mockStr) : null);
  const isAstrologer = (currentUser as any)?.role === "astrologer" || (currentUser as any)?.user_metadata?.role === "astrologer";

  if (!currentUser || !isAstrologer) {
    return (
      <div className="min-h-screen bg-[#FAF6F0] flex items-center justify-center p-4" style={{ fontFamily: SANS }}>
        <div className="bg-white border-2 border-amber-900/15 rounded-3xl p-8 max-w-md w-full shadow-2xl space-y-6 text-center">
          <div className="w-16 h-16 rounded-2xl bg-[#5B1F24] text-amber-300 flex items-center justify-center mx-auto shadow-md">
            <Award size={32} />
          </div>
          <div>
            <span className="px-3 py-1 rounded-full text-[10px] font-extrabold uppercase bg-amber-100 text-amber-800 border border-amber-300">
              Verified Scholar Access
            </span>
            <h1 className="text-2xl font-extrabold text-[#5B1F24] mt-2" style={{ fontFamily: SERIF }}>Ishavya Scholar Portal</h1>
            <p className="text-xs text-amber-900/60 mt-1 font-medium">Sign in with your registered email to manage your consultation workstation.</p>
          </div>

          {currentUser && (
            <div className="p-3 rounded-xl bg-amber-50 text-amber-900 text-xs font-bold border border-amber-200">
              You're signed in as a customer. Sign in with your astrologer email to open the workstation.
            </div>
          )}

          {/* Astrologers sign in with a code sent to their registered email.
              The portal used to take a phone number and accept any 6 digits,
              which let anyone open any astrologer's workstation. */}
          <button
            onClick={() => navigate("/auth?role=astrologer")}
            className="w-full py-3.5 rounded-xl text-xs font-bold text-white shadow-md active:scale-95 transition-all flex items-center justify-center gap-2"
            style={{ background: `linear-gradient(135deg, ${MAROON}, #7A2A30)` }}
          >
            <span>Sign In with Email Code</span>
            <Send size={14} />
          </button>

          <div className="pt-4 border-t border-amber-900/10 flex items-center justify-between text-xs font-semibold text-amber-900/60">
            <button onClick={() => navigate("/")} className="hover:underline hover:text-[#5B1F24]">← Return Home</button>
            <span>Need Help? Contact Support</span>
          </div>
        </div>
      </div>
    );
  }

  const isRejectedOrBlocked =
    String(onboardingApp?.status || "").toUpperCase() === "REJECTED" ||
    astroStatus === "BLOCKED";

  if (isRejectedOrBlocked) {
    return (
      <div className="min-h-screen bg-[#FAF6F0] flex items-center justify-center p-4" style={{ fontFamily: SANS }}>
        <div className="max-w-md w-full bg-white rounded-3xl p-8 shadow-xl border border-rose-200 text-center space-y-5">
          <div className="w-14 h-14 rounded-2xl mx-auto flex items-center justify-center bg-rose-50 text-rose-600 border border-rose-200">
            <AlertTriangle size={26} />
          </div>
          <div>
            <h1 className="text-xl font-bold text-[#5B1F24]" style={{ fontFamily: SERIF }}>
              Application Rejected
            </h1>
            <p className="text-xs text-amber-900/70 mt-2 leading-relaxed">
              Your astrologer application or account access has been rejected by the admin team. You cannot access the astrologer workstation or go live.
            </p>
          </div>
          <div className="flex items-center justify-center gap-3 pt-2">
            <button
              onClick={handleLogout}
              className="px-5 py-2.5 rounded-xl text-xs font-bold text-white bg-[#5B1F24] hover:bg-[#7A2A30] cursor-pointer"
            >
              Sign Out
            </button>
          </div>
        </div>
      </div>
    );
  }

  const isApprovedAndLive = (onboardingApp?.status === "APPROVED" && onboardingApp?.is_live === true) || bypassedOnboarding;

  if (!isApprovedAndLive) {
    if (!onboardingApp) {
      return (
        <AstrologerOnboardingWizard
          initialPhone={user?.user_metadata?.phone || profile.phone}
          astroId={currentAstroId}
          onComplete={(appData) => {
            setOnboardingApp(appData);
          }}
        />
      );
    }

    return (
      <AstrologerOnboardingStatus
        application={onboardingApp}
        onEnterDashboard={() => {
          try {
            localStorage.setItem(`Ishavya_astro_wizard_done_${currentAstroId}`, "true");
          } catch (e) {}
          setBypassedOnboarding(true);
        }}
      />
    );
  }

  return (
    <div className="h-screen max-h-screen flex flex-col bg-[#FAF6F0] overflow-hidden" style={{ fontFamily: SANS, color: "#4A3E31" }}>
      <style>{`
        .scrollbar-none::-webkit-scrollbar {
          display: none;
        }
        .scrollbar-none {
          -ms-overflow-style: none;
          scrollbar-width: none;
        }
      `}</style>
      
      <header className="px-4 md:px-6 py-2.5 md:py-3.5 flex flex-col md:flex-row md:items-center justify-between gap-3 md:gap-4 sticky top-0 z-40 transition-all duration-500" style={{ background: "rgba(250,247,242,0.97)", backdropFilter: "blur(12px)", borderBottom: "1px solid rgba(91,31,36,0.1)", boxShadow: "0 2px 24px rgba(91,31,36,0.06)" }}>
        <div className="flex items-center gap-3.5">
          <div className="relative">
            <img src={profile.avatar} alt={profile.name} className="w-11 h-11 rounded-2xl object-cover border-2 border-amber-300 shadow-md" loading="lazy" decoding="async" />
            <span className={`absolute -bottom-1 -right-1 w-3.5 h-3.5 rounded-full border-2 border-[#FAF7F2] ${isChatOnline ? "bg-emerald-400 animate-pulse" : "bg-gray-400"}`} />
          </div>
          <div>
            <div className="flex items-center gap-2">
              <h1 className="text-base font-bold text-[#5B1F24] tracking-wide" style={{ fontFamily: SERIF }}>{profile.name}</h1>
              <span className="px-2 py-0.5 rounded-full text-[9px] font-extrabold bg-amber-400/10 text-amber-800 border border-amber-400/20 flex items-center gap-1">
                <Award size={10} /> Certified Scholar
              </span>
            </div>
            <p className="text-xs text-amber-900/60 font-semibold">{profile.title} • ₹{profile.pricePerMin}/min</p>
          </div>
        </div>

        <div className="flex items-center gap-2.5 flex-wrap">
          {!["APPROVED", "ACTIVATED"].includes(String(onboardingApp?.status || "").toUpperCase()) && !onboardingApp?.is_live && (
            <button
              onClick={() => {
                try {
                  localStorage.removeItem(`Ishavya_astro_wizard_done_${currentAstroId}`);
                } catch {}
                setBypassedOnboarding(false);
              }}
              className="px-3.5 py-2 rounded-xl text-xs font-extrabold tracking-wide transition-all flex items-center gap-2 border bg-amber-50 text-amber-900 border-amber-300/70 hover:bg-amber-100 shadow-sm active:scale-95 cursor-pointer"
            >
              <span className="relative flex h-2 w-2">
                <span className="animate-ping absolute inline-flex h-full w-full rounded-full bg-amber-400 opacity-75" />
                <span className="relative inline-flex rounded-full h-2 w-2 bg-amber-500" />
              </span>
              <span>Onboarding</span>
            </button>
          )}

          {pendingCount > 0 && (
            <button
              onClick={() => setActiveTab("workstation")}
              className="px-3 py-1.5 rounded-xl bg-amber-400 text-black font-extrabold text-xs flex items-center gap-1.5 animate-bounce shadow-md"
            >
              <Bell size={14} />
              <span>{pendingCount} Ringing</span>
            </button>
          )}

          <button
            onClick={toggleChatOnline}
            className={`px-3.5 py-2 rounded-xl text-xs font-extrabold tracking-wide transition-all flex items-center gap-1.5 border shadow-sm active:scale-95 ${
              isChatOnline
                ? "bg-emerald-50 text-emerald-700 border-emerald-200 hover:bg-emerald-100"
                : "bg-amber-900/5 text-amber-900/60 border-amber-900/10 hover:bg-amber-900/10"
            }`}
          >
            <MessageSquare size={13} />
            <span>CHAT: {isChatOnline ? "ONLINE" : "OFFLINE"}</span>
          </button>



          <button
            onClick={handleLogout}
            title="Log Out Astrologer Session"
            className="px-3.5 py-2 rounded-xl text-xs font-extrabold tracking-wide bg-red-50 hover:bg-red-100 text-red-700 border border-red-200/60 transition-all flex items-center gap-1.5 shadow-sm active:scale-95"
          >
            <LogOut size={14} />
            <span className="hidden sm:inline">Logout</span>
          </button>
        </div>
      </header>

      <div className="flex-1 flex flex-col lg:flex-row overflow-hidden">
        
        <aside className="w-full lg:w-64 bg-[#FCFAF7] border-b lg:border-b-0 lg:border-r border-amber-900/10 p-3 lg:p-4 flex flex-row lg:flex-col justify-start lg:justify-between overflow-x-auto lg:overflow-y-auto shrink-0 scrollbar-none">
          <div className="flex lg:flex-col gap-1.5 lg:space-y-1 w-full">
            {[
              { id: "overview", label: "Dashboard & Analytics", icon: BarChart2 },
              { id: "workstation", label: "Live Workstation & Queue", icon: MessageCircle, badge: pendingCount },
              { id: "slots", label: "Booking Slots", icon: Calendar },
              { id: "wallet", label: "Earnings & Wallet", icon: Wallet },
              { id: "reviews", label: "Ratings & Reviews", icon: Star, soon: !FEATURE_ASTRO_REVIEWS },
              { id: "remedies", label: "Remedies Catalog", icon: ShoppingBag },
              { id: "profile", label: "Profile & Rate Settings", icon: User }
            ].map(tab => {
              const Icon = tab.icon;
              const isActive = activeTab === tab.id;
              const soon = "soon" in tab && tab.soon;
              return (
                <button
                  key={tab.id}
                  onClick={() => { if (!soon) setActiveTab(tab.id as MainTab); }}
                  disabled={soon}
                  title={soon ? "Coming soon" : undefined}
                  className={`${soon ? "opacity-50 cursor-not-allowed " : ""}w-auto lg:w-full px-3.5 py-2.5 lg:py-3 rounded-xl lg:rounded-2xl text-[11px] lg:text-xs font-bold lg:font-extrabold flex items-center justify-between gap-2.5 transition-all whitespace-nowrap ${
                    isActive
                      ? "text-white shadow-md"
                      : "text-amber-900/80 hover:text-[#5B1F24] hover:bg-amber-900/10"
                  }`}
                  style={isActive ? { background: `linear-gradient(135deg, ${MAROON}, #8C1D24)` } : {}}
                >
                  <div className="flex items-center gap-2 lg:gap-3">
                    <Icon size={16} className={isActive ? "text-amber-300" : "text-amber-900/60"} />
                    <span>{tab.label}</span>
                  </div>
                  {soon ? (
                    <span className="px-1.5 py-0.5 rounded-full text-[9px] font-extrabold bg-amber-900/10 text-amber-900/70">
                      Soon
                    </span>
                  ) : null}
                  {"badge" in tab && tab.badge ? (
                    <span className="px-1.5 py-0.5 rounded-full text-[9px] font-extrabold bg-amber-400 text-black">
                      {"badge" in tab ? tab.badge : null}
                    </span>
                  ) : null}
                </button>
              );
            })}
          </div>

          <div className="hidden lg:block pt-4 border-t border-amber-900/15 mt-6 space-y-3">
            <div className="p-3.5 rounded-2xl bg-white border border-amber-900/10 text-xs shadow-xs">
              <p className="text-xs font-bold text-[#5B1F24] mb-1" style={{ fontFamily: SERIF }}>Ishavya Scholar Helpline</p>
              <p className="text-[10px] text-amber-900/70 leading-relaxed">Questions? Email support@ishavya.com.</p>
            </div>
          </div>
        </aside>

        <main className="flex-1 min-h-0 flex flex-col overflow-hidden bg-[#FAF6F0]">
              {/* TAB 0: DASHBOARD & ANALYTICS OVERVIEW */}
          {activeTab === "overview" && (
            <div className="p-6 sm:p-8 space-y-6 max-w-6xl mx-auto w-full overflow-y-auto">
              
               {/* Profile Completion Alert Banner */}
              {(!profileCompleted || !profile.bio || profile.bio === "PENDING_WIZARD_COMPLETION" || profile.bio.trim() === "") && (
                <div className="p-5 rounded-3xl bg-gradient-to-r from-amber-500/10 via-amber-400/20 to-amber-500/10 border border-amber-500/30 flex flex-col md:flex-row items-center justify-between gap-4 shadow-xs">
                  <div className="flex items-center gap-3.5">
                    <div className="p-3 rounded-2xl bg-amber-500 text-black shrink-0 font-extrabold shadow-sm">
                      <Sparkles size={20} />
                    </div>
                    <div>
                      <h3 className="font-bold text-sm text-[#5B1F24]" style={{ fontFamily: SERIF }}>
                        Complete Your Scholar Profile & Practice Details
                      </h3>
                      <p className="text-xs text-amber-900/70 mt-0.5">
                        Upload your photo, set per-minute consultation rate (₹/min), languages & bio so users can book you on the Consult page.
                      </p>
                    </div>
                  </div>
                  <div className="flex items-center gap-2 shrink-0 w-full md:w-auto">
                    <button
                      onClick={() => setActiveTab("profile")}
                      className="flex-1 md:flex-none px-5 py-2.5 rounded-2xl text-xs font-bold text-white shadow-md active:scale-95 transition-all flex items-center justify-center gap-2"
                      style={{ background: `linear-gradient(135deg, ${MAROON}, #7A2A30)` }}
                    >
                      <User size={14} />
                      <span>Complete Profile Now</span>
                    </button>
                    <button
                      onClick={() => setActiveTab("profile")}
                      className="px-4 py-2.5 rounded-2xl text-xs font-bold bg-white text-[#5B1F24] border border-amber-900/15 hover:bg-amber-50"
                    >
                      Quick Settings
                    </button>
                  </div>
                </div>
              )}

              <div>
                <h2 className="text-xl font-bold text-[#5B1F24]" style={{ fontFamily: SERIF }}>Professional Scholar Control Center</h2>
                <p className="text-xs text-amber-900/70">Overview of active consultations, seeker metrics, and total database payouts.</p>
              </div>

              <div className="max-w-md">
                <div className="p-5 rounded-3xl bg-white border border-amber-900/15 shadow-xs space-y-2">
                  <div className="flex items-center justify-between text-amber-900/60 text-xs font-bold">
                    <span>Total Consultations</span>
                    <MessageSquare size={16} className="text-[#5B1F24]" />
                  </div>
                  <h3 className="text-2xl font-black text-[#5B1F24]">{financialStats.totalConsultations} Sessions</h3>
                  <p className="text-[10px] text-emerald-600 font-bold flex items-center gap-1">
                    <TrendingUp size={11} /> Realtime Database Log
                  </p>
                </div>
              </div>

              {/* Hiding Recent Completed Consultations & Quick Controls for now */}
              {false && (
                <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
                  <div className="lg:col-span-2 p-6 rounded-3xl bg-white border border-amber-900/15 shadow-xs space-y-4">
                    <h3 className="text-sm font-bold text-[#5B1F24]" style={{ fontFamily: SERIF }}>Recent Completed Consultations</h3>
                    {sessions.filter(s => s.status === "completed").length === 0 ? (
                      <div className="p-8 text-center text-xs text-amber-900/60 bg-amber-50/50 rounded-2xl border border-amber-900/10">
                        No completed session records in database yet. Completed sessions will show here.
                      </div>
                    ) : (
                      <div className="space-y-3">
                        {sessions.filter(s => s.status === "completed").slice(0, 4).map(s => (
                          <div key={s.id} className="p-3.5 rounded-2xl bg-[#FAF6F0] border border-amber-900/10 flex items-center justify-between text-xs">
                            <div>
                              <p className="font-bold text-[#5B1F24]">{s.user_name || s.user_email?.split("@")[0] || seekerNames[s.user_id] || `Devotee (#${s.user_id?.slice(0, 6)})`}</p>
                              <p className="text-[11px] text-amber-900/60">{s.topic || "Vedic Consultation"} • {new Date(s.created_at || Date.now()).toLocaleDateString()}</p>
                            </div>
                            <div className="flex items-center gap-2">
                              <span className="px-2.5 py-0.5 rounded-full text-[10px] font-bold bg-emerald-100 text-emerald-800 border border-emerald-200">
                                Completed
                              </span>
                              <button
                                onClick={() => {
                                  setActiveSession(s);
                                  setActiveTab("workstation");
                                  fetchMessages(s.id);
                                }}
                                className="px-3 py-1.5 rounded-xl text-[11px] font-bold bg-amber-900/10 hover:bg-amber-900/15 text-[#5B1F24] transition-all flex items-center gap-1"
                              >
                                <MessageSquare size={12} />
                                <span>View Chat Log</span>
                              </button>
                            </div>
                          </div>
                        ))}
                      </div>
                    )}
                  </div>

                  <div className="p-6 rounded-3xl bg-white border border-amber-900/15 shadow-xs space-y-4">
                    <h3 className="text-sm font-bold text-[#5B1F24]" style={{ fontFamily: SERIF }}>Quick Controls</h3>
                    <div className="space-y-3">
                      <button
                        onClick={() => setActiveTab("workstation")}
                        className="w-full p-3.5 rounded-2xl bg-amber-900/10 hover:bg-amber-900/15 text-[#5B1F24] font-bold text-xs flex items-center justify-between transition-all"
                      >
                        <span className="flex items-center gap-2"><MessageCircle size={15} /> Enter Live Workstation</span>
                        <ArrowUpRight size={15} />
                      </button>

                      <button
                        onClick={() => setActiveTab("wallet")}
                        className="w-full p-3.5 rounded-2xl bg-emerald-50 hover:bg-emerald-100 text-emerald-800 font-bold text-xs flex items-center justify-between transition-all border border-emerald-200"
                      >
                        <span className="flex items-center gap-2"><Wallet size={15} /> Request Instant Payout</span>
                        <ArrowUpRight size={15} />
                      </button>

                      <button
                        onClick={() => setActiveTab("profile")}
                        className="w-full p-3.5 rounded-2xl bg-amber-50 hover:bg-amber-100 text-[#5B1F24] font-bold text-xs flex items-center justify-between transition-all border border-amber-900/15"
                      >
                        <span className="flex items-center gap-2"><Settings size={15} /> Edit Per-Minute Fee</span>
                        <ArrowUpRight size={15} />
                      </button>
                    </div>
                  </div>
                </div>
              )}
            </div>
          )}

          {activeTab === "workstation" && (
            <div className="flex-1 flex flex-col md:flex-row overflow-hidden h-full min-h-0">
              <div className={`w-full md:w-1/3 border-r border-amber-900/15 p-4 sm:p-5 bg-[#F7F0E6] flex flex-col justify-between h-full ${activeSession ? "hidden md:flex" : "flex"}`}>
                <div>
                  <div className="flex items-center justify-between mb-4 pb-3 border-b border-amber-900/15">
                    <h2 className="text-xs font-bold tracking-wider uppercase flex items-center gap-2" style={{ color: MAROON }}>
                      <Sparkles size={15} className="text-amber-600" />
                      <span>Live Consultation Queue</span>
                    </h2>
                    <span className="px-2.5 py-0.5 rounded-full text-[10px] font-bold bg-[#5B1F24] text-amber-200">
                      {filteredSessions.length} Requests
                    </span>
                  </div>

                  <div className="flex gap-1 mb-4 bg-white/70 p-1 rounded-xl border border-amber-900/15 shadow-xs">
                    {(["all", "active"] as const).map(tab => (
                      <button
                        key={tab}
                        onClick={() => setFilterTab(tab)}
                        className={`flex-1 py-1.5 rounded-lg text-[10px] font-bold uppercase transition-all ${
                          filterTab === tab ? "bg-[#5B1F24] text-white shadow-xs" : "text-amber-900/70 hover:text-[#5B1F24]"
                        }`}
                      >
                        {tab}
                      </button>
                    ))}
                  </div>

                  <div className="space-y-3 max-h-[calc(100vh-320px)] overflow-y-auto pr-1">
                    {filteredSessions.length === 0 ? (
                      <div className="p-6 rounded-2xl bg-white border border-amber-900/10 text-center text-xs text-amber-900/70 space-y-2 shadow-xs">
                        <Clock size={24} className="mx-auto text-amber-700/50" />
                        <p className="font-semibold text-[#5B1F24]">No pending requests right now.</p>
                      </div>
                    ) : (
                      filteredSessions.map(s => {
                        const isActive = activeSession?.id === s.id;
                        const isCompleted = s.status === "completed" || s.status === "ended";
                        const isAccepted = !isCompleted && s.status === "active";
                        const isPending = s.status === "pending";

                        return (
                          <div
                            key={s.id}
                            className={`p-4 rounded-2xl border transition-all duration-300 flex flex-col justify-between gap-3 ${
                              isActive
                                ? "bg-[#FFFDF9] border-amber-600/50 shadow-md ring-1 ring-amber-600/30"
                                : "bg-white border-amber-900/10 hover:border-amber-900/25 shadow-xs"
                            }`}
                          >
                            <div className="flex items-start justify-between">
                              <div>
                                <div className="flex items-center gap-2 mb-1">
                                  <span className="font-bold text-xs text-[#5B1F24]">{s.user_name || seekerNames[s.user_id] || s.user_email?.split("@")[0] || `Seeker #${s.user_id?.slice(0, 8)}`}</span>
                                  {isPending && (
                                    <span className="px-2 py-0.5 rounded-full text-[9px] font-extrabold uppercase bg-emerald-600 text-white animate-pulse">
                                      Ringing
                                    </span>
                                  )}
                                </div>
                                <p className="text-xs text-amber-900/70 font-semibold">{s.topic || "Vedic Kundali Consultation"}</p>
                              </div>
                              <div className="text-right shrink-0">
                                <span className="text-[10px] text-amber-900/50 block">
                                  {new Date(s.created_at || Date.now()).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })}
                                </span>
                                {s.last_duration && (
                                  <span className="text-[10px] font-bold text-[#5B1F24] bg-amber-100/80 px-1.5 py-0.5 rounded-md inline-block mt-0.5">
                                    {s.last_duration}
                                  </span>
                                )}
                              </div>
                            </div>

                            <div className="flex items-center gap-2 pt-2 border-t border-amber-900/10 w-full">
                              {s.status === "completed" || s.status === "ended" ? (
                                <button
                                  onClick={() => {
                                    setActiveSession(s);
                                    fetchMessages(s.id);
                                  }}
                                  className={`w-full py-2 rounded-xl text-xs font-bold border transition-all flex items-center justify-center gap-1.5 ${
                                    isActive
                                      ? "bg-[#5B1F24] text-white border-[#5B1F24] shadow-md"
                                      : "bg-amber-900/10 text-[#5B1F24] border border-amber-900/20 hover:bg-amber-900/15"
                                  }`}
                                >
                                  <Check size={13} /> {isActive ? "Viewing Past Chat History" : "View Chat History"}
                                </button>
                              ) : s.status === "declined" ? (
                                <button
                                  disabled
                                  className="w-full py-2 rounded-xl text-xs font-bold bg-red-50 text-red-700/50 border border-red-200/50 flex items-center justify-center gap-1.5 cursor-not-allowed"
                                >
                                  <X size={13} /> Consultation Declined
                                </button>
                              ) : isAccepted ? (
                                <button
                                  onClick={() => acceptSession(s)}
                                  className="w-full py-2 rounded-xl text-xs font-bold bg-amber-900/10 text-[#5B1F24] border border-amber-900/20 hover:bg-amber-900/15 transition-all flex items-center justify-center gap-1.5"
                                >
                                  <MessageCircle size={13} /> {isActive ? "Currently Active Room" : "Open Consultation Room"}
                                </button>
                              ) : (
                                <>
                                  <button
                                    onClick={() => acceptSession(s)}
                                    className="flex-1 py-2 rounded-xl text-xs font-bold text-white shadow-xs transition-all flex items-center justify-center gap-1.5 active:scale-95"
                                    style={{ background: `linear-gradient(135deg, ${MAROON}, #7A2A30)` }}
                                  >
                                    <Check size={14} /> Accept & Chat
                                  </button>
                                  <button
                                    onClick={() => rejectSession(s)}
                                    className="px-3 py-2 rounded-xl text-xs font-bold bg-amber-900/10 hover:bg-amber-900/20 text-amber-900 border border-amber-900/20 transition-all flex items-center justify-center active:scale-95"
                                  >
                                    <X size={14} /> Decline
                                  </button>
                                </>
                              )}
                            </div>
                          </div>
                        );
                      })
                    )}
                  </div>
                </div>
              </div>

              <div className={`w-full md:w-2/3 p-4 sm:p-6 flex flex-col justify-between bg-[#FFFDF9] h-full min-h-0 overflow-hidden ${!activeSession ? "hidden md:flex" : "flex"}`}>
                {activeSession ? (
                  <>
                    <div className="flex justify-between items-center pb-4 border-b border-amber-900/15 mb-4 shrink-0">
                      <div className="flex items-center gap-2 min-w-0">
                        {/* Mobile Back Button */}
                        <button
                          onClick={() => setActiveSession(null)}
                          className="md:hidden p-2 rounded-xl bg-amber-900/10 text-amber-900 hover:bg-amber-900/20 transition-all active:scale-95 shrink-0"
                        >
                          <ChevronLeft size={16} />
                        </button>
                        <div className="min-w-0">
                          <div className="flex items-center gap-2 flex-wrap">
                            <h2 className="text-sm sm:text-base font-bold text-[#5B1F24] truncate" style={{ fontFamily: SERIF }}>
                              {activeSession.user_name || seekerNames[activeSession.user_id] || activeSession.user_email?.split("@")[0] || `Devotee (#${activeSession.user_id?.slice(0, 6)})`}
                            </h2>
                            {["completed", "ended", "declined"].includes(activeSession.status) ? (
                              <span className="px-2 py-0.5 rounded-full text-[9px] font-extrabold bg-stone-100 text-stone-600 border border-stone-200 shrink-0">
                                Ended
                              </span>
                            ) : (
                              <span className="px-2 py-0.5 rounded-full text-[9px] font-extrabold bg-emerald-100 text-emerald-800 border border-emerald-200 flex items-center gap-1 shrink-0">
                                <span className="w-1.5 h-1.5 rounded-full bg-emerald-600 animate-ping" /> Live
                              </span>
                            )}
                          </div>
                          <p className="text-[10px] sm:text-xs text-amber-900/60 mt-0.5 truncate">Topic: {activeSession.topic || "Vedic Guidance"}</p>
                        </div>
                      </div>

                      {!["completed", "ended", "declined"].includes(activeSession.status) && (
                        <button
                          onClick={endSession}
                          className="px-3.5 py-2 text-xs font-bold rounded-xl bg-red-50 text-red-700 border border-red-200 hover:bg-red-100 active:scale-95 transition-all shrink-0"
                        >
                          End Session
                        </button>
                      )}
                    </div>

                    {Array.isArray(activeSession.duration_logs) && activeSession.duration_logs.length > 0 && (
                      <div className="mb-3 flex items-center gap-2 overflow-x-auto pb-1 scrollbar-none shrink-0">
                        <span className="text-[10px] font-extrabold uppercase tracking-wider text-amber-900/50 shrink-0 flex items-center gap-1">
                          <Clock size={11} className="text-amber-600" />
                          Duration Logs:
                        </span>
                        {activeSession.duration_logs.map((log: any, idx: number) => (
                          <span
                            key={`${log.label}_${idx}`}
                            className="shrink-0 px-2.5 py-1 rounded-full text-[10px] font-bold bg-amber-50 text-[#5B1F24] border border-amber-900/15"
                          >
                            {log.label} · <span className="text-emerald-700">{log.totalDuration}</span>
                            {log.rounds > 1 ? ` (${log.rounds} chats)` : ""}
                          </span>
                        ))}
                      </div>
                    )}

                    <p role="note" className="mb-3 flex items-start gap-2 px-3 py-2 rounded-xl bg-amber-50 border border-amber-200 text-[11px] font-semibold text-amber-900 shrink-0">
                      <ShieldCheck size={14} className="text-amber-700 shrink-0 mt-px" />
                      {ASTROLOGER_CHAT_NOTICE}
                    </p>

                    <div className="flex-1 min-h-0 overflow-y-auto mb-4 p-4 rounded-2xl bg-[#FAF6F0] border border-amber-900/15 space-y-3">
                      {messages.map(m => {
                        const msgDate = new Date(m.created_at || Date.now());
                        const isToday = msgDate.toDateString() === new Date().toDateString();
                        const timeLabel = isToday
                          ? msgDate.toLocaleTimeString([], { hour: "2-digit", minute: "2-digit" })
                          : msgDate.toLocaleString([], { day: "numeric", month: "short", hour: "2-digit", minute: "2-digit" });
                        if ((m.text || "").startsWith("Consultation ended · Duration:")) {
                          return (
                            <div key={m.id} className="flex justify-center my-2">
                              <div className="px-3.5 py-1.5 rounded-full bg-amber-100/90 border border-amber-900/15 text-[11px] font-bold text-[#5B1F24] text-center shadow-xs">
                                {m.text} · {timeLabel}
                              </div>
                            </div>
                          );
                        }
                        return (
                        <div
                          key={m.id}
                          className={`p-3.5 rounded-2xl max-w-[80%] text-xs leading-relaxed ${
                            m.sender === "astrologer"
                              ? "ml-auto text-white rounded-tr-xs shadow-md"
                              : "mr-auto bg-white text-[#4A3E31] border border-amber-900/15 rounded-tl-xs shadow-xs"
                          }`}
                          style={m.sender === "astrologer" ? { background: `linear-gradient(135deg, ${MAROON}, #7A2A30)` } : {}}
                        >
                          <p className="whitespace-pre-line">{m.text}</p>
                          {m.recommendedProduct && (
                            <div className="mt-3 p-3 rounded-xl bg-white/20 backdrop-blur-md border border-white/30 text-white flex items-center gap-3">
                              <img src={m.recommendedProduct.image || m.recommendedProduct.img} alt={m.recommendedProduct.name} className="w-10 h-10 rounded-lg object-cover border border-white/30" loading="lazy" decoding="async" />
                              <div className="flex-1 min-w-0">
                                <p className="text-[9px] font-extrabold uppercase text-amber-200">Recommended Sacred Remedy</p>
                                <h4 className="font-bold text-xs truncate text-white">{m.recommendedProduct.name}</h4>
                                <p className="text-xs font-bold text-amber-300">₹{m.recommendedProduct.price}</p>
                              </div>
                            </div>
                          )}
                          <p className={`text-[9px] mt-1.5 text-right ${m.sender === "astrologer" ? "text-amber-100/75" : "text-amber-900/50"}`}>
                            {timeLabel}
                          </p>
                        </div>
                        );
                      })}

                      {isSeekerTyping && (
                        <div className="flex items-center gap-2 text-xs font-semibold text-amber-900/80 p-3 bg-white rounded-2xl w-fit border border-amber-900/10 shadow-xs animate-pulse">
                          <RefreshCw size={13} className="animate-spin text-amber-600" />
                          <span>Devotee is typing...</span>
                        </div>
                      )}
                      <div ref={messagesEndRef} />
                    </div>

                    {activeSession.status === "completed" || activeSession.status === "ended" || activeSession.status === "declined" ? (
                      <div className="p-4 rounded-2xl bg-amber-50 border border-amber-200 text-center text-xs font-bold text-amber-900 flex items-center justify-center gap-2 shadow-xs shrink-0">
                        <CheckCircle2 size={16} className="text-amber-700 animate-pulse" />
                        <span>This consultation has been completed. The chat log is read-only.</span>
                      </div>
                    ) : (
                      <>
                        <div className="mb-3 flex gap-2 overflow-x-auto pb-1 scrollbar-none">
                          {QUICK_ASTRO_RESPONSES.map((resp, idx) => (
                            <button
                              key={idx}
                              onClick={() => sendMessage(resp)}
                              className="flex-shrink-0 px-3 py-1.5 rounded-full text-[11px] font-semibold bg-amber-900/5 hover:bg-amber-900/10 text-[#5B1F24] border border-amber-900/15 transition-all"
                            >
                              {resp}
                            </button>
                          ))}
                        </div>
                        <div className="mb-3 p-3 rounded-2xl bg-[#F7F0E6] border border-amber-900/15 relative">
                          <div className="flex items-center justify-between gap-2 mb-2">
                            <p className="text-[10px] font-extrabold uppercase text-[#5B1F24] flex items-center gap-1">
                              <ShoppingBag size={12} /> Recommend Sacred Remedy Item:
                            </p>
                            <button
                              type="button"
                              onClick={() => setShowRemedyDropdown((v) => !v)}
                              className="text-[10px] font-bold text-[#5B1F24] hover:underline"
                            >
                              {showRemedyDropdown ? "Hide List" : `Browse All (${remedyProducts.length})`}
                            </button>
                          </div>

                          <div className="relative">
                            <Search size={13} className="absolute left-3 top-1/2 -translate-y-1/2 text-amber-900/45" />
                            <input
                              type="text"
                              value={remedySearch}
                              onFocus={() => setShowRemedyDropdown(true)}
                              onChange={(e) => {
                                setRemedySearch(e.target.value);
                                setShowRemedyDropdown(true);
                              }}
                              placeholder="Search sacred item by name..."
                              className="w-full h-9 pl-8 pr-8 rounded-xl text-xs bg-white border border-amber-900/15 outline-none focus:border-[#5B1F24] text-[#4A3E31]"
                            />
                            {(remedySearch || showRemedyDropdown) && (
                              <button
                                type="button"
                                onClick={() => {
                                  setRemedySearch("");
                                  setShowRemedyDropdown(false);
                                }}
                                className="absolute right-2.5 top-1/2 -translate-y-1/2 text-amber-900/45 hover:text-[#5B1F24]"
                                aria-label="Close item search"
                              >
                                <X size={13} />
                              </button>
                            )}
                          </div>

                          {(showRemedyDropdown || remedySearch.trim().length > 0) && (() => {
                            const q = remedySearch.trim().toLowerCase();
                            const matches = q
                              ? remedyProducts.filter((p) =>
                                  String(p.name || "").toLowerCase().includes(q) ||
                                  String(p.category || "").toLowerCase().includes(q)
                                )
                              : remedyProducts;
                            return (
                              <div className="mt-2 max-h-44 overflow-y-auto rounded-xl bg-white border border-amber-900/15 divide-y divide-amber-900/10 shadow-md">
                                {matches.length === 0 ? (
                                  <p className="p-3 text-center text-[11px] text-amber-900/60">No matching items found.</p>
                                ) : (
                                  matches.map((prod) => (
                                    <button
                                      key={prod.slug || prod.id}
                                      type="button"
                                      onClick={() => {
                                        sendMessage(`I recommend wearing this sacred item to balance your planetary stars:`, prod);
                                        setRemedySearch("");
                                        setShowRemedyDropdown(false);
                                      }}
                                      className="w-full px-3 py-2 text-left text-xs hover:bg-amber-50 flex items-center justify-between gap-2.5 transition-colors"
                                    >
                                      <span className="flex items-center gap-2.5 min-w-0">
                                        <img
                                          src={(prod as any).image || prod.img}
                                          alt={prod.name}
                                          className="w-7 h-7 rounded-lg object-cover border border-amber-900/10 shrink-0" loading="lazy" decoding="async"
                                        />
                                        <span className="font-semibold text-[#4A3E31] truncate">{prod.name}</span>
                                      </span>
                                      <span className="font-bold text-[#5B1F24] shrink-0">₹{prod.price}</span>
                                    </button>
                                  ))
                                )}
                              </div>
                            );
                          })()}
                        </div>

                        <div className="flex gap-2">
                          <input
                            type="text"
                            value={reply}
                            onChange={e => handleReplyChange(e.target.value)}
                            onKeyDown={e => e.key === "Enter" && sendMessage()}
                            placeholder="Type your astrological remedy or guidance..."
                            className="flex-1 h-12 px-4 rounded-xl text-xs bg-white border border-amber-900/20 text-[#4A3E31] outline-none focus:border-[#5B1F24] transition-all shadow-xs"
                          />
                          <button
                            onClick={() => sendMessage()}
                            disabled={!reply.trim()}
                            className="h-12 px-6 rounded-xl font-bold text-xs text-white flex items-center gap-2 shadow-md active:scale-95 transition-all disabled:opacity-50"
                            style={{ background: `linear-gradient(135deg, ${MAROON}, #7A2A30)` }}
                          >
                            <span>Send</span>
                            <Send size={14} />
                          </button>
                        </div>
                      </>
                    )}
                  </>
                ) : (
                  <div className="flex flex-col items-center justify-center h-full text-amber-900/40 space-y-4 p-8 text-center">
                    <div className="p-5 rounded-full bg-amber-900/10 border border-amber-900/20 text-[#5B1F24]">
                      <MessageCircle size={48} />
                    </div>
                    <h3 className="text-lg font-bold text-[#5B1F24]" style={{ fontFamily: SERIF }}>Astrologer Workstation Ready</h3>
                    <p className="text-xs max-w-sm text-amber-900/60 leading-relaxed">
                      Select an incoming consultation request from the left queue to accept and begin live Vedic guidance.
                    </p>
                  </div>
                )}
              </div>
            </div>
          )}


          {activeTab === "wallet" && (
            <div className="p-6 sm:p-8 space-y-6 max-w-5xl mx-auto w-full overflow-y-auto">
              <div className="flex items-center justify-between">
                <div>
                  <h2 className="text-xl font-bold text-[#5B1F24]" style={{ fontFamily: SERIF }}>Earnings & Wallet Dashboard</h2>
                  <p className="text-xs text-amber-900/70">Track your daily, monthly, and lifetime database consultation payouts.</p>
                </div>
                <div className="flex flex-col items-start sm:items-end gap-1">
                  <button
                    disabled={!FEATURE_ASTRO_WITHDRAW}
                    title={FEATURE_ASTRO_WITHDRAW ? undefined : "Coming soon"}
                    className="px-5 py-3 rounded-2xl font-bold text-xs bg-gradient-to-r from-emerald-600 to-emerald-700 text-white shadow-lg transition-all disabled:opacity-50 disabled:cursor-not-allowed"
                  >
                    Withdraw Payout{FEATURE_ASTRO_WITHDRAW ? "" : " (coming soon)"}
                  </button>
                  <p className="text-[11px] text-amber-900/70">Payouts are sent to your bank account every Monday.</p>
                </div>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
                <div className="p-5 rounded-3xl bg-white border border-emerald-200 shadow-xs">
                  <p className="text-xs text-emerald-800 font-bold uppercase tracking-wider mb-1">Today's Earnings</p>
                  <h3 className="text-2xl font-black text-emerald-600">₹{(financialStats.todayEarnings || 0).toLocaleString("en-IN")}</h3>
                  <p className="text-[11px] text-amber-900/60 mt-1">Live Database Settlement</p>
                </div>

                <div className="p-5 rounded-3xl bg-white border border-amber-900/15 shadow-xs">
                  <p className="text-xs text-[#5B1F24] font-bold uppercase tracking-wider mb-1">This Month</p>
                  <h3 className="text-2xl font-black text-[#5B1F24]">₹{(financialStats.monthlyEarnings || 0).toLocaleString("en-IN")}</h3>
                  <p className="text-[11px] text-amber-900/60 mt-1">{financialStats.totalConsultations} Consultations</p>
                </div>

                <div className="p-5 rounded-3xl bg-white border border-purple-200 shadow-xs">
                  <p className="text-xs text-purple-800 font-bold uppercase tracking-wider mb-1">Lifetime Payouts</p>
                  <h3 className="text-2xl font-black text-purple-700">₹{(financialStats.lifetimeEarnings || 0).toLocaleString("en-IN")}</h3>
                  <p className="text-[11px] text-amber-900/60 mt-1">Direct Bank Transfers</p>
                </div>
              </div>

              <div className="bg-white border border-amber-900/15 rounded-3xl p-6 shadow-xs">
                <h3 className="text-sm font-bold text-[#5B1F24] mb-4" style={{ fontFamily: SERIF }}>Recent Database Session Earnings</h3>
                {dbTransactions.length === 0 ? (
                  <div className="p-8 text-center text-xs text-amber-900/60 bg-amber-50/50 rounded-2xl border border-amber-900/10">
                    No transactions recorded in database yet. Completed sessions will automatically populate here.
                  </div>
                ) : (
                  <div className="overflow-x-auto">
                    <table className="w-full text-left text-xs">
                      <thead>
                        <tr className="border-b border-amber-900/10 text-amber-900/60 text-[11px]">
                          <th className="pb-3 font-semibold">Transaction ID</th>
                          <th className="pb-3 font-semibold">Seeker Name</th>
                          <th className="pb-3 font-semibold">Session Type</th>
                          <th className="pb-3 font-semibold">Duration</th>
                          <th className="pb-3 font-semibold">Earnings</th>
                          <th className="pb-3 font-semibold">Status</th>
                        </tr>
                      </thead>
                      <tbody className="divide-y divide-amber-900/5">
                        {dbTransactions.map(t => (
                          <tr key={t.id} className="hover:bg-amber-50/50">
                            <td className="py-3.5 font-mono text-[#5B1F24] font-bold">{t.id?.slice(0, 8)}</td>
                            <td className="py-3.5 font-bold text-[#4A3E31]">{getTransactionUserName(t)}</td>
                            <td className="py-3.5 text-amber-900/70">{t.session_type || "Live Chat"}</td>
                            <td className="py-3.5 text-amber-900/70">{t.duration_mins || 1} mins</td>
                            <td className="py-3.5 font-bold text-emerald-600">₹{t.amount}</td>
                            <td className="py-3.5">
                              <span className="px-2.5 py-0.5 rounded-full text-[10px] font-bold bg-emerald-100 text-emerald-800 border border-emerald-200">
                                {t.status || "Settled"}
                              </span>
                            </td>
                          </tr>
                        ))}
                      </tbody>
                    </table>
                  </div>
                )}
              </div>
            </div>
          )}

          {activeTab === "reviews" && (
            <div className="p-6 sm:p-8 space-y-6 max-w-5xl mx-auto w-full overflow-y-auto">
              <div className="flex items-center justify-between">
                <div>
                  <h2 className="text-xl font-bold text-[#5B1F24]" style={{ fontFamily: SERIF }}>Customer Reviews & Ratings</h2>
                  <p className="text-xs text-amber-900/70">Seeker feedback and ratings from live Vedic consultations.</p>
                </div>
                <div className="flex items-center gap-2 bg-[#5B1F24] px-4 py-2 rounded-2xl text-amber-200 font-bold text-sm shadow-md">
                  <Star size={18} fill="#C8A044" stroke="none" />
                  <span>{financialStats.averageRating} Rating ({dbReviews.length} Reviews)</span>
                </div>
              </div>

              {dbReviews.length === 0 ? (
                <div className="p-12 text-center text-xs text-amber-900/60 bg-white rounded-3xl border border-amber-900/15 shadow-xs">
                  <Star size={32} className="mx-auto text-amber-400 mb-2" />
                  <p className="font-bold text-[#5B1F24]">No Database Reviews Yet</p>
                  <p className="text-[11px] text-amber-900/60 mt-1">Ratings submitted by users after consultations will show here.</p>
                </div>
              ) : (
                <div className="space-y-4">
                  {dbReviews.map(r => (
                    <div key={r.id} className="p-5 rounded-3xl bg-white border border-amber-900/15 space-y-2 shadow-xs">
                      <div className="flex items-center justify-between">
                        <div className="flex items-center gap-2">
                          <span className="font-bold text-sm text-[#5B1F24]">{r.user_name || "Seeker"}</span>
                          <span className="flex gap-0.5">
                            {Array.from({ length: Number(r.rating) || 0 }).map((_, i) => (
                              <Star key={i} size={11} className="text-amber-500" fill="currentColor" stroke="none" />
                            ))}
                          </span>
                        </div>
                        <span className="text-xs text-amber-900/50">{new Date(r.created_at || Date.now()).toLocaleDateString()}</span>
                      </div>
                      <p className="text-xs text-amber-900/80 leading-relaxed font-medium">"{r.text}"</p>
                    </div>
                  ))}
                </div>
              )}
            </div>
          )}

          {activeTab === "remedies" && (
            <div className="p-6 sm:p-8 space-y-6 max-w-5xl mx-auto w-full overflow-y-auto">
              <div>
                <h2 className="text-xl font-bold text-[#5B1F24]" style={{ fontFamily: SERIF }}>Sacred Remedies Catalog</h2>
                <p className="text-xs text-amber-900/70">These active remedies can be recommended during live chats.</p>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
                {remedyProducts.map(prod => (
                  <div key={prod.slug || prod.id} className="p-4 rounded-3xl bg-white border border-amber-900/15 space-y-3 flex flex-col justify-between shadow-xs">
                    <div>
                      <img src={(prod as any).image || prod.img} alt={prod.name} className="w-full h-32 rounded-2xl object-cover border border-amber-900/10 mb-3" loading="lazy" decoding="async" />
                      <h4 className="font-bold text-xs text-[#5B1F24]">{prod.name}</h4>
                      <p className="text-xs font-bold text-amber-700 mt-1">₹{prod.price}</p>
                    </div>
                    <button
                      disabled
                      title="Recommend products from inside a consultation chat"
                      className="w-full py-2 rounded-xl text-xs font-bold bg-amber-900/10 text-[#5B1F24] border border-amber-900/15 opacity-60 cursor-not-allowed"
                    >
                      Recommend from a chat
                    </button>
                  </div>
                ))}
              </div>
            </div>
          )}

          {activeTab === "slots" && <SlotAvailabilityPanel astrologerId={currentAstroId} />}

          {activeTab === "profile" && (
            <ProfileSettingsTab
              profile={profile}
              onboardingApp={onboardingApp}
            />
          )}

        </main>
      </div>

      {FEATURE_ASTRO_PROFILE_MODAL && showProfileWizard && (
        <ProfileCompletionModal
          profile={profile}
          setProfile={setProfile}
          presetAvatars={PRESET_AVATARS}
          onClose={() => setShowProfileWizard(false)}
          onSave={saveProfile}
        />
      )}

      {/* Floating Incoming Consultation Request Banner (Ringing Toast) */}
      {pendingSession && (
        <div className="fixed bottom-6 right-6 z-50 w-full max-w-sm bg-white rounded-3xl border-2 border-amber-500 shadow-2xl p-5 space-y-4 animate-bounce" style={{ fontFamily: SANS }}>
          {/* Glowing pulse ring */}
          <span className="absolute -top-1.5 -right-1.5 flex h-4 w-4">
            <span className="animate-ping absolute inline-flex h-full w-full rounded-full bg-amber-400 opacity-75"></span>
            <span className="relative inline-flex rounded-full h-4 w-4 bg-amber-500"></span>
          </span>

          <div className="flex items-center gap-3">
            <div className="w-11 h-11 rounded-2xl bg-amber-400/10 text-amber-700 flex items-center justify-center border border-amber-400/20 shrink-0">
              <Bell size={20} className="animate-pulse" />
            </div>
            <div className="min-w-0 flex-1">
              <h3 className="font-extrabold text-xs text-amber-800 uppercase tracking-wider">Incoming Consultation</h3>
              <p className="text-sm font-bold text-[#5B1F24] truncate" style={{ fontFamily: SERIF }}>
                {seekerNames[pendingSession.user_id] || `Seeker #${pendingSession.user_id?.slice(-6) || "Devotee"}`}
              </p>
              <p className="text-[11px] text-amber-900/60 font-semibold truncate mt-0.5">
                Topic: {pendingSession.topic || "Vedic Guidance"}
              </p>
            </div>
          </div>

          <div className="flex gap-2">
            <button
              onClick={() => rejectSession(pendingSession)}
              className="flex-1 py-2.5 rounded-xl text-xs font-bold bg-amber-900/5 text-[#5B1F24] border border-amber-900/10 hover:bg-amber-900/10 transition-all active:scale-95"
            >
              Decline
            </button>
            <button
              onClick={() => acceptSession(pendingSession)}
              className="flex-1 py-2.5 rounded-xl text-xs font-extrabold text-white shadow-md hover:brightness-110 active:scale-95 transition-all flex items-center justify-center gap-1.5"
              style={{ background: `linear-gradient(135deg, ${MAROON}, #8C1D24)` }}
            >
              <Check size={14} /> Accept Request
            </button>
          </div>
        </div>
      )}


    </div>
  );
}
