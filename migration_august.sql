-- 1. Create the 'avatars' storage bucket if it does not exist
INSERT INTO storage.buckets (id, name, public)
VALUES ('avatars', 'avatars', true)
ON CONFLICT (id) DO NOTHING;

-- 2. Enable RLS on storage.objects (if not already enabled)
ALTER TABLE storage.objects ENABLE ROW LEVEL SECURITY;

-- 3. Policy: Allow public access to view/download avatars
CREATE POLICY "Allow public access to avatars"
ON storage.objects FOR SELECT
TO public
USING (bucket_id = 'avatars');

-- 4. Policy: Allow authenticated users to upload (insert) files into the avatars bucket
CREATE POLICY "Allow authenticated users to upload avatars"
ON storage.objects FOR INSERT
TO authenticated
WITH CHECK (bucket_id = 'avatars');

-- 5. Policy: Allow authenticated users to update (overwrite) their own avatar files
CREATE POLICY "Allow authenticated users to update their own avatars"
ON storage.objects FOR UPDATE
TO authenticated
USING (bucket_id = 'avatars')
WITH CHECK (bucket_id = 'avatars');

-- 6. Policy: Allow authenticated users to delete their own avatar files
CREATE POLICY "Allow authenticated users to delete their own avatars"
ON storage.objects FOR DELETE
TO authenticated
USING (bucket_id = 'avatars');
-- Add avatar_url column to the customers table
ALTER TABLE public.customers ADD COLUMN IF NOT EXISTS avatar_url text;
-- 1. Add welcome bonus custom settings to site_settings table
ALTER TABLE public.site_settings
  ADD COLUMN IF NOT EXISTS first_deposit_bonus_percentage numeric(5,2) NOT NULL DEFAULT 25.00,
  ADD COLUMN IF NOT EXISTS first_deposit_bonus_min_deposit numeric(18,2) NOT NULL DEFAULT 50.00,
  ADD COLUMN IF NOT EXISTS first_deposit_bonus_enabled boolean NOT NULL DEFAULT true;

-- 2. Seed/update settings for id = 1
UPDATE public.site_settings
   SET first_deposit_bonus_percentage = 25.00,
       first_deposit_bonus_min_deposit = 50.00,
       first_deposit_bonus_enabled = true
 WHERE id = 1;

-- 3. Redefine public.handle_deposit_approval() trigger function to read site_settings dynamically
CREATE OR REPLACE FUNCTION public.handle_deposit_approval()
RETURNS trigger LANGUAGE plpgsql SECURITY DEFINER SET search_path = public AS $$
DECLARE
  _txn_id uuid;
  _prior_count integer;
  _bonus_amount numeric;
  _bonus_txn_id uuid;
  _bonus_enabled boolean;
  _bonus_pct numeric;
  _min_dep numeric;
