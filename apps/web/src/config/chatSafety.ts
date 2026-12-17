// Chat safety notices. Contact details (phone numbers, emails, UPI IDs,
// WhatsApp/Telegram/social links) are hidden automatically by the database:
// see infra/db/2026-12-17_chat_contact_safety.sql.

/** What hidden contact details look like in a message. */
export const HIDDEN_CONTACT_MARKER = "[hidden by Ishavya]";

/** Shown at the top of the customer's chat. */
export const CUSTOMER_CHAT_NOTICE =
  "For your safety, keep your consultation on Ishavya. Don't share phone numbers, email or social media. Help and refunds only cover consultations on Ishavya.";

/** Shown at the top of the astrologer's chat. */
export const ASTROLOGER_CHAT_NOTICE =
  "Keep every consultation on Ishavya. Phone numbers, emails, UPI IDs and social media are hidden automatically, and each attempt is recorded under the Partner Agreement.";
