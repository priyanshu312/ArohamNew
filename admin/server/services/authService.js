import crypto from "crypto";
import { supabase } from "../config/supabase.js";
import { generateAdminToken, isSuperAdminMobile } from "../middleware/adminAuth.js";
import { verifyOtp } from "./otpService.js";

function hashMpin(mpin) {
  return crypto.createHash("sha256").update(mpin.trim()).digest("hex");
}

function determineRole(mobile, dbRole) {
  if (dbRole === "SUPER_ADMIN") return "SUPER_ADMIN";
  if (isSuperAdminMobile(mobile)) return "SUPER_ADMIN";
  return "ADMIN";
}

function sameSecret(a, b) {
  const x = Buffer.from(String(a || ""));
  const y = Buffer.from(String(b || ""));
  return x.length === y.length && crypto.timingSafeEqual(x, y);
}

export async function loginAdmin(mobileNumber, mpin) {
  const cleanMobile = String(mobileNumber || "").trim().replace(/\D/g, "");
  if (!cleanMobile || cleanMobile.length !== 10) {
    throw new Error("Mobile number must be exactly 10 digits");
  }
  if (!mpin || mpin.trim().length < 4) {
    throw new Error("MPIN must be at least 4 digits");
  }

  const { data: admin, error } = await supabase
    .from("admin_portal_users")
    .select("*")
    .eq("mobile_number", cleanMobile)
    .maybeSingle();

  if (error && error.code !== "PGRST116") console.error("Supabase admin lookup error:", error);

  // Every account is checked against its stored MPIN. There is deliberately no
  // shared MPIN and no account that logs in without one: a portal that holds the
  // shop's database cannot have a password everybody knows.
  if (!admin) throw new Error("Invalid mobile number or MPIN.");
  if (!admin.mpin_hash) throw new Error("This account has no MPIN set yet. Ask a super admin to set one.");
  if (!sameSecret(admin.mpin_hash, hashMpin(mpin))) throw new Error("Invalid mobile number or MPIN.");

  const role = determineRole(admin.mobile_number, admin.role);
  const adminPayload = {
    id: admin.id,
    mobile: admin.mobile_number,
    mobileNumber: admin.mobile_number,
    name: admin.name || "Admin",
    role
  };

  return { token: generateAdminToken(adminPayload), admin: adminPayload };
}

export async function registerAdmin(payload) {
  const { name, mobileNumber, email, mpin, otp, signupCode, inviteCode } = payload;
  const cleanMobile = String(mobileNumber || "").trim().replace(/\D/g, "");

  // Anyone who can reach this API could otherwise hand themselves an admin
  // account, so sign-up needs the invite code that is set on the server.
  const expected = process.env.ADMIN_SIGNUP_CODE;
  if (!expected) {
    throw new Error("New admin accounts are switched off. A super admin has to set ADMIN_SIGNUP_CODE on the server first.");
  }
  if (!sameSecret(expected, signupCode || inviteCode)) {
    throw new Error("That invite code is wrong. Ask a super admin for the current one.");
  }

  if (!name || !name.trim()) throw new Error("Full Name is required");
  if (!cleanMobile || cleanMobile.length !== 10) throw new Error("Mobile number must be 10 digits");
  if (!mpin || mpin.trim().length < 4) throw new Error("MPIN must be at least 4 digits");
  await verifyOtp(cleanMobile, otp);

  const mpinHash = hashMpin(mpin);
  const role = determineRole(cleanMobile, null);

  const { data: existing } = await supabase
    .from("admin_portal_users")
    .select("id")
    .eq("mobile_number", cleanMobile)
    .maybeSingle();

  if (existing) throw new Error("An admin account with this mobile number already exists. Please sign in.");

  const insertData = { mobile_number: cleanMobile, mpin_hash: mpinHash, name: name.trim(), role };

  let { data: newAdmin, error } = await supabase
    .from("admin_portal_users")
    .insert(email && email.trim() ? { ...insertData, email: email.trim() } : insertData)
    .select()
    .maybeSingle();

  if (error && (error.message.includes("role") || error.message.includes("email") || error.code === "PGRST204")) {
    const retry = await supabase
      .from("admin_portal_users")
      .insert({ mobile_number: cleanMobile, mpin_hash: mpinHash, name: name.trim() })
      .select()
      .maybeSingle();
    if (retry.error) throw new Error(retry.error.message);
    newAdmin = retry.data;
  } else if (error) {
    throw new Error(error.message);
  }

  if (!newAdmin) throw new Error("The account could not be created. Try again.");

  const adminPayload = {
    id: newAdmin.id,
    mobile: cleanMobile,
    mobileNumber: cleanMobile,
    name: name.trim(),
    role
  };

  return { token: generateAdminToken(adminPayload), admin: adminPayload };
}
