import express from "express";
import { getAllProducts, createProduct, updateProduct, deleteProduct, updateProductImages, checkImageUrls } from "../services/productService.js";
import { checkCsv, importCsv } from "../services/csvImportService.js";
import { requireAdminAuth, requireSuperAdmin } from "../middleware/adminAuth.js";

const router = express.Router();

// GET /api/admin/products
router.get("/", requireAdminAuth, async (req, res) => {
  try {
    const products = await getAllProducts();
    res.json({ success: true, products });
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

// POST /api/admin/products
router.post("/", requireAdminAuth, async (req, res) => {
  try {
    const product = await createProduct(req.body);
    res.json({ success: true, product, message: "Product created and published to Ishavya website successfully!" });
  } catch (err) {
    res.status(400).json({ error: err.message });
  }
});

// POST /api/admin/products/import/check — say what the file would do. Writes nothing.
router.post("/import/check", requireAdminAuth, async (req, res) => {
  try {
    const { csv } = req.body || {};
    if (!csv || !csv.trim()) return res.status(400).json({ error: "No file contents were sent." });
    res.json({ success: true, ...(await checkCsv(csv)) });
  } catch (err) {
    res.status(400).json({ error: err.message });
  }
});

// POST /api/admin/products/import — import the rows that pass, switched off.
router.post("/import", requireAdminAuth, async (req, res) => {
  try {
    const { csv } = req.body || {};
    if (!csv || !csv.trim()) return res.status(400).json({ error: "No file contents were sent." });
    const result = await importCsv(csv);
    res.json({
      success: true,
      ...result,
      message: `${result.created.length} product(s) imported. They are switched off until you turn them on.`,
    });
  } catch (err) {
    res.status(400).json({ error: err.message });
  }
});

// POST /api/admin/products/images/check — do these photo URLs really resolve to images? Writes nothing.
router.post("/images/check", requireAdminAuth, async (req, res) => {
  try {
    const results = await checkImageUrls(req.body?.urls || []);
    res.json({ success: true, results });
  } catch (err) {
    res.status(400).json({ error: err.message });
  }
});

// PATCH /api/admin/products/:id/images  body: { images: string[], heroImg?: string } — gallery & optional hero image.
router.patch("/:id/images", requireAdminAuth, async (req, res) => {
  try {
    if (!Array.isArray(req.body?.images)) return res.status(400).json({ error: "images must be an array of photo URLs" });
    const heroImg = req.body?.heroImg !== undefined ? req.body.heroImg : req.body?.img;
    const product = await updateProductImages(req.params.id, req.body.images, heroImg);
    res.json({
      success: true,
      product,
      message: product.images.length
        ? `Gallery saved — ${product.images.length} photo(s) live on the product page.`
        : "Gallery cleared — the product page now shows its main photo alone.",
    });
  } catch (err) {
    res.status(400).json({ error: err.message });
  }
});

// PUT /api/admin/products/:id
router.put("/:id", requireAdminAuth, async (req, res) => {
  try {
    const product = await updateProduct(req.params.id, req.body);
    res.json({ success: true, product, message: "Product updated successfully!" });
  } catch (err) {
    res.status(400).json({ error: err.message });
  }
});

// DELETE /api/admin/products/:id
router.delete("/:id", requireSuperAdmin, async (req, res) => {
  try {
    const result = await deleteProduct(req.params.id);
    res.json({
      success: true,
      archived: !!result?.archived,
      message: result?.archived
        ? "Product archived (hidden from store; past orders preserved)"
        : "Product deleted successfully",
    });
  } catch (err) {
    res.status(400).json({ error: err.message });
  }
});

export default router;