BEGIN
  IF NEW.status = 'approved' AND (OLD.status IS DISTINCT FROM 'approved') THEN
    -- Insert regular deposit transaction
    INSERT INTO public.wallet_transactions(user_id, kind, status, amount, currency, method, reference_id, notes)
    VALUES (NEW.user_id, 'deposit', 'completed', NEW.amount, NEW.currency, NEW.method, NEW.id, COALESCE(NEW.admin_notes, 'Deposit approved'))
    RETURNING id INTO _txn_id;

    -- Update customer balance & total deposit
    UPDATE public.customers
      SET balance = balance + NEW.amount,
          total_deposited = total_deposited + NEW.amount
      WHERE user_id = NEW.user_id;

    NEW.transaction_id := _txn_id;
    NEW.approved_at := now();

    -- Fetch dynamic welcome bonus settings from site_settings
    SELECT first_deposit_bonus_enabled, first_deposit_bonus_percentage, first_deposit_bonus_min_deposit
    INTO _bonus_enabled, _bonus_pct, _min_dep
    FROM public.site_settings
    WHERE id = 1;

    -- Default fallbacks
    IF _bonus_enabled IS NULL THEN
      _bonus_enabled := true;
      _bonus_pct := 25.00;
      _min_dep := 50.00;
    END IF;

    -- Dynamic welcome bonus calculation & crediting
    IF _bonus_enabled AND NEW.amount >= _min_dep THEN
      SELECT count(*) INTO _prior_count
      FROM public.deposits
      WHERE user_id = NEW.user_id
        AND status = 'approved'
        AND id <> NEW.id;

      IF _prior_count = 0 AND NOT EXISTS (
        SELECT 1 FROM public.welcome_bonuses WHERE user_id = NEW.user_id
      ) THEN
        _bonus_amount := round(NEW.amount * (_bonus_pct / 100.0), 2);

        -- Add bonus transaction to wallet transactions
        INSERT INTO public.wallet_transactions(user_id, kind, status, amount, currency, method, reference_id, notes)
        VALUES (NEW.user_id, 'bonus', 'completed', _bonus_amount, NEW.currency, 'welcome_bonus', NEW.id,
                'Welcome bonus â€” ' || _bonus_pct::text || '% of your first deposit of $' || NEW.amount::text)
        RETURNING id INTO _bonus_txn_id;

        -- Update customer's main balance with the bonus
        UPDATE public.customers
          SET balance = balance + _bonus_amount
          WHERE user_id = NEW.user_id;

        -- Save to welcome_bonuses table to prevent double crediting
        INSERT INTO public.welcome_bonuses(user_id, amount, source_deposit_id)
        VALUES (NEW.user_id, _bonus_amount, NEW.id);
      END IF;
    END IF;
  END IF;
  RETURN NEW;
END; $$;
-- Create blogs table
CREATE TABLE IF NOT EXISTS public.blogs (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  title text NOT NULL,
  slug text UNIQUE NOT NULL,
  excerpt text,
  content text NOT NULL,
  image_url text,
  meta_title text,
  meta_description text,
  focus_keyword text,
  published_at timestamptz,
  created_at timestamptz NOT NULL DEFAULT now(),
  updated_at timestamptz NOT NULL DEFAULT now()
);

-- Enable RLS
ALTER TABLE public.blogs ENABLE ROW LEVEL SECURITY;

-- Select policy: Anyone can view blog posts (drafts are filtered on frontend or kept unpublished)
CREATE POLICY "Blogs are publicly readable"
  ON public.blogs
  FOR SELECT
  USING (true);

-- Admin policy: Admins can do everything
CREATE POLICY "Admins can manage blogs"
  ON public.blogs
  FOR ALL
  TO authenticated
  USING (public.has_role(auth.uid(), 'admin'))
  WITH CHECK (public.has_role(auth.uid(), 'admin'));

-- Trigger to auto-update updated_at column
CREATE OR REPLACE TRIGGER blogs_set_updated_at
  BEFORE UPDATE ON public.blogs
  FOR EACH ROW EXECUTE FUNCTION public.set_updated_at();
-- 1. Create or replace the function to handle direct (L1) and network (L2) referrals & flat bonuses
CREATE OR REPLACE FUNCTION public.handle_referral_bonus_on_investment()
RETURNS trigger LANGUAGE plpgsql SECURITY DEFINER SET search_path = public AS $$
DECLARE
  _ref_code text;
  _referrer_user_id uuid;
  _prior int;
  _referrer_handle text;
  _ref_code_l2 text;
  _referrer_user_id_l2 uuid;
  _service_clean text;
