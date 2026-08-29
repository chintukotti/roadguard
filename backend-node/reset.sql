-- =====================================================================
-- ROADGUARD — RESET script (wipe everything for fresh testing)
--
-- Run this in Supabase SQL Editor to delete ALL data and start over.
-- After running, re-run schema.sql to recreate tables/policies.
--
-- WARNING: this deletes every report, every uploaded photo, and every
-- user account. There is NO undo.
-- =====================================================================

-- 1. Delete all reports
delete from public.reports;

-- 2. Delete all uploaded photos (original + annotated)
delete from storage.objects where bucket_id = 'reports';

-- 3. Delete all user accounts (so you can sign up fresh each time)
delete from auth.users;

-- Done. Now run schema.sql again to recreate everything cleanly.
