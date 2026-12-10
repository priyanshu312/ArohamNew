# After launch: things deliberately postponed

- [ ] **Social links** in `apps/web/src/components/layout/Footer.tsx` still point to Nakshra accounts (Instagram, Twitter, Facebook, YouTube). Switch them once the Ishavya accounts exist.
- [ ] **Coupon `NAKSHRA10`** in the database: rename it to an Ishavya code (SQL update + admin check).
- [ ] **Domains and URLs:** `nakshra.in`, email addresses `@nakshra.in`, Render services and URLs (`nakshra.onrender.com`, `nakshra-backend`, `nakshra-gorse`, `nakshra-gorse-db`), the Vercel preview URL, and the keep-warm workflow.
- [ ] **Supabase OTP email template:** paste the updated `infra/email/supabase-otp-template.html` into the Supabase dashboard (done once branch 1 is merged).
- [ ] **Professional environments:** a staging Supabase project and staging backend, separate keys for each environment, and no local testing against production.
- [ ] **Render plan:** move the backend off the free plan (it sleeps when idle and has 512 MB, too little for Puppeteer PDFs).
- [ ] **Review-name filter:** the database function in `infra/db/2026-09-19_product_reviews.sql` blocks reviewer names containing "nakshra" or "aroham", but not "ishavya". Add "ishavya" in a new migration.
