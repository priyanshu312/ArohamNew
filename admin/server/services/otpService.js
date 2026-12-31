// Admin sign-up SMS codes, sent and checked by Twilio Verify through the same
// helper the astrologer sign-up uses (backend/services/otp.js). The old version
// accepted 111111 for everyone. A test code only works where the server runs
// with PHONE_OTP_MOCK or OTP_FORCE_MOCK set, never in production.
import { createRequire } from "module";

const require = createRequire(import.meta.url);
const { sendPhoneOtp, checkPhoneOtp } = require("../../../backend/services/otp.js");

const tenDigits = (m) => String(m || "").replace(/\D/g, "").slice(-10);

export async function sendOtp(mobileNumber) {
  const mobile = tenDigits(mobileNumber);
  if (mobile.length !== 10) throw Object.assign(new Error("Mobile number must be a valid 10-digit phone number"), { status: 400 });
  await sendPhoneOtp(mobile, "+91");
  return { success: true, message: "We sent a code to this number by SMS." };
}

export async function verifyOtp(mobileNumber, inputOtp) {
  const code = String(inputOtp || "").trim();
  if (!code) throw Object.assign(new Error("Enter the code we sent by SMS."), { status: 400 });
  const { approved } = await checkPhoneOtp(tenDigits(mobileNumber), code, "+91");
  if (!approved) throw Object.assign(new Error("That code is wrong or has expired. Send a new one."), { status: 400 });
  return true;
}
