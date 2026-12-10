import { User, MessageSquare } from "lucide-react";
import { SANS, SERIF } from "@ishavya/shared-config/theme";
import { useTranslation } from "react-i18next";
import { useConsult, type Astrologer, type SlotBooking } from "@/features/consult";
import { FEATURE_LIVE_CHAT } from "@/config/features";
import { ConsultHero } from "@/components/consult/ConsultHero";
import { AstrologerCard } from "@/components/consult/AstrologerCard";
import { PastHistoryModal } from "@/components/consult/PastHistoryModal";
import { ConsultChatModal } from "@/components/consult/ConsultChatModal";
import { BookSlotModal } from "@/components/consult/BookSlotModal";
import { YourBookingsModal } from "@/components/consult/YourBookingsModal";

export function ConsultPage() {
  const { t } = useTranslation();
  const {
    astrologers, isLoading, filtered, onlineCount, topic, setTopic, search, setSearch, clearFilters,
    bookings, now, bookingFor, reloadBookings, bookSlotFor, openBookSlot, closeBookSlot,
    showBookings, openBookings, closeBookings, chat, history, addProductToCart, cartToast,
  } = useConsult();

  const startBookedChat = async (astro: Astrologer, booking: SlotBooking) => {
    const opened = await chat.openForBooking(astro, booking);
    if ("message" in opened) alert(opened.message);
  };

  return (
    <div className="bg-[#FCFAF7] min-h-screen pb-12" style={{ fontFamily: SANS, color: "#3E3125" }}>
      <ConsultHero
        searchQuery={search}
        setSearchQuery={setSearch}
        selectedTopic={topic}
        setSelectedTopic={setTopic}
        onlineCount={onlineCount}
        astrologers={astrologers}
        bookingsCount={bookings.length}
        onOpenBookings={openBookings}
      />

      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-10 pt-6">
        <div className="flex justify-end mb-4">
          <button
            onClick={history.open}
            className="flex items-center gap-2 px-4 py-2 rounded-2xl text-xs font-bold bg-white text-[#5B1F24] border border-amber-900/15 shadow-xs hover:bg-amber-50 transition-colors"
          >
            <MessageSquare size={14} />
            <span>{t("consult.past_history", "My Past Consultations")}</span>
          </button>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4 gap-4 sm:gap-6.5">
          {filtered.length === 0 ? (
            isLoading && astrologers.length === 0 ? (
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
                onClick={clearFilters}
                className="px-4 py-2 rounded-xl text-xs font-bold bg-[#5B1F24] text-white"
              >
                Clear Filters
              </button>
            </div>
            )
          ) : (
            filtered.map(astro => (
              <AstrologerCard
                key={astro.id}
                astro={astro}
                onStartConsultation={FEATURE_LIVE_CHAT ? chat.startLiveChat : undefined}
                booking={bookingFor(astro.id)}
                now={now}
                onBookSlot={openBookSlot}
                onChatBooked={startBookedChat}
              />
            ))
          )}
        </div>
      </div>

      <PastHistoryModal
        isOpen={history.isOpen}
        onClose={history.close}
        userHistorySessions={history.sessions}
        selectedHistorySession={history.selected}
        historySessionMessages={history.messages}
        onSelectSession={history.select}
        onAddToCart={addProductToCart}
        astrologers={astrologers}
      />

      <BookSlotModal
        astrologer={bookSlotFor}
        onClose={closeBookSlot}
        onBooked={reloadBookings}
      />

      <YourBookingsModal
        isOpen={showBookings}
        onClose={closeBookings}
        bookings={bookings}
        astrologers={astrologers}
        onStartChat={startBookedChat}
      />

      <ConsultChatModal
        session={chat.session}
        selectedAstrologer={chat.astrologer}
        messages={chat.messages}
        inputMessage={chat.input}
        isTyping={false}
        onInputChange={chat.setInput}
        onSendMessage={chat.send}
        onEndSession={chat.end}
        onClose={chat.close}
        onAddToCart={addProductToCart}
        localCartToast={cartToast}
      />
    </div>
  );
}
