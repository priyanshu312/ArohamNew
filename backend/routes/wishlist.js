const router = require("express").Router();
const requireAuth = require("../middleware/auth");
const supabase = require("../config/supabase");

// GET /api/wishlist - Fetch the authenticated user's saved wishlist items
router.get("/", requireAuth, async (req, res) => {
  try {
    const { data, error } = await supabase
      .from("user_wishlists")
      .select("items")
      .eq("user_id", req.user.id)
      .maybeSingle();

    if (error) throw error;
    res.json({ items: Array.isArray(data?.items) ? data.items : [] });
  } catch (e) {
    res.status(500).json({ error: e.message });
  }
});

// PUT /api/wishlist - Persist the authenticated user's wishlist items
router.put("/", requireAuth, async (req, res) => {
  const items = Array.isArray(req.body?.items) ? req.body.items : [];
  try {
    const { error } = await supabase
      .from("user_wishlists")
      .upsert({
        user_id: req.user.id,
        items,
        updated_at: new Date().toISOString(),
      });

    if (error) throw error;
    res.json({ success: true });
  } catch (e) {
    res.status(500).json({ error: e.message });
  }
});

module.exports = router;
