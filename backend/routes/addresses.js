const router = require("express").Router();
const requireAuth = require("../middleware/auth");
const supabase = require("../config/supabase");
const { buildAddressRow } = require("../services/addressService");

// Only one default address per customer: clear the flag on the others first.
async function clearOtherDefaults(userId, keepId) {
  let q = supabase.from("addresses").update({ is_default: false }).eq("user_id", userId).eq("is_default", true);
  if (keepId !== undefined && keepId !== null) q = q.neq("id", keepId);
  const { error } = await q;
  if (error) throw error;
}

// GET /api/addresses - the customer's saved addresses, default first, then newest
router.get("/", requireAuth, async (req, res) => {
  try {
    const { data, error } = await supabase
      .from("addresses")
      .select("*")
      .eq("user_id", req.user.id)
      .order("created_at", { ascending: false });
    if (error) throw error;
    const list = (data || []).slice().sort((a, b) => Number(!!b.is_default) - Number(!!a.is_default));
    res.json(list);
  } catch (e) {
    res.status(500).json({ error: e.message });
  }
});

// POST /api/addresses - save a delivery address
router.post("/", requireAuth, async (req, res) => {
  const { errors, row } = buildAddressRow(req.body);
  if (errors.length) return res.status(400).json({ error: errors[0], errors });

  try {
    // Same address saved again (e.g. "Save & Deliver Here" twice) returns the existing row.
    const { data: existing, error: findErr } = await supabase
      .from("addresses")
      .select("*")
      .eq("user_id", req.user.id)
      .eq("name", row.name)
      .eq("phone", row.phone)
      .eq("address", row.address)
      .eq("city", row.city)
      .eq("pincode", row.pincode)
      .maybeSingle();
    if (findErr) throw findErr;
    if (existing) {
      if (row.is_default && !existing.is_default) {
        await clearOtherDefaults(req.user.id, existing.id);
        const { data: updated, error } = await supabase
          .from("addresses").update({ is_default: true }).eq("id", existing.id).eq("user_id", req.user.id).select().maybeSingle();
        if (error) throw error;
        return res.json({ success: true, message: "Address already saved", data: updated || existing });
      }
      return res.json({ success: true, message: "Address already saved", data: existing });
    }

    if (row.is_default) await clearOtherDefaults(req.user.id);
    const { data, error } = await supabase
      .from("addresses")
      .insert({ user_id: req.user.id, ...row })
      .select()
      .single();
    if (error) throw error;
    res.json({ success: true, data });
  } catch (e) {
    res.status(500).json({ error: e.message });
  }
});

// PUT /api/addresses/:id - update an address (only the fields sent are changed)
router.put("/:id", requireAuth, async (req, res) => {
  const { errors, row } = buildAddressRow(req.body, { partial: true });
  if (errors.length) return res.status(400).json({ error: errors[0], errors });
  if (!Object.keys(row).length) return res.status(400).json({ error: "Nothing to update" });

  try {
    if (row.is_default) await clearOtherDefaults(req.user.id, req.params.id);
    const { data, error } = await supabase
      .from("addresses")
      .update(row)
      .eq("id", req.params.id)
      .eq("user_id", req.user.id)
      .select()
      .maybeSingle();
    if (error) throw error;
    // No row updated: the id doesn't exist or isn't this customer's.
    if (!data) return res.status(404).json({ error: "Address not found" });
    res.json({ success: true, data });
  } catch (e) {
    res.status(500).json({ error: e.message });
  }
});

// DELETE /api/addresses/:id - delete a saved address
router.delete("/:id", requireAuth, async (req, res) => {
  try {
    const { error } = await supabase
      .from("addresses")
      .delete()
      .eq("id", req.params.id)
      .eq("user_id", req.user.id);
    if (error) throw error;
    res.json({ success: true, message: "Address deleted" });
  } catch (e) {
    res.status(500).json({ error: e.message });
  }
});

module.exports = router;
