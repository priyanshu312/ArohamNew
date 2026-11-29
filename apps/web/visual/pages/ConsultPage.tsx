import { useState, useEffect, useRef } from "react";
import { User, MessageSquare } from "lucide-react";
import { SANS, SERIF } from "@nakshra/shared-config/theme";
import { useAuth } from "@nakshra/shared-auth";
import { useCart } from "@nakshra/shared-state";
import { supabase } from "@nakshra/shared-services";
import { useProducts } from "@nakshra/shared-hooks/useProducts";
import { generateUUID } from "@nakshra/shared-utils/uuid";
import { api } from "@nakshra/shared-api";
import { useTranslation } from "react-i18next";
import { useConsultSocket } from "@visual/hooks/useConsultSocket";

import { ConsultHero } from "@visual/components/consult/ConsultHero";
import { AstrologerCard, Astrologer } from "@visual/components/consult/AstrologerCard";
import { PastHistoryModal } from "@visual/components/consult/PastHistoryModal";
import { ConsultChatModal } from "@visual/components/consult/ConsultChatModal";
import { BookSlotModal } from "@visual/components/consult/BookSlotModal";
import { YourBookingsModal } from "@visual/components/consult/YourBookingsModal";
import { mergeConsecutiveBookings, type SlotBooking } from "@visual/components/consult/slotTime";

const isAstrologerActive = (isOnline: boolean, workingHours: any) => {
  if (!isOnline) return false;
  if (workingHours && workingHours.enabled) {
    const { start, end } = workingHours;
    if (start && end) {
      const nowTime = new Date();
      const hrs = String(nowTime.getHours()).padStart(2, "0");
      const mins = String(nowTime.getMinutes()).padStart(2, "0");
      const currentTimeStr = `${hrs}:${mins}`;
      if (start <= end) {
        if (currentTimeStr < start || currentTimeStr > end) return false;
      } else {
        if (currentTimeStr < start && currentTimeStr > end) return false;
      }
    }
  }
  return true;
};

const getDatabaseAstrologers = (): Astrologer[] => {
  try {
    const customRegistered = JSON.parse(localStorage.getItem("Ishavya_registered_astrologers") || "[]");
    if (Array.isArray(customRegistered)) {
      return customRegistered.filter((a: any) => a.bio && a.bio !== "PENDING_WIZARD_COMPLETION" && a.bio.trim() !== "");
    }
  } catch (e) {}
  return [];
};

