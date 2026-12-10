import express from "express";
import cors from "cors";
import dotenv from "dotenv";
import authRoutes from "./routes/authRoutes.js";
import productRoutes from "./routes/productRoutes.js";
import userRoutes from "./routes/userRoutes.js";
import astrologerRoutes from "./routes/astrologerRoutes.js";
import onboardingRoutes from "./routes/onboardingRoutes.js";
import couponRoutes from "./routes/couponRoutes.js";

dotenv.config();

const app = express();

app.use(cors({ origin: true, credentials: true }));
app.use(express.json({ limit: "50mb" }));
app.use(express.urlencoded({ limit: "50mb", extended: true }));

// Express routes (supports both /api/admin/* and /admin/* on Vercel)
app.use(["/api/admin/auth", "/admin/auth"], authRoutes);
app.use(["/api/admin/products", "/admin/products"], productRoutes);
app.use(["/api/admin/users", "/admin/users"], userRoutes);
app.use(["/api/admin/astrologers", "/admin/astrologers"], astrologerRoutes);
app.use(["/api/admin/onboarding", "/admin/onboarding"], onboardingRoutes);
app.use(["/api/admin/coupons", "/admin/coupons"], couponRoutes);

app.get(["/api/health", "/health"], (req, res) => {
  res.json({ status: "ok", service: "ishavya-admin-portal-backend", timestamp: new Date().toISOString() });
});

if (process.env.NODE_ENV !== "production" || !process.env.VERCEL) {
  const PORT = process.env.PORT || 5001;
  app.listen(PORT, () => {
    console.log(`🕉️  Ishavya Admin Portal Server running on http://localhost:${PORT}`);
  });
}

export default app;
