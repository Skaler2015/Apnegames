-- Apne Games, stage 1. Optional: brings the under-18 text in Privacy and Terms in line with the new sign-up form.
-- It changes two sentences only. No table or row is removed, and it does nothing if you already rewrote them.
SET NAMES utf8mb4;
UPDATE pages SET body = REPLACE(body, 'The games are suitable for all ages. If you are under 18, please ask a parent or guardian before creating an account.', 'The games are suitable for all ages and can be played without an account. To create an account you must confirm that you are 18 or older.') WHERE slug = 'privacy';
UPDATE pages SET body = REPLACE(body, '- If you are under 18, ask a parent or guardian before you sign up.', '- You must be 18 or older to create an account. Everyone can play without one.') WHERE slug = 'terms';
