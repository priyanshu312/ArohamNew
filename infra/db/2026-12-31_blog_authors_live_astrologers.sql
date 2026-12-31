-- The blog posts were credited to two accounts that are now blocked: an old
-- "Manish Dhiman" account (09b39a85…) and the sample astrologer Kavita
-- Chatterjee (621202b6…), so every post showed "Ishavya Editorial".
-- Move Manish's posts to his live account and Kavita's to Dr. Vandana,
-- keeping the posts alternating between two real astrologers.
update public.blog_post_authors
   set astrologer_id = '73264166-5c10-4e4b-b0e6-64b6f08f5243', updated_at = now()  -- Acharya Manish Dhiman
 where astrologer_id = '09b39a85-fab4-4c1e-a73b-2bacfcfa1dc2';
update public.blog_post_authors
   set astrologer_id = 'd5421558-a9c3-4b5a-96f7-ed3d1525fc5c', updated_at = now()  -- Dr. Vandana
 where astrologer_id = '621202b6-76ee-4f14-a209-686ac3eaeada';
