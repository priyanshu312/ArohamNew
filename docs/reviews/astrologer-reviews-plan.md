# Astrologer reviews and city: plan

Status: **proposal, waiting for sign-off.** Nothing built yet.

## Goal
Customers can rate and review an astrologer after a consultation. Astrologer cards and the profile page show the average rating, the review count and the city, as the agency design does.

## Approach: one review system, two subjects
Product reviews already exist: the `product_reviews` table, a trigger that fills in the reviewer's name and "verified" flag, a trigger that keeps `products.rating`/`reviews` up to date, `useReviews` and the `ProductReviews` component. Astrologer reviews reuse that system instead of copying it:

- **Database:** a new `astrologer_reviews` table with the same columns and rules as `product_reviews` (rating 1–5, title ≤ 120, body ≤ 2000, one review per customer per astrologer, `published`/`hidden`), plus the same two kinds of trigger:
  - **Normalise:** sets the display name and `verified_consultation`. A review counts as verified when the customer has a `CONFIRMED` slot booking with this astrologer that has already ended.
  - **Refresh:** keeps `astrologers.rating` and a new `astrologers.reviews_count` up to date.
- **Why a separate table and not one shared table:** each table keeps a real foreign key (so a review can't point at a deleted product or astrologer) and its own "verified" rule (purchase vs consultation). The existing product data doesn't move. This is the common production pattern: shared code, separate tables.
- **Code:** `useReviews` becomes `useReviews(subject)`, where `subject` is `{ kind: "product" | "astrologer", id }`. A small table of per-kind settings (table name, id column, the "verified" label) replaces the hard-coded product parts. `ProductReviews` becomes a shared `Reviews` view used on both pages. Product reviews behave exactly as now, covered by tests before and after.
- **City:** a new `astrologers.city` column (text, optional), returned by `/api/consult/astrologers` and shown on cards and the profile.

## Rules (please confirm)
1. Only customers with a **finished, paid consultation** with that astrologer can post a review. This is stricter than products, where anyone signed in can review and verified buyers get a badge. Reason: a consultation is a personal service, and open reviews invite fake ones.
2. Reviews appear at once (`published`). Admins can hide one, as with products.
3. **City** is entered by the admin (SQL or the admin portal) for now. The astrologer onboarding form can ask for it later; the astrologer side isn't part of this launch.

## Steps
1. SQL file `infra/db/<date>_astrologer_reviews.sql` (table, triggers, RLS like `product_reviews`, the `city` and `reviews_count` columns). I run it on the database after sign-off.
2. Backend: include `city` and `reviews_count` in the astrologer list.
3. Web:
   - generalise `useReviews` and the review view
   - add the reviews section to the astrologer profile and a "Rate your consultation" link in My Bookings after a slot ends
   - unit and end-to-end tests for both products and astrologers
4. Fill in cities and dummy astrologer details for launch (see the question below).

## Effort
About 1 day, mostly tests.
