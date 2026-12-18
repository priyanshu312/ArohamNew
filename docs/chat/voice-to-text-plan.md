# Voice to text in consultation chats: plan

Status: **Approved and built 18 Dec 2026.** English (default) and Hindi in Devanagari; no Hinglish.

## Goal
A mic button in the chat box, for astrologers and customers. Tap, speak, see the words appear in the box, edit if needed, then send. Free, no extra service.

## Approach: the browser's built-in speech recognition (Web Speech API)
- **Free.** No API key and no per-minute cost. Chrome uses Google's speech engine behind the scenes; Safari uses Apple's.
- **Works on:** Chrome and Edge (Android, Windows, Mac), Safari on iPhone and Mac. That covers almost all Indian users.
- **Doesn't work on:** Firefox and some older in-app browsers. There the mic button is hidden, and the phone keyboard's own mic (Gboard, iPhone keyboard) still works.
- **Languages:** English (India, the default) and Hindi, which comes out in Devanagari script. More Indian languages can be added later (Bengali, Tamil, Telugu, Marathi, Gujarati, Kannada, Malayalam, Punjabi). Hinglish (Hindi in English letters) was considered and left out.
- **Privacy:** the voice goes to Google or Apple to be turned into text, as with the keyboard mic. Nothing is recorded or stored by Ishavya. The text then goes through the same contact-detail hiding as typed messages.

### Options considered and not chosen
| Option | Why not |
|---|---|
| Whisper running in the browser | 40–150 MB download per user and slow on phones; not smooth. |
| Paid speech APIs (Google Cloud, Sarvam, Deepgram) | Cost per minute; you asked for free. Could be added later if accuracy is a problem. |

## How it works for the user
1. A mic icon next to Send. The first tap asks for microphone permission (browser prompt, once).
2. While listening: the icon pulses red and the words appear live in the message box. Tap again to stop. It also stops by itself after a few seconds of silence.
3. The text stays in the box to edit. **It is never sent automatically.**
4. A small language switch next to the mic: "EN / हिं". The choice is remembered on that device.
5. If permission is refused: "Allow microphone access in your browser settings to use voice typing."

## Build
- `apps/web/src/features/chat/useSpeechToText.ts`: one hook. Start/stop, live text, language, "not supported" and "permission denied" states. It adds to what's already typed instead of replacing it.
- `apps/web/src/components/chat/MicButton.tsx`: the button and an EN/हिं switch, sized for the customer chat and the astrologer dashboard.
- Wired into the customer chat (`ConsultChatModal`) and the astrologer chat (`AstrologerDashboard`).
- Behind a feature switch `FEATURE_VOICE_TYPING` (on), so it can be turned off quickly if needed.

## Tests
- Unit tests with a fake speech engine: start/stop, live text added to existing text, language passed through, unsupported browser hides the button, permission denied shows the message.
- Manual check on Android Chrome and iPhone Safari (I can't use a real mic in automated tests).

## Effort
About half a day, one PR.

## Decisions
- English and Hindi only; English is the default. The choice is remembered per device.