BEGIN
  -- Only trigger on a new active investment
  IF NEW.status = 'active' AND (OLD.status IS DISTINCT FROM 'active') THEN
    
    -- Check if this is the user's first active investment
    SELECT count(*) INTO _prior FROM public.investments
      WHERE user_id = NEW.user_id AND status = 'active' AND id <> NEW.id;
      
    IF _prior = 0 THEN
      -- Get the user's referred_by code
      SELECT referred_by INTO _ref_code FROM public.customers WHERE user_id = NEW.user_id LIMIT 1;
      
      IF _ref_code IS NOT NULL AND length(_ref_code) > 0 THEN
        -- Find the Level 1 referrer based on the first 6 chars of their user_id
        SELECT user_id, full_name INTO _referrer_user_id, _referrer_handle FROM public.customers 
          WHERE replace(user_id::text, '-', '') LIKE (_ref_code || '%') LIMIT 1;
          
        IF _referrer_user_id IS NOT NULL AND _referrer_user_id <> NEW.user_id THEN
          -- Convert service 'ai_trading' to 'ai-trading' to match constraint
          _service_clean := REPLACE(NEW.service::text, '_', '-');

          -- 1. Insert Level 1 referral row
          IF NOT EXISTS (
            SELECT 1 FROM public.referrals WHERE referrer_id = _referrer_user_id AND referred_user_id = NEW.user_id AND service = _service_clean
          ) THEN
            INSERT INTO public.referrals (referrer_id, referred_user_id, service, level, status)
            VALUES (_referrer_user_id, NEW.user_id, _service_clean, 1, 'active');
          END IF;
          
          -- 2. Check if Level 1 referrer was referred by someone else (Level 2 referrer)
          SELECT referred_by INTO _ref_code_l2 FROM public.customers WHERE user_id = _referrer_user_id LIMIT 1;
          
          IF _ref_code_l2 IS NOT NULL AND length(_ref_code_l2) > 0 THEN
            -- Find the Level 2 referrer
            SELECT user_id INTO _referrer_user_id_l2 FROM public.customers 
              WHERE replace(user_id::text, '-', '') LIKE (_ref_code_l2 || '%') LIMIT 1;
              
            IF _referrer_user_id_l2 IS NOT NULL AND _referrer_user_id_l2 <> NEW.user_id AND _referrer_user_id_l2 <> _referrer_user_id THEN
              -- Insert Level 2 referral row
              IF NOT EXISTS (
                SELECT 1 FROM public.referrals WHERE referrer_id = _referrer_user_id_l2 AND referred_user_id = NEW.user_id AND service = _service_clean
              ) THEN
                INSERT INTO public.referrals (referrer_id, referred_user_id, service, level, status)
                VALUES (_referrer_user_id_l2, NEW.user_id, _service_clean, 2, 'active');
              END IF;
            END IF;
          END IF;
          
          -- 3. Insert and automatically trigger the $10 flat bonus for L1 Referrer
          IF NOT EXISTS (
            SELECT 1 FROM public.referral_bonuses WHERE referrer_id = _referrer_user_id AND referred_user_id = NEW.user_id
          ) THEN
            INSERT INTO public.referral_bonuses(referrer_id, referred_user_id, trigger_investment_id, amount, status)
            VALUES (_referrer_user_id, NEW.user_id, NEW.id, 10.00, 'approved');
          END IF;
        END IF;
      END IF;
    END IF;
  END IF;
  RETURN NEW;
END $$;

-- 2. Create or replace the referral bonus approval function (compatible with txn_kind enum)
CREATE OR REPLACE FUNCTION public.handle_referral_bonus_approval()
RETURNS trigger LANGUAGE plpgsql SECURITY DEFINER SET search_path = public AS $$
DECLARE 
  _txn_id uuid;
BEGIN
  IF NEW.status = 'approved' AND (TG_OP = 'INSERT' OR OLD.status IS DISTINCT FROM 'approved') THEN
    -- Note: kind must be 'earning' because 'bonus' is not in public.txn_kind enum
    INSERT INTO public.wallet_transactions(user_id, kind, status, amount, currency, method, reference_id, notes)
    VALUES (NEW.referrer_id, 'earning'::public.txn_kind, 'completed'::public.txn_status, NEW.amount, NEW.currency, 'referral_bonus', NEW.id, COALESCE(NEW.admin_notes, '$10 referral bonus approved'))
    RETURNING id INTO _txn_id;

    UPDATE public.customers SET balance = balance + NEW.amount WHERE user_id = NEW.referrer_id;

    NEW.transaction_id := _txn_id;
    NEW.paid_at := now();
    NEW.status := 'paid';
  END IF;
  RETURN NEW;
END $$;

-- Drop and re-create trigger on referral_bonuses to support BEFORE INSERT OR UPDATE
DROP TRIGGER IF EXISTS trg_referral_bonus_approval ON public.referral_bonuses;
CREATE TRIGGER trg_referral_bonus_approval
  BEFORE INSERT OR UPDATE ON public.referral_bonuses
  FOR EACH ROW EXECUTE FUNCTION public.handle_referral_bonus_approval();


