-- Run once in the Supabase SQL editor after 0001_init.sql.
-- Only these numbers can use the Sign up page. Replace with the real numbers
-- (10 digits, no +91).
insert into public.admin_allowlist (phone, name) values
  ('9800000001', 'Papa'),
  ('9800000002', 'Brother'),
  ('9800000003', 'Cousin');
