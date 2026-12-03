-- Add unique constraint to user_id to fix ON CONFLICT DO UPDATE behavior
ALTER TABLE public.customers
  ADD CONSTRAINT customers_user_id_key UNIQUE (user_id);