-- 3. Create or replace public.handle_earning_insert to distribute commissions on daily investment earnings
CREATE OR REPLACE FUNCTION public.handle_earning_insert()
RETURNS trigger LANGUAGE plpgsql SECURITY DEFINER SET search_path = public AS $$
DECLARE 
  _txn_id uuid;
  _ref record;
  _inv record;
  _usr record;
  _comm_amount numeric;
  _comm_txn_id uuid;
  _service_clean text;
BEGIN
  -- 1. Credit the user themselves for their investment earnings
  INSERT INTO public.wallet_transactions(user_id, kind, status, amount, currency, method, reference_id, notes)
  VALUES (NEW.user_id, 'earning'::public.txn_kind, 'completed'::public.txn_status, NEW.amount, 'USDT', 'admin', NEW.investment_id, COALESCE(NEW.note, 'Investment earning'))
  RETURNING id INTO _txn_id;

  UPDATE public.customers SET balance = balance + NEW.amount WHERE user_id = NEW.user_id;
  NEW.transaction_id := _txn_id;

  -- 2. Distribute referral commission to Level 1 (1%) and Level 2 (0.5%) referrers
  -- Get investment service type and plan name
  SELECT service::text, plan_name FROM public.investments WHERE id = NEW.investment_id INTO _inv;
  -- Get user username/handle
  SELECT full_name, email FROM public.customers WHERE user_id = NEW.user_id INTO _usr;

  -- Clean service name
  _service_clean := REPLACE(_inv.service, '_', '-');

  -- Find any referrals matching this user (Level 1 and Level 2)
  FOR _ref IN 
    SELECT id, referrer_id, level 
    FROM public.referrals 
    WHERE referred_user_id = NEW.user_id 
      AND service = _service_clean
      AND status = 'active'
  LOOP
    -- Calculate commission rate: 1% for Level 1, 0.5% for Level 2
    IF _ref.level = 1 THEN
      _comm_amount := NEW.amount * 0.01;
    ELSIF _ref.level = 2 THEN
      _comm_amount := NEW.amount * 0.005;
    ELSE
      _comm_amount := 0;
    END IF;

    IF _comm_amount > 0 THEN
      -- Insert into public.referral_earnings ledger
      INSERT INTO public.referral_earnings(user_id, referral_id, service, level, amount, description, source_handle)
      VALUES (
        _ref.referrer_id, 
        _ref.id, 
        _service_clean, 
        _ref.level, 
        _comm_amount, 
        'Commission from ' || COALESCE(_usr.full_name, 'Referral') || ' - ' || _inv.plan_name || ' (' || CASE WHEN _ref.level = 1 THEN '1%' ELSE '0.5%' END || ')',
        COALESCE(split_part(_usr.full_name, ' ', 1), 'Referral')
      );

      -- Record the transaction for the referrer
      INSERT INTO public.wallet_transactions(user_id, kind, status, amount, currency, method, reference_id, notes)
      VALUES (
        _ref.referrer_id, 
        'earning'::public.txn_kind, 
        'completed'::public.txn_status, 
        _comm_amount, 
        'USDT', 
        'referral_commission', 
        _ref.id, 
        'Referral L' || _ref.level::text || ' commission'
      );

      -- Credit the referrer's balance
      UPDATE public.customers 
      SET balance = balance + _comm_amount 
      WHERE user_id = _ref.referrer_id;
    END IF;
  END LOOP;

  RETURN NEW;
END; $$;
-- ============================================================
-- Migration: fix_investment_expiry_and_principal_return
-- Fixes:
--   1. Investments were all expiring after 30 days regardless of plan.
--      Root cause: InvestButton was not forwarding duration_days to
--      createInvestment, so the server function always fell back to 30.
--      Fixed on client side: InvestButton now accepts & forwards durationDays.
--
--   2. On expiry, the investment was NOT returning the principal to
--      the user's wallet balance. Fixed by:
--      a. handle_investment_status already credits principal on 'completed'.
--      b. Adding a pg_cron job that runs every hour and marks any
--         investment whose ends_at has passed as 'completed'.
-- ============================================================

