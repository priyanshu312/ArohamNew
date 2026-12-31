import crypto from "crypto";
import { supabase } from "../config/supabase.js";
import { generateAdminToken, adminPayload, forgetAccount, roleFor } from "../middleware/adminAuth.js";
import { verifyOtp } from "./otpService.js";
import { hashPassword, verifyPassword, needsRehash, passwordProblem, MAX_LENGTH } from "./passwordHash.js";
import { loginThrottle } from "./loginThrottle.js";

// The column is still called mpin_hash; it now holds an scrypt password hash
// (see passwordHash.js), or an old SHA-256 MPIN hash until that admin next
// signs in.

function sameSecret(a, b) {
  const x = Buffer.from(String(a || ""));
  const y = Buffer.from(String(b || ""));
  return x.length === y.length && crypto.timingSafeEqual(x, y);
}

const fail = (message, status = 400) => Object.assign(new Error(message), { status });
const WRONG = "Wrong mobile number or password.";

export async function loginAdmin(mobileNumber, password, ip, throttle = loginThrottle) {
  const cleanMobile = String(mobileNumber || "").trim().replace(/\D/g, "");
  if (!cleanMobile || cleanMobile.length !== 10) throw fail("Mobile number must be exactly 10 digits");
  const pw = String(password ?? "");
  if (!pw) throw fail("Enter your password.");
  if (pw.length > MAX_LENGTH) throw fail(WRONG, 401);

  const wait = throttle.lockedFor(cleanMobile, ip);
  if (wait > 0) {
    throw fail(`Too many wrong tries. Try again in ${Math.ceil(wait / 60000)} minutes.`, 429);
  }

  const { data: admin, error } = await supabase
    .from("admin_portal_users")
    .select("*")
    .eq("mobile_number", cleanMobile)
    .maybeSingle();
  if (error && error.code !== "PGRST116") {
    console.error("Supabase admin lookup error:", error);
    throw fail("Couldn't sign you in right now. Try again in a moment.", 503);
  }

  // Every account is checked against its own stored password. There is no
  // shared password and no account that signs in without one.
  const ok = !!admin?.mpin_hash && (await verifyPassword(pw, admin.mpin_hash));
  if (!ok) {
    throttle.fail(cleanMobile, ip);
    throw fail(WRONG, 401);
  }
  throttle.succeed(cleanMobile, ip);

  // Old SHA-256 MPIN hashes are replaced by scrypt the first time they work.
  let row = admin;
  if (needsRehash(admin.mpin_hash)) {
    const upgraded = await hashPassword(pw);
    const { error: upErr } = await supabase
      .from("admin_portal_users")
      .update({ mpin_hash: upgraded })
      .eq("id", admin.id);
    if (upErr) console.error("[auth] could not upgrade admin password hash:", upErr.message);
    else { row = { ...admin, mpin_hash: upgraded }; forgetAccount(admin.id); }
  }

  return { token: generateAdminToken(row), admin: adminPayload(row) };
}

// Anyone who can reach this API could otherwise hand themselves an admin
// account, so sign-up needs the invite code that is set on the server.
export function signupAllowed(code) {
  const expected = process.env.ADMIN_SIGNUP_CODE;
  if (!expected) {
    throw fail("New admin accounts are switched off. A super admin has to set ADMIN_SIGNUP_CODE on the server first.", 403);
  }
  if (!sameSecret(expected, code)) {
    throw fail("That invite code is wrong. Ask a super admin for the current one.", 403);
  }
}

export async function registerAdmin(payload) {
  const { name, mobileNumber, email, otp, signupCode, inviteCode } = payload;
  const password = payload.password ?? payload.mpin;
  const cleanMobile = String(mobileNumber || "").trim().replace(/\D/g, "");

  signupAllowed(signupCode || inviteCode);

  if (!name || !name.trim()) throw fail("Full Name is required");
  if (!cleanMobile || cleanMobile.length !== 10) throw fail("Mobile number must be 10 digits");
  const problem = passwordProblem(password);
  if (problem) throw fail(problem);
  await verifyOtp(cleanMobile, otp);

  const { data: existing } = await supabase
    .from("admin_portal_users")
    .select("id")
    .eq("mobile_number", cleanMobile)
    .maybeSingle();
  if (existing) throw fail("An admin account with this mobile number already exists. Please sign in.", 409);

  const insertData = {
    mobile_number: cleanMobile,
    mpin_hash: await hashPassword(password),
    name: name.trim(),
    role: roleFor({ mobile_number: cleanMobile }),
    ...(email && email.trim() ? { email: email.trim() } : {}),
  };

  const { data: newAdmin, error } = await supabase
    .from("admin_portal_users")
    .insert(insertData)
    .select()
    .maybeSingle();
  if (error) throw fail(error.message, 500);
  if (!newAdmin) throw fail("The account could not be created. Try again.", 500);

  return { token: generateAdminToken(newAdmin), admin: adminPayload(newAdmin) };
}
