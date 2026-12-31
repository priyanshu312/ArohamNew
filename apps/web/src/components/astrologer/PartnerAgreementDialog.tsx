// The Partner Agreement in a pop-up over the sign-up wizard. It replaced a
// link that opened /astrologer-terms in a new tab, which in-app browsers
// (WhatsApp, Instagram) often block, so astrologers reported that "the T&C
// doesn't open". Reading it here also keeps everything they typed.
import * as Dialog from "@radix-ui/react-dialog";
import { X } from "lucide-react";
import { PARTNER_AGREEMENT_SECTIONS, PARTNER_AGREEMENT_UPDATED } from "@/features/astrologer/partnerAgreement";

export function PartnerAgreementDialog({
  open,
  onOpenChange,
  onAgree,
}: {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  /** Ticks the agreement box and closes the pop-up. */
  onAgree: () => void;
}) {
  return (
    <Dialog.Root open={open} onOpenChange={onOpenChange}>
      <Dialog.Portal>
        <Dialog.Overlay className="fixed inset-0 z-[60] bg-black/50" />
        <Dialog.Content
          className="fixed z-[61] left-1/2 top-1/2 -translate-x-1/2 -translate-y-1/2 w-[calc(100%-1.5rem)] max-w-2xl max-h-[88vh] flex flex-col bg-white rounded-3xl shadow-2xl border border-[#5B1F24]/10"
        >
          <div className="flex items-start justify-between gap-4 p-5 sm:p-6 border-b border-[#5B1F24]/10">
            <div>
              <Dialog.Title className="text-lg font-bold font-serif text-[#4A151B]">
                Astrologer Partner Agreement
              </Dialog.Title>
              <Dialog.Description className="text-[11px] text-amber-950/60 font-medium mt-0.5">
                Last updated {PARTNER_AGREEMENT_UPDATED}
              </Dialog.Description>
            </div>
            <Dialog.Close
              aria-label="Close"
              className="p-1.5 rounded-full hover:bg-amber-50 text-[#5B1F24] cursor-pointer"
            >
              <X className="w-5 h-5" />
            </Dialog.Close>
          </div>

          <div className="overflow-y-auto p-5 sm:p-6 space-y-5 text-xs text-[#3C3024] leading-relaxed">
            <p className="p-3 rounded-2xl bg-[#FAF6F0] border border-[#5B1F24]/10 font-semibold">
              In short: you keep 70% of every consultation and earn 10% on products you recommend that customers buy
              within 7 days. Payouts are weekly. Keep every conversation and payment on Ishavya.
            </p>
            {PARTNER_AGREEMENT_SECTIONS.map((s) => (
              <section key={s.title} className="space-y-1.5">
                <h3 className="font-bold text-[#4A151B] text-[13px]">{s.title}</h3>
                {s.points.map((p) => <p key={p}>{p}</p>)}
              </section>
            ))}
            <p>
              Questions about this agreement:{" "}
              <a href="mailto:support@ishavya.com" className="font-bold text-[#5B1F24] underline">support@ishavya.com</a>.
            </p>
          </div>

          <div className="p-4 sm:p-5 border-t border-[#5B1F24]/10 flex flex-col-reverse sm:flex-row gap-2 sm:justify-end">
            <Dialog.Close className="px-6 py-2.5 bg-[#FAF6F0] hover:bg-amber-100 text-[#5B1F24] font-bold text-xs rounded-full border border-[#5B1F24]/20 cursor-pointer">
              Close
            </Dialog.Close>
            <button
              type="button"
              onClick={onAgree}
              className="px-6 py-2.5 bg-[#5B1F24] hover:bg-[#7A2A30] text-white font-bold text-xs rounded-full shadow-md cursor-pointer"
            >
              I agree
            </button>
          </div>
        </Dialog.Content>
      </Dialog.Portal>
    </Dialog.Root>
  );
}