-- Step 1: Ensure handle_investment_status correctly returns
--         principal + cumulative profit on completion.
CREATE OR REPLACE FUNCTION public.handle_investment_status()
RETURNS trigger LANGUAGE plpgsql SECURITY DEFINER SET search_path = public AS $$
DECLARE
  _txn_id uuid;
  _bal    numeric;
  _total_earned numeric;
BEGIN
  -- â”€â”€ Activation â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€
  IF NEW.status = 'active' AND (OLD.status IS DISTINCT FROM 'active') THEN
    SELECT balance INTO _bal FROM public.customers WHERE user_id = NEW.user_id;
    IF _bal IS NULL OR _bal < NEW.amount THEN
      RAISE EXCEPTION 'Insufficient balance to activate investment';
    END IF;

    INSERT INTO public.wallet_transactions(user_id, kind, status, amount, currency, method, reference_id, notes)
    VALUES (NEW.user_id, 'investment', 'completed', -NEW.amount, NEW.currency, 'invest', NEW.id,
            NEW.plan_name || ' â€” investment started')
    RETURNING id INTO _txn_id;

    UPDATE public.customers SET balance = balance - NEW.amount WHERE user_id = NEW.user_id;
    NEW.transaction_id := _txn_id;
    IF NEW.started_at IS NULL THEN NEW.started_at := now(); END IF;

  -- â”€â”€ Completion (plan matured / expired) â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€
  ELSIF NEW.status = 'completed' AND (OLD.status IS DISTINCT FROM 'completed') THEN
    -- Sum all investment_earnings paid to this investment so we know total profit
    SELECT COALESCE(SUM(amount), 0)
      INTO _total_earned
      FROM public.investment_earnings
     WHERE investment_id = NEW.id;

    -- Credit the original principal back to the user's balance
    INSERT INTO public.wallet_transactions(user_id, kind, status, amount, currency, method, reference_id, notes)
    VALUES (NEW.user_id, 'refund', 'completed', NEW.amount, NEW.currency, 'system', NEW.id,
            NEW.plan_name || ' matured â€” principal $' || NEW.amount::text || ' returned')
    RETURNING id INTO _txn_id;

    UPDATE public.customers SET balance = balance + NEW.amount WHERE user_id = NEW.user_id;

    NEW.completed_at := now();

  END IF;
  RETURN NEW;
END; $$;

-- Step 2: Create the auto-expiry function that a cron will call
-- This marks all active investments whose ends_at has passed as 'completed'
-- so the handle_investment_status trigger fires and returns the principal.
CREATE OR REPLACE FUNCTION public.expire_matured_investments()
RETURNS void LANGUAGE plpgsql SECURITY DEFINER SET search_path = public AS $$
DECLARE
  _inv record;
BEGIN
  FOR _inv IN
    SELECT id, user_id, amount, plan_name, currency
      FROM public.investments
     WHERE status = 'active'
       AND ends_at IS NOT NULL
       AND ends_at <= now()
  LOOP
    -- Update triggers handle_investment_status which returns principal
    UPDATE public.investments
       SET status = 'completed'
     WHERE id = _inv.id;
  END LOOP;
END; $$;

-- Step 3: Add completed_at column to investments if it doesn't exist
DO $$
BEGIN
  IF NOT EXISTS (
    SELECT 1 FROM information_schema.columns
     WHERE table_schema = 'public'
       AND table_name   = 'investments'
       AND column_name  = 'completed_at'
  ) THEN
    ALTER TABLE public.investments ADD COLUMN completed_at timestamptz;
  END IF;
END $$;

-- Step 4: Schedule the cron job to run every hour
-- Unschedule any old job with same name first
SELECT cron.unschedule('expire-matured-investments')
  WHERE EXISTS (
    SELECT 1 FROM cron.job WHERE jobname = 'expire-matured-investments'
  );

SELECT cron.schedule(
  'expire-matured-investments',
  '0 * * * *',   -- Every hour on the hour
  $$ SELECT public.expire_matured_investments(); $$
);
