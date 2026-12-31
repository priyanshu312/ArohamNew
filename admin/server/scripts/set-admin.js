#!/usr/bin/env node
// Add or change an admin portal account, or remove one. Talks to the database
// named in backend/.env (production, if that is what it points at).
//
//   node admin/server/scripts/set-admin.js --list
//   node admin/server/scripts/set-admin.js --mobile 9876543210 --name "Full Name" --role SUPER_ADMIN
//   node admin/server/scripts/set-admin.js --remove 9876543210
//
// --mobile asks for the new password twice without showing it, so it never
// lands in shell history. Setting a password ends that admin's old sessions.
import path from "path";
import readline from "readline";
import { fileURLToPath } from "url";
import dotenv from "dotenv";

const here = path.dirname(fileURLToPath(import.meta.url));
dotenv.config({ path: path.resolve(here, "../../../backend/.env") });
dotenv.config({ path: path.resolve(here, "../../.env") });

const { supabase } = await import("../config/supabase.js");
const { hashPassword, passwordProblem } = await import("../services/passwordHash.js");

const args = process.argv.slice(2);
const flag = (name) => {
  const i = args.indexOf(`--${name}`);
  return i === -1 ? undefined : args[i + 1];
};
const has = (name) => args.includes(`--${name}`);
const tenDigits = (m) => String(m || "").replace(/\D/g, "").slice(-10);
const masked = (m) => `******${String(m || "").slice(-4)}`;

function ask(question, hidden = false) {
  return new Promise((resolve) => {
    const rl = readline.createInterface({ input: process.stdin, output: process.stdout, terminal: !!process.stdin.isTTY });
    if (hidden && process.stdin.isTTY) {
      rl._writeToOutput = (s) => rl.output.write(s.startsWith(question) ? question : "");
    }
    rl.question(question, (answer) => {
      rl.close();
      if (hidden && process.stdin.isTTY) process.stdout.write("\n");
      resolve(answer);
    });
  });
}

async function list() {
  const { data, error } = await supabase
    .from("admin_portal_users")
    .select("name, mobile_number, role, created_at")
    .order("created_at");
  if (error) throw error;
  if (!data.length) return console.log("No admin accounts.");
  for (const a of data) console.log(`${a.name}  ${masked(a.mobile_number)}  ${a.role || "ADMIN"}  created ${String(a.created_at).slice(0, 10)}`);
}

async function setAdmin(mobile) {
  const role = flag("role");
  if (role && !["ADMIN", "SUPER_ADMIN"].includes(role)) throw new Error("--role must be ADMIN or SUPER_ADMIN");
  const { data: existing, error } = await supabase
    .from("admin_portal_users").select("id, name, role").eq("mobile_number", mobile).maybeSingle();
  if (error) throw error;
  const name = flag("name") || existing?.name;
  if (!name) throw new Error("--name is needed for a new admin");

  const password = await ask("New password (at least 12 characters): ", true);
  const problem = passwordProblem(password);
  if (problem) throw new Error(problem);
  if ((await ask("Type it again: ", true)) !== password) throw new Error("The two passwords don't match. Nothing was changed.");

  const fields = { mpin_hash: await hashPassword(password), name, ...(role ? { role } : {}) };
  if (existing) {
    const { error: e } = await supabase.from("admin_portal_users").update(fields).eq("id", existing.id);
    if (e) throw e;
    console.log(`Updated ${name} (${masked(mobile)}). Their old sessions have ended.`);
  } else {
    const { error: e } = await supabase
      .from("admin_portal_users")
      .insert({ mobile_number: mobile, role: role || "ADMIN", ...fields });
    if (e) throw e;
    console.log(`Added ${name} (${masked(mobile)}) as ${role || "ADMIN"}.`);
  }
}

async function remove(mobile) {
  const { data: row, error } = await supabase
    .from("admin_portal_users").select("id, name").eq("mobile_number", mobile).maybeSingle();
  if (error) throw error;
  if (!row) return console.log(`No admin with the number ${masked(mobile)}.`);
  const answer = await ask(`Type DELETE to remove ${row.name} (${masked(mobile)}): `);
  if (answer.trim() !== "DELETE") return console.log("Nothing was removed.");
  const { error: e } = await supabase.from("admin_portal_users").delete().eq("id", row.id);
  if (e) throw e;
  console.log(`Removed ${row.name}. Their sessions stop working within 20 seconds.`);
}

try {
  if (has("list")) await list();
  else if (flag("remove")) await remove(tenDigits(flag("remove")));
  else if (flag("mobile")) {
    const mobile = tenDigits(flag("mobile"));
    if (mobile.length !== 10) throw new Error("--mobile needs a 10-digit number");
    await setAdmin(mobile);
  } else {
    console.log("Use --list, --mobile <number> [--name ...] [--role ADMIN|SUPER_ADMIN], or --remove <number>.");
  }
} catch (err) {
  console.error(err.message || err);
  process.exitCode = 1;
}
