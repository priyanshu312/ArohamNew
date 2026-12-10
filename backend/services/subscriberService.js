// Newsletter sign-ups from the site footer. We only store the address for now;
// nothing is emailed to subscribers yet.
const EMAIL = /^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/;

/** Clean and check an email; returns the lower-cased address or null. */
function normaliseEmail(raw) {
  const email = String(raw || "").trim().toLowerCase();
  if (!email || email.length > 254 || !EMAIL.test(email)) return null;
  return email;
}

/** Store the address once. Signing up twice is not an error. */
async function addSubscriber(supabase, email) {
  const { data: existing, error: findErr } = await supabase
    .from("subscribers").select("id").ilike("email", email).limit(1);
  if (findErr) throw findErr;
  if (existing && existing.length) return { created: false };
  const { error } = await supabase.from("subscribers").insert({ email });
  if (error) throw error;
  return { created: true };
}

module.exports = { normaliseEmail, addSubscriber };