export function ConsultPage() {
  const { isLoggedIn, user, openAuth } = useAuth();
  const { addToCart } = useCart();
  const { products } = useProducts();
  const { t } = useTranslation();

  const [selectedTopic, setSelectedTopic] = useState<string>("All");
  const [searchQuery, setSearchQuery] = useState<string>("");
  const [astrologers, setAstrologers] = useState<Astrologer[]>(getDatabaseAstrologers);
  // True until the first realtime fetch resolves, so we can show a loading state
  // instead of "No Scholars Found" while the list is still coming in.
  const [astrologersLoading, setAstrologersLoading] = useState<boolean>(() => getDatabaseAstrologers().length === 0);
  const [selectedAstrologer, setSelectedAstrologer] = useState<Astrologer | null>(null);
  const [session, setSession] = useState<any>(null);
  const [messages, setMessages] = useState<any[]>([]);
  const [inputMessage, setInputMessage] = useState("");
  const [localCartToast, setLocalCartToast] = useState<string | null>(null);
  const localToastTimer = useRef<any>(null);

  // Premium astrologers: the slot picker, the user's paid slots, and a clock so
  // "Chat Now" appears when a slot starts without a reload.
  const [bookSlotFor, setBookSlotFor] = useState<Astrologer | null>(null);
  const [showBookingsModal, setShowBookingsModal] = useState(false);
  const [myBookings, setMyBookings] = useState<SlotBooking[]>([]);
  const [now, setNow] = useState(() => Date.now());

  const [showUserHistoryModal, setShowUserHistoryModal] = useState(false);
  const [userHistorySessions, setUserHistorySessions] = useState<any[]>([]);
  const [selectedHistorySession, setSelectedHistorySession] = useState<any | null>(null);
  const [historySessionMessages, setHistorySessionMessages] = useState<any[]>([]);

  useEffect(() => {
    if (!isLoggedIn || !user) {
      setUserHistorySessions([]);
      setSelectedHistorySession(null);
      setHistorySessionMessages([]);
    }
  }, [isLoggedIn, user]);

  const findProduct = (slug: string) => products.find(p => p.slug === slug);

  const handleAddToCart = (product: any) => {
    if (!product) return;
    addToCart(product, 1);
    if (localToastTimer.current) clearTimeout(localToastTimer.current);
    setLocalCartToast(product.name);
    localToastTimer.current = setTimeout(() => setLocalCartToast(null), 2200);
  };

  useEffect(() => {
    const syncAstrologers = () => {
      let list = getDatabaseAstrologers();
      const computedList = list.map(a => ({
        ...a,
        status: (isAstrologerActive(a.status === "online" || a.status === "busy", a.workingHours)
          ? (a.status === "busy" ? "busy" : "online")
          : "offline") as "online" | "offline" | "busy"
      }));
      setAstrologers(computedList);
    };

    syncAstrologers();
    window.addEventListener("storage", syncAstrologers);

    const fetchRealtimeAstrologers = async () => {
      try {
        let data: any[] | null = null;
        try {
          const res: any = await api("/consult/astrologers");
          if (Array.isArray(res?.astrologers)) {
            data = res.astrologers;
          }
        } catch (e) {}

        if (!data) {
          const sbRes = await supabase.from("astrologers").select("*");
          data = sbRes.data;
        }

        if (data) {
          const completedData = data.filter(liveData => liveData.bio && liveData.bio !== "PENDING_WIZARD_COMPLETION" && liveData.bio.trim() !== "" && liveData.status !== "BLOCKED");
          const dbFormatted: Astrologer[] = completedData.map(liveData => ({
            id: liveData.id,
            name: liveData.full_name || liveData.name || "Acharya Astrologer",
            title: liveData.title || "Senior Vedic Jyotish Master",
            experience: `${liveData.experience_years || 5}+`,
            rating: Number(liveData.rating) || 4.95,
            consultations: liveData.consultations_count || 120,
            // Signup stored the chosen specialty twice (["Vedic Kundali", "Vedic Kundali"]).
            specialties: [...new Set<string>((liveData.specialties || ["Vedic Kundali", "Gemstones"]).map((s: string) => String(s).trim()).filter(Boolean))],
            languages: liveData.languages || ["Hindi", "English"],
            avatar: liveData.avatar_url || "https://images.unsplash.com/photo-1544005313-94ddf0286df2?auto=format&fit=crop&w=200&q=80",
            status: (isAstrologerActive(liveData.is_online, liveData.working_hours) ? "online" : "offline") as "online" | "offline" | "busy",
            pricePerMin: Number(liveData.price_per_min) || 20,
            bio: liveData.bio,
            lastActiveAt: liveData.last_active_at,
            workingHours: liveData.working_hours,
            isPremium: !!liveData.is_premium,
            consultationFee: Number(liveData.consultation_fee) || 500
          }));
          setAstrologers(dbFormatted);
          // Sync back to local storage so focus/storage listeners don't overwrite with old/empty cache
          try {
            localStorage.setItem("Ishavya_registered_astrologers", JSON.stringify(dbFormatted));
          } catch (e) {}
        }
      } catch (err) {
      } finally {
        setAstrologersLoading(false);
      }
    };

    fetchRealtimeAstrologers();
    window.addEventListener("focus", fetchRealtimeAstrologers);
    const interval = setInterval(fetchRealtimeAstrologers, 30000);
    return () => {
      clearInterval(interval);
      window.removeEventListener("storage", syncAstrologers);
      window.removeEventListener("focus", fetchRealtimeAstrologers);
    };
  }, []);

  const loadMyBookings = async () => {
    if (!isLoggedIn || !user?.id) { setMyBookings([]); return; }
    try {
      const data = await api("/consult/bookings/mine", { timeoutMs: 45000 });
      setMyBookings(mergeConsecutiveBookings(data.bookings || []));
    } catch (e) {}
  };

  useEffect(() => {
    loadMyBookings();
    const poll = setInterval(loadMyBookings, 60000);
    const tick = setInterval(() => setNow(Date.now()), 15000);
    return () => { clearInterval(poll); clearInterval(tick); };
  }, [isLoggedIn, user?.id]);

  const openBookSlot = (astro: Astrologer) => {
    if (!isLoggedIn || !user?.id) { openAuth(); return; }
    setBookSlotFor(astro);
  };

  // Chat for a paid slot: the server checks the slot is running and creates
  // (or reuses) the chat session, which then works like any other chat.
  const startBookedChat = async (astro: Astrologer, booking: SlotBooking) => {
    try {
      const cur = Date.now();
      const activeSlot =
        booking.slots?.find((s) => cur >= new Date(s.slotStart).getTime() && cur < new Date(s.slotEnd).getTime()) ||
        booking;
      const { session: booked } = await api(`/consult/bookings/${activeSlot.id}/chat`, { method: "POST" });
      setSelectedAstrologer(astro);
      setSession(booked);
      setMessages([]);
    } catch (e: any) {
      alert(e?.message || "Could not open the chat. Please try again.");
      loadMyBookings();
    }
  };

  const openUserHistoryModal = async () => {
    if (!isLoggedIn || !user?.id) { openAuth(); return; }
    setShowUserHistoryModal(true);
    setHistorySessionMessages([]);
    try {
      let data: any[] | null = null;
      try {
        const res: any = await api("/consult/sessions");
        if (Array.isArray(res?.sessions)) data = res.sessions;
      } catch {}
      if (!data) {
        const sbRes = await supabase.from("chat_sessions").select("*").eq("user_id", user.id).order("created_at", { ascending: false });
        data = sbRes.data;
      }
      if (data && data.length > 0) {
        setUserHistorySessions(data);
        viewPastSessionChat(data[0]);
      } else {
        setUserHistorySessions([]);
        setSelectedHistorySession(null);
      }
    } catch (e) {}
  };

  const viewPastSessionChat = async (sess: any) => {
    setSelectedHistorySession(sess);
    setHistorySessionMessages([]);
    try {
      let data: any[] | null = null;
      try {
        const res: any = await api(`/consult/sessions/${sess.id}/messages`);
        if (Array.isArray(res?.messages)) data = res.messages;
      } catch {}
      if (!data) {
        const sbRes = await supabase.from("chat_messages").select("*").eq("session_id", sess.id).order("created_at", { ascending: true });
        data = sbRes.data;
      }
      if (data) {
        setHistorySessionMessages(
          data
            .filter((m: any) => (m.text || m.message_text) !== "Namaste! Astrologer will join your chat soon.")
            .map((m: any) => ({
              id: m.id,
              sender: m.sender || m.sender_type || "user",
              text: m.text || m.message_text || "",
              timestamp: new Date(m.created_at || Date.now()).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' }),
              created_at: m.created_at || new Date().toISOString(),
              recommendedProduct: m.recommended_product_slug ? findProduct(m.recommended_product_slug) : null
            }))
        );
      }
    } catch (e) {}
  };

  const startConsultation = async (astro: Astrologer) => {
    if (!isLoggedIn || !user?.id) { openAuth(); return; }
    setSelectedAstrologer(astro);
    const sessionUuid = generateUUID();
    const createdSession = {
      id: sessionUuid,
      user_id: user.id,
      astrologer_id: astro.id,
      status: "pending",
      topic: "Vedic Kundali & Horoscope",
      created_at: new Date().toISOString()
    };
    setSession(createdSession);
    setMessages([]);

    // Insert via authenticated backend (bypasses browser RLS) and reuse lifetime thread
    let activeSession = createdSession;
    try {
      const res: any = await api("/consult/sessions", {
        method: "POST",
        body: JSON.stringify(createdSession),
      });
      if (res?.session) {
        activeSession = res.session;
        setSession(res.session);
      }
    } catch (e) {
      try {
        await supabase.from("chat_sessions").insert(createdSession);
      } catch {}
    }

    // Save to localStorage for instant local/offline sync
    try {
      localStorage.setItem("Ishavya_latest_live_session", JSON.stringify(activeSession));
      window.dispatchEvent(new Event("storage"));
    } catch (e) {}
  };

  const formatDbMessage = (m: any) => ({
    id: m.id,
    sender: m.sender || m.sender_type,
    text: m.text || m.message_text,
    timestamp: new Date(m.created_at || Date.now()).toLocaleTimeString([], { hour: "2-digit", minute: "2-digit" }),
    created_at: m.created_at || new Date().toISOString(),
    recommendedProduct: m.recommended_product_slug ? findProduct(m.recommended_product_slug) : null,
  });

  const upsertMessage = (prev: any[], incoming: any, tempId?: string) => {
    if (prev.some((x) => x.id === incoming.id)) {
      return tempId ? prev.filter((x) => x.id !== tempId) : prev;
    }
    const matchIdx = prev.findIndex(
      (x) =>
        (tempId && x.id === tempId) ||
        (String(x.id).startsWith("msg-") &&
          x.sender === incoming.sender &&
          x.text?.trim() === incoming.text?.trim())
    );
    if (matchIdx !== -1) {
      const copy = [...prev];
      copy[matchIdx] = incoming;
      return copy;
    }
    return [...prev, incoming];
  };

  const handleSendMessage = async (textToSend?: string) => {
    const msgText = textToSend || inputMessage;
    if (!msgText.trim() || !session || !selectedAstrologer) return;

    const tempId = `msg-${Date.now()}-${Math.random().toString(36).slice(2, 7)}`;
    const userMsg = {
      id: tempId,
      session_id: session.id,
      sender: "user",
      text: msgText,
      timestamp: new Date().toLocaleTimeString([], { hour: "2-digit", minute: "2-digit" }),
      created_at: new Date().toISOString(),
    };

    setMessages((prev) => [...prev, userMsg]);
    if (!textToSend) setInputMessage("");

    try {
      const res: any = await api(`/consult/sessions/${session.id}/messages`, {
        method: "POST",
        body: JSON.stringify({ text: msgText }),
      });
      if (res?.message) {
        const saved = formatDbMessage(res.message);
        setMessages((prev) => upsertMessage(prev, saved, tempId));
      }
    } catch (e) {
      try {
        await supabase.from("chat_messages").insert({
          session_id: session.id,
          sender: "user",
          sender_type: "user",
          text: msgText,
          message_text: msgText,
        });
      } catch {}
    }
  };

  useConsultSocket(Boolean(isLoggedIn && user?.id), (type, data) => {
    if (type === "session:status" && data?.session?.id && data.session.id === session?.id) {
      setSession((prev: any) => (prev ? { ...prev, ...data.session } : prev));
    }
    if (type === "chat:message" && data?.sessionId === session?.id && data?.message) {
      const formatted = formatDbMessage(data.message);
      setMessages((prev) => upsertMessage(prev, formatted));
    }
  });

  // Sync session status and messages via initial fetch (live updates arrive via WebSocket)
  useEffect(() => {
    if (!session?.id) return;
    let cancelled = false;

    const loadCurrentSession = async () => {
      try {
        const sessRes: any = await api(`/consult/sessions/${session.id}`);
        if (!cancelled && sessRes?.session && sessRes.session.status !== session.status) {
          setSession((prev: any) => (prev ? { ...prev, status: sessRes.session.status } : null));
        }
      } catch {}

      try {
        const msgRes: any = await api(`/consult/sessions/${session.id}/messages`);
        const dbMsgs = msgRes?.messages;
        if (!cancelled && Array.isArray(dbMsgs)) {
          const formatted = dbMsgs.map(formatDbMessage);
          setMessages((prev) => {
            const pending = prev.filter(
              (x) =>
                String(x.id).startsWith("msg-") &&
                !formatted.some((f) => f.sender === x.sender && f.text?.trim() === x.text?.trim())
            );
            return [...formatted, ...pending];
          });
        }
      } catch {}
    };

    loadCurrentSession();

    return () => {
      cancelled = true;
    };
  }, [session?.id]);

  const endSession = async () => {
    if (!session?.id) return;
    const endedAt = new Date().toISOString();
    setSession((prev: any) => prev ? { ...prev, status: "completed", ended_at: endedAt } : null);
    try {
      await api(`/consult/sessions/${session.id}/status`, {
        method: "PATCH",
        body: JSON.stringify({ status: "completed", ended_at: endedAt }),
      });
    } catch (e) {
      try {
        await supabase.from("chat_sessions").update({ status: "completed", ended_at: endedAt }).eq("id", session.id);
      } catch {}
    }
  };

  const filteredAstrologers = astrologers.filter(a => {
    const matchesTopic = selectedTopic === "All" ? true : selectedTopic === "Online Now" ? a.status === "online" : a.specialties.some(s => s.toLowerCase().includes(selectedTopic.toLowerCase()));
    const matchesSearch = !searchQuery.trim() ? true : a.name.toLowerCase().includes(searchQuery.toLowerCase()) || a.title.toLowerCase().includes(searchQuery.toLowerCase());
    return matchesTopic && matchesSearch;
  });

  const onlineCount = astrologers.filter(a => a.status === "online").length;

  return (
    <div className="bg-[#FCFAF7] min-h-screen pb-12" style={{ fontFamily: SANS, color: "#3E3125" }}>
      <ConsultHero
        searchQuery={searchQuery}
        setSearchQuery={setSearchQuery}
        selectedTopic={selectedTopic}
        setSelectedTopic={setSelectedTopic}
        onlineCount={onlineCount}
        astrologers={astrologers}
        bookingsCount={myBookings.length}
        onOpenBookings={() => {
          if (!isLoggedIn || !user?.id) { openAuth(); return; }
          setShowBookingsModal(true);
        }}
      />

      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-10 pt-6">
        <div className="flex justify-end mb-4">
          <button
            onClick={openUserHistoryModal}
            className="flex items-center gap-2 px-4 py-2 rounded-2xl text-xs font-bold bg-white text-[#5B1F24] border border-amber-900/15 shadow-xs hover:bg-amber-50 transition-colors"
          >
            <MessageSquare size={14} />
            <span>{t("consult.past_history", "My Past Consultations")}</span>
          </button>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4 gap-4 sm:gap-6.5">
          {filteredAstrologers.length === 0 ? (
            astrologersLoading && astrologers.length === 0 ? (
              <div className="col-span-full p-12 rounded-3xl bg-white border border-amber-900/10 text-center space-y-3 max-w-md mx-auto">
                <User size={32} className="mx-auto text-amber-900/30 animate-pulse" />
                <h3 className="text-base font-bold text-[#5B1F24]" style={{ fontFamily: SERIF }}>Loading Scholars…</h3>
                <p className="text-xs text-amber-900/60">Connecting you with our certified Vedic astrologers.</p>
              </div>
            ) : (
            <div className="col-span-full p-12 rounded-3xl bg-white border border-amber-900/10 text-center space-y-3 max-w-md mx-auto">
              <User size={32} className="mx-auto text-amber-900/30" />
              <h3 className="text-base font-bold text-[#5B1F24]" style={{ fontFamily: SERIF }}>No Scholars Found</h3>
              <button
                onClick={() => { setSelectedTopic("All"); setSearchQuery(""); }}
                className="px-4 py-2 rounded-xl text-xs font-bold bg-[#5B1F24] text-white"
              >
                Clear Filters
              </button>
            </div>
            )
          ) : (
            filteredAstrologers.map(astro => (
              <AstrologerCard
                key={astro.id}
                astro={astro}
                onStartConsultation={startConsultation}
                booking={myBookings.find(b => b.astrologerId === astro.id) || null}
                now={now}
                onBookSlot={openBookSlot}
                onChatBooked={startBookedChat}
              />
            ))
          )}
        </div>
      </div>

      <PastHistoryModal
        isOpen={showUserHistoryModal}
        onClose={() => setShowUserHistoryModal(false)}
        userHistorySessions={userHistorySessions}
        selectedHistorySession={selectedHistorySession}
        historySessionMessages={historySessionMessages}
        onSelectSession={viewPastSessionChat}
        onAddToCart={handleAddToCart}
        astrologers={astrologers}
      />

      <BookSlotModal
        astrologer={bookSlotFor}
        onClose={() => setBookSlotFor(null)}
        onBooked={loadMyBookings}
      />

      <YourBookingsModal
        isOpen={showBookingsModal}
        onClose={() => setShowBookingsModal(false)}
        bookings={myBookings}
        astrologers={astrologers}
        onStartChat={startBookedChat}
      />

      <ConsultChatModal
        session={session}
        selectedAstrologer={selectedAstrologer}
        messages={messages}
        inputMessage={inputMessage}
        isTyping={false}
        onInputChange={setInputMessage}
        onSendMessage={handleSendMessage}
        onEndSession={endSession}
        onClose={() => { setSession(null); setSelectedAstrologer(null); }}
        onAddToCart={handleAddToCart}
        localCartToast={localCartToast}
      />
    </div>
  );
}
