
-- Roles
CREATE TYPE public.app_role AS ENUM ('admin', 'user');

CREATE TABLE public.user_roles (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id uuid REFERENCES auth.users(id) ON DELETE CASCADE NOT NULL,
  role app_role NOT NULL DEFAULT 'user',
  created_at timestamptz NOT NULL DEFAULT now(),
  UNIQUE (user_id, role)
);
ALTER TABLE public.user_roles ENABLE ROW LEVEL SECURITY;

CREATE OR REPLACE FUNCTION public.has_role(_user_id uuid, _role app_role)
RETURNS boolean LANGUAGE sql STABLE SECURITY DEFINER SET search_path = public AS $$
  SELECT EXISTS (SELECT 1 FROM public.user_roles WHERE user_id = _user_id AND role = _role)
$$;

CREATE POLICY "Users can view their own roles" ON public.user_roles
  FOR SELECT TO authenticated USING (auth.uid() = user_id);
CREATE POLICY "Admins can view all roles" ON public.user_roles
  FOR SELECT TO authenticated USING (public.has_role(auth.uid(), 'admin'));
CREATE POLICY "Admins can manage roles" ON public.user_roles
  FOR ALL TO authenticated USING (public.has_role(auth.uid(), 'admin'))
  WITH CHECK (public.has_role(auth.uid(), 'admin'));

-- Profiles
CREATE TABLE public.profiles (
  id uuid PRIMARY KEY REFERENCES auth.users(id) ON DELETE CASCADE,
  full_name text,
  email text,
  created_at timestamptz NOT NULL DEFAULT now(),
  updated_at timestamptz NOT NULL DEFAULT now()
);
ALTER TABLE public.profiles ENABLE ROW LEVEL SECURITY;

CREATE POLICY "Users can view their own profile" ON public.profiles
  FOR SELECT TO authenticated USING (auth.uid() = id);
CREATE POLICY "Users can update their own profile" ON public.profiles
  FOR UPDATE TO authenticated USING (auth.uid() = id);
CREATE POLICY "Admins can view all profiles" ON public.profiles
  FOR SELECT TO authenticated USING (public.has_role(auth.uid(), 'admin'));

-- Customers
CREATE TABLE public.customers (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id uuid REFERENCES auth.users(id) ON DELETE SET NULL,
  full_name text NOT NULL,
  email text NOT NULL,
  phone text,
  country text,
  binance_uid text NOT NULL,
  binance_wallet_address text,
  preferred_coin text DEFAULT 'USDT',
  referred_by text,
  balance numeric(18,2) NOT NULL DEFAULT 0,
  total_deposited numeric(18,2) NOT NULL DEFAULT 0,
  total_withdrawn numeric(18,2) NOT NULL DEFAULT 0,
  status text NOT NULL DEFAULT 'pending',
  notes text,
  created_at timestamptz NOT NULL DEFAULT now(),
  updated_at timestamptz NOT NULL DEFAULT now(),
  UNIQUE (email)
);
CREATE INDEX customers_binance_uid_idx ON public.customers(binance_uid);
CREATE INDEX customers_status_idx ON public.customers(status);

ALTER TABLE public.customers ENABLE ROW LEVEL SECURITY;

CREATE POLICY "Users can view their own customer record" ON public.customers
  FOR SELECT TO authenticated USING (auth.uid() = user_id);
CREATE POLICY "Users can insert their own customer record" ON public.customers
  FOR INSERT TO authenticated WITH CHECK (auth.uid() = user_id);
CREATE POLICY "Admins can view all customers" ON public.customers
  FOR SELECT TO authenticated USING (public.has_role(auth.uid(), 'admin'));
CREATE POLICY "Admins can manage customers" ON public.customers
  FOR ALL TO authenticated USING (public.has_role(auth.uid(), 'admin'))
  WITH CHECK (public.has_role(auth.uid(), 'admin'));

-- updated_at trigger
CREATE OR REPLACE FUNCTION public.set_updated_at()
RETURNS trigger LANGUAGE plpgsql AS $$
BEGIN NEW.updated_at = now(); RETURN NEW; END; $$;

CREATE TRIGGER customers_set_updated_at BEFORE UPDATE ON public.customers
  FOR EACH ROW EXECUTE FUNCTION public.set_updated_at();
CREATE TRIGGER profiles_set_updated_at BEFORE UPDATE ON public.profiles
  FOR EACH ROW EXECUTE FUNCTION public.set_updated_at();

-- New-user handler: create profile + default 'user' role
CREATE OR REPLACE FUNCTION public.handle_new_user()
RETURNS trigger LANGUAGE plpgsql SECURITY DEFINER SET search_path = public AS $$
BEGIN
  INSERT INTO public.profiles (id, full_name, email)
  VALUES (NEW.id, COALESCE(NEW.raw_user_meta_data->>'full_name', ''), NEW.email);
  INSERT INTO public.user_roles (user_id, role) VALUES (NEW.id, 'user');
  RETURN NEW;
END; $$;

CREATE TRIGGER on_auth_user_created
  AFTER INSERT ON auth.users
  FOR EACH ROW EXECUTE FUNCTION public.handle_new_user();

ALTER FUNCTION public.set_updated_at() SET search_path = public;
REVOKE EXECUTE ON FUNCTION public.has_role(uuid, app_role) FROM anon, authenticated, public;
REVOKE EXECUTE ON FUNCTION public.handle_new_user() FROM anon, authenticated, public;
REVOKE EXECUTE ON FUNCTION public.set_updated_at() FROM anon, authenticated, public;

CREATE TYPE public.ticket_status AS ENUM ('open', 'in_progress', 'awaiting_customer', 'resolved', 'closed');
CREATE TYPE public.ticket_priority AS ENUM ('low', 'normal', 'high', 'urgent');

-- Generate human-friendly ticket numbers
CREATE SEQUENCE public.ticket_number_seq START 1001;

CREATE TABLE public.tickets (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  ticket_number text NOT NULL UNIQUE DEFAULT ('NV-' || nextval('public.ticket_number_seq')::text),
  user_id uuid REFERENCES auth.users(id) ON DELETE SET NULL,
  full_name text NOT NULL,
  email text NOT NULL,
  binance_uid text,
  category text NOT NULL DEFAULT 'general',
  subject text NOT NULL,
  message text NOT NULL,
  priority ticket_priority NOT NULL DEFAULT 'normal',
  status ticket_status NOT NULL DEFAULT 'open',
  assigned_to uuid REFERENCES auth.users(id) ON DELETE SET NULL,
  resolved_at timestamptz,
  created_at timestamptz NOT NULL DEFAULT now(),
  updated_at timestamptz NOT NULL DEFAULT now()
);
CREATE INDEX tickets_email_idx ON public.tickets(email);
CREATE INDEX tickets_status_idx ON public.tickets(status);
CREATE INDEX tickets_user_id_idx ON public.tickets(user_id);

ALTER TABLE public.tickets ENABLE ROW LEVEL SECURITY;

-- Anyone (incl. anonymous) can submit a ticket
CREATE POLICY "Anyone can create a ticket" ON public.tickets
  FOR INSERT TO anon, authenticated WITH CHECK (true);

-- Users can view their own tickets (matched by user_id when logged in)
CREATE POLICY "Users can view their own tickets" ON public.tickets
  FOR SELECT TO authenticated USING (auth.uid() = user_id);

-- Admins can view & manage all tickets
CREATE POLICY "Admins can view all tickets" ON public.tickets
  FOR SELECT TO authenticated USING (public.has_role(auth.uid(), 'admin'));
CREATE POLICY "Admins can manage tickets" ON public.tickets
  FOR ALL TO authenticated USING (public.has_role(auth.uid(), 'admin'))
  WITH CHECK (public.has_role(auth.uid(), 'admin'));

-- Public lookup by ticket_number + email (so guests can track their ticket)
CREATE OR REPLACE FUNCTION public.lookup_ticket(_ticket_number text, _email text)
RETURNS TABLE (
  ticket_number text,
  subject text,
  category text,
  status ticket_status,
  priority ticket_priority,
  created_at timestamptz,
  updated_at timestamptz,
  resolved_at timestamptz
)
LANGUAGE sql STABLE SECURITY DEFINER SET search_path = public AS $$
  SELECT t.ticket_number, t.subject, t.category, t.status, t.priority,
         t.created_at, t.updated_at, t.resolved_at
  FROM public.tickets t
  WHERE t.ticket_number = _ticket_number
    AND lower(t.email) = lower(_email)
  LIMIT 1;
$$;
REVOKE EXECUTE ON FUNCTION public.lookup_ticket(text, text) FROM public;
GRANT EXECUTE ON FUNCTION public.lookup_ticket(text, text) TO anon, authenticated;

-- Ticket replies thread
CREATE TABLE public.ticket_messages (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  ticket_id uuid NOT NULL REFERENCES public.tickets(id) ON DELETE CASCADE,
  author_id uuid REFERENCES auth.users(id) ON DELETE SET NULL,
  author_name text NOT NULL,
  is_staff boolean NOT NULL DEFAULT false,
  body text NOT NULL,
  created_at timestamptz NOT NULL DEFAULT now()
);
CREATE INDEX ticket_messages_ticket_id_idx ON public.ticket_messages(ticket_id);

ALTER TABLE public.ticket_messages ENABLE ROW LEVEL SECURITY;

CREATE POLICY "Ticket owners can view messages" ON public.ticket_messages
  FOR SELECT TO authenticated USING (
    EXISTS (SELECT 1 FROM public.tickets t WHERE t.id = ticket_id AND t.user_id = auth.uid())
  );
CREATE POLICY "Ticket owners can post messages" ON public.ticket_messages
  FOR INSERT TO authenticated WITH CHECK (
    EXISTS (SELECT 1 FROM public.tickets t WHERE t.id = ticket_id AND t.user_id = auth.uid())
    AND author_id = auth.uid()
    AND is_staff = false
  );
CREATE POLICY "Admins can view all messages" ON public.ticket_messages
  FOR SELECT TO authenticated USING (public.has_role(auth.uid(), 'admin'));
CREATE POLICY "Admins can manage messages" ON public.ticket_messages
  FOR ALL TO authenticated USING (public.has_role(auth.uid(), 'admin'))
  WITH CHECK (public.has_role(auth.uid(), 'admin'));

-- updated_at triggers
CREATE TRIGGER tickets_set_updated_at BEFORE UPDATE ON public.tickets
  FOR EACH ROW EXECUTE FUNCTION public.set_updated_at();

-- Referrals table: who referred whom, for which service, at what level
CREATE TABLE public.referrals (
  id uuid NOT NULL DEFAULT gen_random_uuid() PRIMARY KEY,
  referrer_id uuid NOT NULL,
  referred_user_id uuid,
  referred_handle text,
  service text NOT NULL CHECK (service IN ('ai-trading','mining','staking')),
  level smallint NOT NULL DEFAULT 1 CHECK (level IN (1,2)),
  status text NOT NULL DEFAULT 'active',
  created_at timestamptz NOT NULL DEFAULT now()
);

CREATE INDEX idx_referrals_referrer ON public.referrals(referrer_id);
CREATE INDEX idx_referrals_service ON public.referrals(service);

ALTER TABLE public.referrals ENABLE ROW LEVEL SECURITY;

CREATE POLICY "Users view own referrals" ON public.referrals
  FOR SELECT TO authenticated USING (auth.uid() = referrer_id);
CREATE POLICY "Admins manage referrals" ON public.referrals
  FOR ALL TO authenticated
  USING (has_role(auth.uid(), 'admin')) WITH CHECK (has_role(auth.uid(), 'admin'));

-- Earnings ledger
CREATE TABLE public.referral_earnings (
  id uuid NOT NULL DEFAULT gen_random_uuid() PRIMARY KEY,
  user_id uuid NOT NULL,
  referral_id uuid REFERENCES public.referrals(id) ON DELETE SET NULL,
  service text NOT NULL CHECK (service IN ('ai-trading','mining','staking')),
  level smallint NOT NULL DEFAULT 1,
  amount numeric(18,6) NOT NULL DEFAULT 0,
  description text,
  source_handle text,
  created_at timestamptz NOT NULL DEFAULT now()
);

CREATE INDEX idx_earnings_user ON public.referral_earnings(user_id, created_at DESC);
CREATE INDEX idx_earnings_service ON public.referral_earnings(service);

ALTER TABLE public.referral_earnings ENABLE ROW LEVEL SECURITY;

CREATE POLICY "Users view own earnings" ON public.referral_earnings
  FOR SELECT TO authenticated USING (auth.uid() = user_id);
CREATE POLICY "Admins manage earnings" ON public.referral_earnings
  FOR ALL TO authenticated
  USING (has_role(auth.uid(), 'admin')) WITH CHECK (has_role(auth.uid(), 'admin'));

-- Aggregator function: returns per-service stats + totals for the caller
CREATE OR REPLACE FUNCTION public.get_referral_summary(_user_id uuid)
RETURNS TABLE (
  service text,
  direct_count bigint,
  network_count bigint,
  lifetime_earned numeric,
  earned_last_24h numeric
)
LANGUAGE sql
STABLE SECURITY DEFINER
SET search_path = public
AS $$
  WITH svcs AS (
    SELECT unnest(ARRAY['ai-trading','mining','staking']) AS service
  )
  SELECT
    s.service,
    COALESCE((SELECT count(*) FROM referrals r WHERE r.referrer_id = _user_id AND r.service = s.service AND r.level = 1), 0) AS direct_count,
    COALESCE((SELECT count(*) FROM referrals r WHERE r.referrer_id = _user_id AND r.service = s.service AND r.level = 2), 0) AS network_count,
    COALESCE((SELECT sum(amount) FROM referral_earnings e WHERE e.user_id = _user_id AND e.service = s.service), 0) AS lifetime_earned,
    COALESCE((SELECT sum(amount) FROM referral_earnings e WHERE e.user_id = _user_id AND e.service = s.service AND e.created_at > now() - interval '24 hours'), 0) AS earned_last_24h
  FROM svcs s;
$$;

CREATE OR REPLACE FUNCTION public.get_referral_summary(_user_id uuid)
RETURNS TABLE (
  service text,
  direct_count bigint,
  network_count bigint,
  lifetime_earned numeric,
  earned_last_24h numeric
)
LANGUAGE sql
STABLE SECURITY INVOKER
SET search_path = public
AS $$
  WITH svcs AS (
    SELECT unnest(ARRAY['ai-trading','mining','staking']) AS service
  )
  SELECT
    s.service,
    COALESCE((SELECT count(*) FROM referrals r WHERE r.referrer_id = _user_id AND r.service = s.service AND r.level = 1), 0),
    COALESCE((SELECT count(*) FROM referrals r WHERE r.referrer_id = _user_id AND r.service = s.service AND r.level = 2), 0),
    COALESCE((SELECT sum(amount) FROM referral_earnings e WHERE e.user_id = _user_id AND e.service = s.service), 0),
    COALESCE((SELECT sum(amount) FROM referral_earnings e WHERE e.user_id = _user_id AND e.service = s.service AND e.created_at > now() - interval '24 hours'), 0)
  FROM svcs s;
$$;

REVOKE EXECUTE ON FUNCTION public.get_referral_summary(uuid) FROM PUBLIC, anon;

CREATE TABLE public.payout_config (
  id smallint PRIMARY KEY DEFAULT 1 CHECK (id = 1),
  cadence_hours integer NOT NULL DEFAULT 24,
  payout_hour_utc smallint NOT NULL DEFAULT 0 CHECK (payout_hour_utc BETWEEN 0 AND 23),
  min_amount numeric(18,6) NOT NULL DEFAULT 10,
  method text NOT NULL DEFAULT 'Binance · USDT',
  updated_at timestamptz NOT NULL DEFAULT now()
);

INSERT INTO public.payout_config (id) VALUES (1) ON CONFLICT DO NOTHING;

ALTER TABLE public.payout_config ENABLE ROW LEVEL SECURITY;

CREATE POLICY "Anyone signed in can read config" ON public.payout_config
  FOR SELECT TO authenticated USING (true);
CREATE POLICY "Admins manage config" ON public.payout_config
  FOR ALL TO authenticated
  USING (has_role(auth.uid(), 'admin')) WITH CHECK (has_role(auth.uid(), 'admin'));

CREATE TABLE public.payout_runs (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id uuid NOT NULL,
  amount numeric(18,6) NOT NULL DEFAULT 0,
  method text NOT NULL DEFAULT 'Binance · USDT',
  ran_at timestamptz NOT NULL DEFAULT now()
);

CREATE INDEX idx_payout_runs_user ON public.payout_runs(user_id, ran_at DESC);

ALTER TABLE public.payout_runs ENABLE ROW LEVEL SECURITY;

CREATE POLICY "Users view own payouts" ON public.payout_runs
  FOR SELECT TO authenticated USING (auth.uid() = user_id);
CREATE POLICY "Admins manage payouts" ON public.payout_runs
  FOR ALL TO authenticated
  USING (has_role(auth.uid(), 'admin')) WITH CHECK (has_role(auth.uid(), 'admin'));

CREATE OR REPLACE FUNCTION public.get_next_payout(_user_id uuid)
RETURNS TABLE (
  next_payout_at timestamptz,
  pending_amount numeric,
  last_paid_at timestamptz,
  min_amount numeric,
  method text,
  cadence_hours integer
)
LANGUAGE plpgsql
STABLE SECURITY INVOKER
SET search_path = public
AS $$
DECLARE
  cfg public.payout_config%ROWTYPE;
  last_run timestamptz;
  next_at timestamptz;
  pending numeric;
BEGIN
  SELECT * INTO cfg FROM public.payout_config WHERE id = 1;
  IF cfg.id IS NULL THEN
    cfg.cadence_hours := 24;
    cfg.payout_hour_utc := 0;
    cfg.min_amount := 10;
    cfg.method := 'Binance · USDT';
  END IF;

  SELECT max(ran_at) INTO last_run FROM public.payout_runs WHERE user_id = _user_id;

  IF cfg.cadence_hours = 24 THEN
    next_at := date_trunc('day', now() AT TIME ZONE 'UTC')
               + make_interval(hours => cfg.payout_hour_utc);
    IF next_at <= now() THEN
      next_at := next_at + interval '1 day';
    END IF;
  ELSE
    next_at := COALESCE(last_run, now()) + make_interval(hours => cfg.cadence_hours);
    IF next_at <= now() THEN
      next_at := now() + make_interval(hours => cfg.cadence_hours);
    END IF;
  END IF;

  SELECT COALESCE(sum(amount), 0) INTO pending
  FROM public.referral_earnings
  WHERE user_id = _user_id
    AND created_at > COALESCE(last_run, 'epoch'::timestamptz);

  RETURN QUERY SELECT next_at, pending, last_run, cfg.min_amount, cfg.method, cfg.cadence_hours;
END;
$$;

REVOKE EXECUTE ON FUNCTION public.get_next_payout(uuid) FROM PUBLIC, anon;

CREATE OR REPLACE FUNCTION public.get_admin_overview()
RETURNS TABLE(
  customers_total bigint,
  customers_active bigint,
  customers_pending bigint,
  customers_suspended bigint,
  total_deposited numeric,
  total_withdrawn numeric,
  total_balances numeric,
  open_tickets bigint,
  payouts_total bigint,
  paid_last_24h numeric
)
LANGUAGE sql
STABLE SECURITY DEFINER
SET search_path = public
AS $$
  SELECT
    (SELECT count(*) FROM customers),
    (SELECT count(*) FROM customers WHERE status = 'active'),
    (SELECT count(*) FROM customers WHERE status = 'pending'),
    (SELECT count(*) FROM customers WHERE status = 'suspended'),
    (SELECT COALESCE(sum(total_deposited), 0) FROM customers),
    (SELECT COALESCE(sum(total_withdrawn), 0) FROM customers),
    (SELECT COALESCE(sum(balance), 0) FROM customers),
    (SELECT count(*) FROM tickets WHERE status IN ('open','in_progress')),
    (SELECT count(*) FROM payout_runs),
    (SELECT COALESCE(sum(amount), 0) FROM payout_runs WHERE ran_at > now() - interval '24 hours')
  WHERE public.has_role(auth.uid(), 'admin'::app_role);
$$;

REVOKE ALL ON FUNCTION public.get_admin_overview() FROM PUBLIC;
GRANT EXECUTE ON FUNCTION public.get_admin_overview() TO authenticated;
ALTER TABLE public.customers ALTER COLUMN binance_uid DROP NOT NULL;
CREATE TABLE public.site_settings (
  id smallint PRIMARY KEY DEFAULT 1,
  whatsapp_number text NOT NULL DEFAULT '14155551234',
  updated_at timestamptz NOT NULL DEFAULT now(),
  CONSTRAINT site_settings_singleton CHECK (id = 1)
);

ALTER TABLE public.site_settings ENABLE ROW LEVEL SECURITY;

CREATE POLICY "Site settings are publicly readable"
  ON public.site_settings
  FOR SELECT
  USING (true);

CREATE POLICY "Admins can manage site settings"
  ON public.site_settings
  FOR ALL
  TO authenticated
  USING (public.has_role(auth.uid(), 'admin'))
  WITH CHECK (public.has_role(auth.uid(), 'admin'));

CREATE TRIGGER site_settings_set_updated_at
  BEFORE UPDATE ON public.site_settings
  FOR EACH ROW EXECUTE FUNCTION public.set_updated_at();

INSERT INTO public.site_settings (id, whatsapp_number) VALUES (1, '14155551234')
  ON CONFLICT (id) DO NOTHING;

ALTER TABLE public.customers
  ADD COLUMN IF NOT EXISTS account_type text NOT NULL DEFAULT 'demo',
  ADD COLUMN IF NOT EXISTS demo_balance numeric NOT NULL DEFAULT 10000;

ALTER TABLE public.customers
  DROP CONSTRAINT IF EXISTS customers_account_type_check;
ALTER TABLE public.customers
  ADD CONSTRAINT customers_account_type_check CHECK (account_type IN ('demo','real'));

CREATE OR REPLACE FUNCTION public.upgrade_demo_on_deposit()
RETURNS trigger
LANGUAGE plpgsql
SET search_path = public
AS $$
BEGIN
  IF NEW.total_deposited > 0 AND NEW.account_type = 'demo' THEN
    NEW.account_type := 'real';
  END IF;
  RETURN NEW;
END;
$$;

DROP TRIGGER IF EXISTS trg_upgrade_demo_on_deposit ON public.customers;
CREATE TRIGGER trg_upgrade_demo_on_deposit
BEFORE INSERT OR UPDATE OF total_deposited ON public.customers
FOR EACH ROW EXECUTE FUNCTION public.upgrade_demo_on_deposit();
ALTER TABLE public.customers
  ADD COLUMN IF NOT EXISTS phone_verified_at timestamptz;
ALTER TABLE public.customers
  ADD COLUMN IF NOT EXISTS email_verified_at timestamptz;
-- Phone OTP codes for custom Twilio-based verification
CREATE TABLE public.phone_otp_codes (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id uuid NOT NULL,
  phone text NOT NULL,
  code_hash text NOT NULL,
  attempts smallint NOT NULL DEFAULT 0,
  expires_at timestamptz NOT NULL,
  consumed_at timestamptz,
  created_at timestamptz NOT NULL DEFAULT now()
);

CREATE INDEX idx_phone_otp_user ON public.phone_otp_codes(user_id, created_at DESC);
CREATE INDEX idx_phone_otp_phone ON public.phone_otp_codes(phone, created_at DESC);

ALTER TABLE public.phone_otp_codes ENABLE ROW LEVEL SECURITY;

-- No client-side access; only server functions (service role) read/write.
CREATE POLICY "Admins can view phone otp codes"
  ON public.phone_otp_codes FOR SELECT TO authenticated
  USING (public.has_role(auth.uid(), 'admin'::app_role));
-- INSERT INTO public.user_roles (user_id, role) VALUES ('53bdf49f-37dc-47db-9aae-7bb7e12a9e01', 'admin') ON CONFLICT (user_id, role) DO NOTHING;

UPDATE public.payout_config
SET cadence_hours = 168,
    payout_hour_utc = 23,
    method = 'Binance · USDT',
    updated_at = now()
WHERE id = 1;

INSERT INTO public.payout_config (id, cadence_hours, payout_hour_utc, min_amount, method)
SELECT 1, 168, 23, 10, 'Binance · USDT'
WHERE NOT EXISTS (SELECT 1 FROM public.payout_config WHERE id = 1);

CREATE OR REPLACE FUNCTION public.get_next_payout(_user_id uuid)
 RETURNS TABLE(next_payout_at timestamp with time zone, pending_amount numeric, last_paid_at timestamp with time zone, min_amount numeric, method text, cadence_hours integer)
 LANGUAGE plpgsql
 STABLE
 SET search_path TO 'public'
AS $function$
DECLARE
  cfg public.payout_config%ROWTYPE;
  last_run timestamptz;
  next_at timestamptz;
  pending numeric;
  base_day timestamptz;
  dow int;
  days_until_sunday int;
BEGIN
  SELECT * INTO cfg FROM public.payout_config WHERE id = 1;
  IF cfg.id IS NULL THEN
    cfg.cadence_hours := 168;
    cfg.payout_hour_utc := 23;
    cfg.min_amount := 10;
    cfg.method := 'Binance · USDT';
  END IF;

  SELECT max(ran_at) INTO last_run FROM public.payout_runs WHERE user_id = _user_id;

  IF cfg.cadence_hours = 168 THEN
    -- End of week: upcoming Sunday at payout_hour_utc
    base_day := date_trunc('day', now() AT TIME ZONE 'UTC');
    dow := EXTRACT(DOW FROM base_day)::int; -- 0 = Sunday
    days_until_sunday := (7 - dow) % 7;
    next_at := base_day + make_interval(days => days_until_sunday, hours => cfg.payout_hour_utc);
    IF next_at <= now() THEN
      next_at := next_at + interval '7 days';
    END IF;
  ELSIF cfg.cadence_hours = 24 THEN
    next_at := date_trunc('day', now() AT TIME ZONE 'UTC')
               + make_interval(hours => cfg.payout_hour_utc);
    IF next_at <= now() THEN
      next_at := next_at + interval '1 day';
    END IF;
  ELSE
    next_at := COALESCE(last_run, now()) + make_interval(hours => cfg.cadence_hours);
    IF next_at <= now() THEN
      next_at := now() + make_interval(hours => cfg.cadence_hours);
    END IF;
  END IF;

  SELECT COALESCE(sum(amount), 0) INTO pending
  FROM public.referral_earnings
  WHERE user_id = _user_id
    AND created_at > COALESCE(last_run, 'epoch'::timestamptz);

  RETURN QUERY SELECT next_at, pending, last_run, cfg.min_amount, cfg.method, cfg.cadence_hours;
END;
$function$;

-- ENUMS
CREATE TYPE public.txn_kind AS ENUM ('deposit','withdrawal','earning','investment','refund','adjustment');
CREATE TYPE public.txn_status AS ENUM ('pending','approved','rejected','completed','failed');
CREATE TYPE public.deposit_status AS ENUM ('pending','approved','rejected');
CREATE TYPE public.withdrawal_status AS ENUM ('pending','approved','rejected','paid');
CREATE TYPE public.invest_service AS ENUM ('ai_trading','mining','staking');
CREATE TYPE public.invest_status AS ENUM ('pending','active','completed','cancelled');

-- WALLET TRANSACTIONS (ledger)
CREATE TABLE public.wallet_transactions (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id uuid NOT NULL,
  kind public.txn_kind NOT NULL,
  status public.txn_status NOT NULL DEFAULT 'completed',
  amount numeric NOT NULL,
  currency text NOT NULL DEFAULT 'USDT',
  method text,
  reference_id uuid,
  notes text,
  created_at timestamptz NOT NULL DEFAULT now()
);
ALTER TABLE public.wallet_transactions ENABLE ROW LEVEL SECURITY;
CREATE POLICY "Users view own transactions" ON public.wallet_transactions FOR SELECT TO authenticated USING (auth.uid() = user_id);
CREATE POLICY "Admins manage transactions" ON public.wallet_transactions FOR ALL TO authenticated USING (has_role(auth.uid(), 'admin')) WITH CHECK (has_role(auth.uid(), 'admin'));
CREATE INDEX idx_wtx_user_created ON public.wallet_transactions(user_id, created_at DESC);

-- DEPOSITS
CREATE TABLE public.deposits (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id uuid NOT NULL,
  amount numeric NOT NULL CHECK (amount > 0),
  currency text NOT NULL DEFAULT 'USDT',
  network text,
  method text NOT NULL DEFAULT 'manual_crypto',
  tx_hash text,
  from_address text,
  screenshot_url text,
  provider_ref text,
  status public.deposit_status NOT NULL DEFAULT 'pending',
  admin_notes text,
  transaction_id uuid REFERENCES public.wallet_transactions(id),
  created_at timestamptz NOT NULL DEFAULT now(),
  updated_at timestamptz NOT NULL DEFAULT now(),
  approved_at timestamptz
);
ALTER TABLE public.deposits ENABLE ROW LEVEL SECURITY;
CREATE POLICY "Users view own deposits" ON public.deposits FOR SELECT TO authenticated USING (auth.uid() = user_id);
CREATE POLICY "Users create own deposits" ON public.deposits FOR INSERT TO authenticated WITH CHECK (auth.uid() = user_id AND status = 'pending');
CREATE POLICY "Admins manage deposits" ON public.deposits FOR ALL TO authenticated USING (has_role(auth.uid(), 'admin')) WITH CHECK (has_role(auth.uid(), 'admin'));
CREATE INDEX idx_deposits_user ON public.deposits(user_id, created_at DESC);
CREATE INDEX idx_deposits_status ON public.deposits(status, created_at DESC);
CREATE TRIGGER trg_deposits_updated BEFORE UPDATE ON public.deposits FOR EACH ROW EXECUTE FUNCTION public.set_updated_at();

-- WITHDRAWALS
CREATE TABLE public.withdrawals (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id uuid NOT NULL,
  amount numeric NOT NULL CHECK (amount > 0),
  currency text NOT NULL DEFAULT 'USDT',
  destination_type text NOT NULL DEFAULT 'binance_uid',
  destination text NOT NULL,
  status public.withdrawal_status NOT NULL DEFAULT 'pending',
  admin_notes text,
  tx_hash text,
  transaction_id uuid REFERENCES public.wallet_transactions(id),
  created_at timestamptz NOT NULL DEFAULT now(),
  updated_at timestamptz NOT NULL DEFAULT now(),
  paid_at timestamptz
);
ALTER TABLE public.withdrawals ENABLE ROW LEVEL SECURITY;
CREATE POLICY "Users view own withdrawals" ON public.withdrawals FOR SELECT TO authenticated USING (auth.uid() = user_id);
CREATE POLICY "Admins manage withdrawals" ON public.withdrawals FOR ALL TO authenticated USING (has_role(auth.uid(), 'admin')) WITH CHECK (has_role(auth.uid(), 'admin'));
CREATE INDEX idx_withdrawals_user ON public.withdrawals(user_id, created_at DESC);
CREATE INDEX idx_withdrawals_status ON public.withdrawals(status, created_at DESC);
CREATE TRIGGER trg_withdrawals_updated BEFORE UPDATE ON public.withdrawals FOR EACH ROW EXECUTE FUNCTION public.set_updated_at();

-- INVESTMENTS
CREATE TABLE public.investments (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id uuid NOT NULL,
  service public.invest_service NOT NULL,
  plan_name text NOT NULL,
  amount numeric NOT NULL CHECK (amount > 0),
  currency text NOT NULL DEFAULT 'USDT',
  status public.invest_status NOT NULL DEFAULT 'pending',
  external_provider text,
  external_ref text,
  admin_notes text,
  transaction_id uuid REFERENCES public.wallet_transactions(id),
  started_at timestamptz,
  ends_at timestamptz,
  created_at timestamptz NOT NULL DEFAULT now(),
  updated_at timestamptz NOT NULL DEFAULT now()
);
ALTER TABLE public.investments ENABLE ROW LEVEL SECURITY;
CREATE POLICY "Users view own investments" ON public.investments FOR SELECT TO authenticated USING (auth.uid() = user_id);
CREATE POLICY "Users create own investments" ON public.investments FOR INSERT TO authenticated WITH CHECK (auth.uid() = user_id AND status = 'pending');
CREATE POLICY "Admins manage investments" ON public.investments FOR ALL TO authenticated USING (has_role(auth.uid(), 'admin')) WITH CHECK (has_role(auth.uid(), 'admin'));
CREATE INDEX idx_investments_user ON public.investments(user_id, created_at DESC);
CREATE INDEX idx_investments_status ON public.investments(status, created_at DESC);
CREATE TRIGGER trg_investments_updated BEFORE UPDATE ON public.investments FOR EACH ROW EXECUTE FUNCTION public.set_updated_at();

-- INVESTMENT EARNINGS
CREATE TABLE public.investment_earnings (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  investment_id uuid NOT NULL REFERENCES public.investments(id) ON DELETE CASCADE,
  user_id uuid NOT NULL,
  amount numeric NOT NULL CHECK (amount > 0),
  note text,
  transaction_id uuid REFERENCES public.wallet_transactions(id),
  created_at timestamptz NOT NULL DEFAULT now()
);
ALTER TABLE public.investment_earnings ENABLE ROW LEVEL SECURITY;
CREATE POLICY "Users view own earnings" ON public.investment_earnings FOR SELECT TO authenticated USING (auth.uid() = user_id);
CREATE POLICY "Admins manage earnings" ON public.investment_earnings FOR ALL TO authenticated USING (has_role(auth.uid(), 'admin')) WITH CHECK (has_role(auth.uid(), 'admin'));
CREATE INDEX idx_inv_earnings_user ON public.investment_earnings(user_id, created_at DESC);

-- PAYMENT PROVIDERS (admin-only)
CREATE TABLE public.payment_providers (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  name text NOT NULL,
  slug text NOT NULL UNIQUE,
  enabled boolean NOT NULL DEFAULT false,
  api_key text,
  callback_secret text,
  config jsonb NOT NULL DEFAULT '{}',
  created_at timestamptz NOT NULL DEFAULT now(),
  updated_at timestamptz NOT NULL DEFAULT now()
);
ALTER TABLE public.payment_providers ENABLE ROW LEVEL SECURITY;
CREATE POLICY "Admins manage providers" ON public.payment_providers FOR ALL TO authenticated USING (has_role(auth.uid(), 'admin')) WITH CHECK (has_role(auth.uid(), 'admin'));
CREATE TRIGGER trg_providers_updated BEFORE UPDATE ON public.payment_providers FOR EACH ROW EXECUTE FUNCTION public.set_updated_at();

-- Add deposit addresses to site_settings
ALTER TABLE public.site_settings
  ADD COLUMN IF NOT EXISTS usdt_trc20_address text,
  ADD COLUMN IF NOT EXISTS usdt_bep20_address text,
  ADD COLUMN IF NOT EXISTS usdt_erc20_address text,
  ADD COLUMN IF NOT EXISTS binance_pay_id text;

-- ============================================================
-- TRIGGER: deposit approved -> credit balance + ledger
-- ============================================================
CREATE OR REPLACE FUNCTION public.handle_deposit_status()
RETURNS trigger LANGUAGE plpgsql SECURITY DEFINER SET search_path = public AS $$
DECLARE _txn_id uuid;
BEGIN
  IF NEW.status = 'approved' AND (OLD.status IS DISTINCT FROM 'approved') THEN
    INSERT INTO public.wallet_transactions(user_id, kind, status, amount, currency, method, reference_id, notes)
    VALUES (NEW.user_id, 'deposit', 'completed', NEW.amount, NEW.currency, NEW.method, NEW.id, COALESCE(NEW.admin_notes, 'Deposit approved'))
    RETURNING id INTO _txn_id;

    UPDATE public.customers
      SET balance = balance + NEW.amount,
          total_deposited = total_deposited + NEW.amount
      WHERE user_id = NEW.user_id;

    NEW.transaction_id := _txn_id;
    NEW.approved_at := now();
  END IF;
  RETURN NEW;
END; $$;
CREATE TRIGGER trg_deposit_status BEFORE UPDATE ON public.deposits
  FOR EACH ROW EXECUTE FUNCTION public.handle_deposit_status();

-- ============================================================
-- TRIGGER: withdrawal paid -> debit balance + ledger
-- ============================================================
CREATE OR REPLACE FUNCTION public.handle_withdrawal_status()
RETURNS trigger LANGUAGE plpgsql SECURITY DEFINER SET search_path = public AS $$
DECLARE _txn_id uuid; _bal numeric;
BEGIN
  IF NEW.status = 'paid' AND (OLD.status IS DISTINCT FROM 'paid') THEN
    SELECT balance INTO _bal FROM public.customers WHERE user_id = NEW.user_id;
    IF _bal IS NULL OR _bal < NEW.amount THEN
      RAISE EXCEPTION 'Insufficient balance to pay withdrawal';
    END IF;

    INSERT INTO public.wallet_transactions(user_id, kind, status, amount, currency, method, reference_id, notes)
    VALUES (NEW.user_id, 'withdrawal', 'completed', -NEW.amount, NEW.currency, 'admin_payout', NEW.id, COALESCE(NEW.admin_notes, 'Withdrawal paid'))
    RETURNING id INTO _txn_id;

    UPDATE public.customers
      SET balance = balance - NEW.amount,
          total_withdrawn = total_withdrawn + NEW.amount
      WHERE user_id = NEW.user_id;

    NEW.transaction_id := _txn_id;
    NEW.paid_at := now();
  END IF;
  RETURN NEW;
END; $$;
CREATE TRIGGER trg_withdrawal_status BEFORE UPDATE ON public.withdrawals
  FOR EACH ROW EXECUTE FUNCTION public.handle_withdrawal_status();

-- ============================================================
-- TRIGGER: investment activated -> debit balance + ledger
-- ============================================================
CREATE OR REPLACE FUNCTION public.handle_investment_status()
RETURNS trigger LANGUAGE plpgsql SECURITY DEFINER SET search_path = public AS $$
DECLARE _txn_id uuid; _bal numeric;
BEGIN
  IF NEW.status = 'active' AND (OLD.status IS DISTINCT FROM 'active') THEN
    SELECT balance INTO _bal FROM public.customers WHERE user_id = NEW.user_id;
    IF _bal IS NULL OR _bal < NEW.amount THEN
      RAISE EXCEPTION 'Insufficient balance to activate investment';
    END IF;

    INSERT INTO public.wallet_transactions(user_id, kind, status, amount, currency, method, reference_id, notes)
    VALUES (NEW.user_id, 'investment', 'completed', -NEW.amount, NEW.currency, 'invest', NEW.id, NEW.plan_name || ' activated')
    RETURNING id INTO _txn_id;

    UPDATE public.customers SET balance = balance - NEW.amount WHERE user_id = NEW.user_id;

    NEW.transaction_id := _txn_id;
    IF NEW.started_at IS NULL THEN NEW.started_at := now(); END IF;
  END IF;
  RETURN NEW;
END; $$;
CREATE TRIGGER trg_investment_status BEFORE UPDATE ON public.investments
  FOR EACH ROW EXECUTE FUNCTION public.handle_investment_status();

-- ============================================================
-- TRIGGER: earning inserted -> credit balance + ledger
-- ============================================================
CREATE OR REPLACE FUNCTION public.handle_earning_insert()
RETURNS trigger LANGUAGE plpgsql SECURITY DEFINER SET search_path = public AS $$
DECLARE _txn_id uuid;
BEGIN
  INSERT INTO public.wallet_transactions(user_id, kind, status, amount, currency, method, reference_id, notes)
  VALUES (NEW.user_id, 'earning', 'completed', NEW.amount, 'USDT', 'admin', NEW.investment_id, COALESCE(NEW.note, 'Investment earning'))
  RETURNING id INTO _txn_id;

  UPDATE public.customers SET balance = balance + NEW.amount WHERE user_id = NEW.user_id;

  NEW.transaction_id := _txn_id;
  RETURN NEW;
END; $$;
CREATE TRIGGER trg_earning_insert BEFORE INSERT ON public.investment_earnings
  FOR EACH ROW EXECUTE FUNCTION public.handle_earning_insert();
-- Extend new-user handler to also create a customers row
CREATE OR REPLACE FUNCTION public.handle_new_user()
RETURNS trigger
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path TO 'public'
AS $$
DECLARE
  _name text;
BEGIN
  _name := COALESCE(
    NEW.raw_user_meta_data->>'full_name',
    NEW.raw_user_meta_data->>'name',
    split_part(COALESCE(NEW.email,''), '@', 1),
    ''
  );

  INSERT INTO public.profiles (id, full_name, email)
  VALUES (NEW.id, _name, NEW.email)
  ON CONFLICT (id) DO NOTHING;

  INSERT INTO public.user_roles (user_id, role)
  VALUES (NEW.id, 'user')
  ON CONFLICT DO NOTHING;

  INSERT INTO public.customers (user_id, full_name, email, status, account_type)
  VALUES (NEW.id, _name, COALESCE(NEW.email, ''), 'active', 'demo')
  ON CONFLICT DO NOTHING;

  RETURN NEW;
END;
$$;

-- Ensure trigger exists on auth.users
DROP TRIGGER IF EXISTS on_auth_user_created ON auth.users;
CREATE TRIGGER on_auth_user_created
  AFTER INSERT ON auth.users
  FOR EACH ROW EXECUTE FUNCTION public.handle_new_user();

-- Back-fill missing customer rows for existing auth users
INSERT INTO public.customers (user_id, full_name, email, status, account_type)
SELECT
  u.id,
  COALESCE(u.raw_user_meta_data->>'full_name', u.raw_user_meta_data->>'name', split_part(COALESCE(u.email,''),'@',1), ''),
  COALESCE(u.email, ''),
  'active',
  'demo'
FROM auth.users u
LEFT JOIN public.customers c ON c.user_id = u.id
WHERE c.id IS NULL;
CREATE POLICY "Users create own withdrawals"
ON public.withdrawals
FOR INSERT
TO authenticated
WITH CHECK (auth.uid() = user_id AND status = 'pending'::withdrawal_status);
GRANT EXECUTE ON FUNCTION public.has_role(uuid, public.app_role) TO authenticated;
ALTER TABLE public.deposits REPLICA IDENTITY FULL;
ALTER TABLE public.withdrawals REPLICA IDENTITY FULL;
ALTER TABLE public.wallet_transactions REPLICA IDENTITY FULL;
ALTER TABLE public.customers REPLICA IDENTITY FULL;

DO $$ BEGIN
  BEGIN ALTER PUBLICATION supabase_realtime ADD TABLE public.deposits; EXCEPTION WHEN duplicate_object THEN NULL; END;
  BEGIN ALTER PUBLICATION supabase_realtime ADD TABLE public.withdrawals; EXCEPTION WHEN duplicate_object THEN NULL; END;
  BEGIN ALTER PUBLICATION supabase_realtime ADD TABLE public.wallet_transactions; EXCEPTION WHEN duplicate_object THEN NULL; END;
  BEGIN ALTER PUBLICATION supabase_realtime ADD TABLE public.customers; EXCEPTION WHEN duplicate_object THEN NULL; END;
END $$;
CREATE EXTENSION IF NOT EXISTS pg_cron;
CREATE EXTENSION IF NOT EXISTS pg_net;

CREATE TABLE public.investment_plans (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  service text NOT NULL CHECK (service IN ('ai_trading','mining','staking')),
  name text NOT NULL,
  min_amount numeric NOT NULL DEFAULT 0,
  max_amount numeric,
  daily_rate_pct numeric,
  apy_pct numeric,
  duration_days integer,
  total_roi_pct numeric,
  flex text,
  badge text,
  is_popular boolean NOT NULL DEFAULT false,
  is_active boolean NOT NULL DEFAULT true,
  sort_order integer NOT NULL DEFAULT 0,
  created_at timestamptz NOT NULL DEFAULT now(),
  updated_at timestamptz NOT NULL DEFAULT now()
);

CREATE INDEX idx_investment_plans_service ON public.investment_plans(service, sort_order);

ALTER TABLE public.investment_plans ENABLE ROW LEVEL SECURITY;

CREATE POLICY "Public can view active plans"
  ON public.investment_plans FOR SELECT
  USING (is_active = true);

CREATE POLICY "Admins manage plans"
  ON public.investment_plans FOR ALL
  TO authenticated
  USING (has_role(auth.uid(), 'admin'::app_role))
  WITH CHECK (has_role(auth.uid(), 'admin'::app_role));

CREATE TRIGGER trg_investment_plans_updated
  BEFORE UPDATE ON public.investment_plans
  FOR EACH ROW EXECUTE FUNCTION public.set_updated_at();

-- Seed Mining
INSERT INTO public.investment_plans (service,name,min_amount,max_amount,daily_rate_pct,duration_days,total_roi_pct,is_popular,sort_order) VALUES
('mining','Mining Starter',100,999,1.2,30,36,false,1),
('mining','Mining Advanced',1000,4999,1.6,45,72,true,2),
('mining','Mining Premium',5000,24999,2.0,60,120,false,3),
('mining','Mining VIP',25000,250000,2.4,90,216,false,4);

-- Seed AI Trading
INSERT INTO public.investment_plans (service,name,min_amount,max_amount,daily_rate_pct,duration_days,total_roi_pct,is_popular,sort_order) VALUES
('ai_trading','AI Starter',100,999,1.5,30,45,false,1),
('ai_trading','AI Pro',1000,9999,2.0,45,90,true,2),
('ai_trading','AI Elite',10000,100000,2.5,60,150,false,3);

-- Seed Staking
INSERT INTO public.investment_plans (service,name,min_amount,apy_pct,duration_days,flex,is_popular,sort_order) VALUES
('staking','1 Month',50,12,30,'Flexible',false,1),
('staking','3 Months',250,18,90,'Fixed',false,2),
('staking','6 Months',1000,26,180,'Fixed',false,3),
('staking','12 Months',2500,38,365,'Fixed',true,4);
-- Welcome bonus tracking + update deposit handler to grant 25% on first deposit >= $50
CREATE TABLE IF NOT EXISTS public.welcome_bonuses (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id uuid NOT NULL UNIQUE,
  amount numeric NOT NULL,
  source_deposit_id uuid,
  granted_at timestamptz NOT NULL DEFAULT now()
);

ALTER TABLE public.welcome_bonuses ENABLE ROW LEVEL SECURITY;

CREATE POLICY "Users view own welcome bonus"
  ON public.welcome_bonuses FOR SELECT
  TO authenticated
  USING (auth.uid() = user_id);

CREATE POLICY "Admins manage welcome bonuses"
  ON public.welcome_bonuses FOR ALL
  TO authenticated
  USING (has_role(auth.uid(), 'admin'::app_role))
  WITH CHECK (has_role(auth.uid(), 'admin'::app_role));

-- Update deposit trigger function to grant 25% bonus on first approved deposit >= 50
CREATE OR REPLACE FUNCTION public.handle_deposit_status()
RETURNS trigger
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path TO 'public'
AS $function$
DECLARE
  _txn_id uuid;
  _bonus_amount numeric;
  _prior_count int;
  _bonus_txn_id uuid;
BEGIN
  IF NEW.status = 'approved' AND (OLD.status IS DISTINCT FROM 'approved') THEN
    INSERT INTO public.wallet_transactions(user_id, kind, status, amount, currency, method, reference_id, notes)
    VALUES (NEW.user_id, 'deposit', 'completed', NEW.amount, NEW.currency, NEW.method, NEW.id, COALESCE(NEW.admin_notes, 'Deposit approved'))
    RETURNING id INTO _txn_id;

    UPDATE public.customers
      SET balance = balance + NEW.amount,
          total_deposited = total_deposited + NEW.amount
      WHERE user_id = NEW.user_id;

    NEW.transaction_id := _txn_id;
    NEW.approved_at := now();

    -- First-deposit 25% welcome bonus on $50+
    IF NEW.amount >= 50 THEN
      SELECT count(*) INTO _prior_count
      FROM public.deposits
      WHERE user_id = NEW.user_id
        AND status = 'approved'
        AND id <> NEW.id;

      IF _prior_count = 0 AND NOT EXISTS (
        SELECT 1 FROM public.welcome_bonuses WHERE user_id = NEW.user_id
      ) THEN
        _bonus_amount := round(NEW.amount * 0.25, 2);

        INSERT INTO public.wallet_transactions(user_id, kind, status, amount, currency, method, reference_id, notes)
        VALUES (NEW.user_id, 'bonus', 'completed', _bonus_amount, NEW.currency, 'welcome_bonus', NEW.id,
                'Welcome bonus — 25% of your first deposit of $' || NEW.amount::text)
        RETURNING id INTO _bonus_txn_id;

        UPDATE public.customers
          SET balance = balance + _bonus_amount
          WHERE user_id = NEW.user_id;

        INSERT INTO public.welcome_bonuses(user_id, amount, source_deposit_id)
        VALUES (NEW.user_id, _bonus_amount, NEW.id);
      END IF;
    END IF;
  END IF;
  RETURN NEW;
END;
$function$;
ALTER TABLE public.customers
  ADD COLUMN IF NOT EXISTS last_sender_address text,
  ADD COLUMN IF NOT EXISTS last_sender_network text;

-- Live support chat
create table public.support_conversations (
  id uuid primary key default gen_random_uuid(),
  user_id uuid,
  guest_name text not null,
  guest_email text,
  status text not null default 'open',
  last_message_at timestamptz not null default now(),
  created_at timestamptz not null default now()
);
alter table public.support_conversations enable row level security;

create policy "Admins manage support conversations" on public.support_conversations
  for all to authenticated
  using (public.has_role(auth.uid(),'admin'::app_role))
  with check (public.has_role(auth.uid(),'admin'::app_role));

create policy "Users view own support conversation" on public.support_conversations
  for select to authenticated
  using (user_id = auth.uid());

create table public.support_messages (
  id uuid primary key default gen_random_uuid(),
  conversation_id uuid not null references public.support_conversations(id) on delete cascade,
  sender text not null check (sender in ('user','admin')),
  author_name text not null,
  body text not null,
  created_at timestamptz not null default now()
);
alter table public.support_messages enable row level security;
create index support_messages_conv_idx on public.support_messages (conversation_id, created_at);

create policy "Admins manage support messages" on public.support_messages
  for all to authenticated
  using (public.has_role(auth.uid(),'admin'::app_role))
  with check (public.has_role(auth.uid(),'admin'::app_role));

create policy "Users view own support messages" on public.support_messages
  for select to authenticated
  using (exists (
    select 1 from public.support_conversations c
    where c.id = support_messages.conversation_id and c.user_id = auth.uid()
  ));

-- Bump last_message_at on each new message
create or replace function public.bump_support_last_message()
returns trigger language plpgsql security definer set search_path = public as $$
begin
  update public.support_conversations
     set last_message_at = now(),
         status = case when status = 'closed' then 'open' else status end
   where id = NEW.conversation_id;
  return NEW;
end $$;

create trigger on_support_message_insert
after insert on public.support_messages
for each row execute function public.bump_support_last_message();

-- Realtime (admin subscribes via RLS; guests use broadcast)
alter publication supabase_realtime add table public.support_conversations;
alter publication supabase_realtime add table public.support_messages;
ALTER TABLE public.site_settings
  ADD COLUMN IF NOT EXISTS live_chat_enabled boolean NOT NULL DEFAULT true,
  ADD COLUMN IF NOT EXISTS whatsapp_enabled boolean NOT NULL DEFAULT true;
-- Link live chat conversations to tickets so each chat opens exactly one ticket.
ALTER TABLE public.support_conversations
  ADD COLUMN IF NOT EXISTS ticket_id uuid REFERENCES public.tickets(id) ON DELETE SET NULL;

CREATE INDEX IF NOT EXISTS support_conversations_ticket_id_idx
  ON public.support_conversations(ticket_id);

ALTER TABLE public.tickets
  ADD COLUMN IF NOT EXISTS source text NOT NULL DEFAULT 'form',
  ADD COLUMN IF NOT EXISTS source_conversation_id uuid REFERENCES public.support_conversations(id) ON DELETE SET NULL;

CREATE INDEX IF NOT EXISTS tickets_source_conversation_id_idx
  ON public.tickets(source_conversation_id);

CREATE TABLE public.support_bot_replies (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  keywords text[] NOT NULL DEFAULT '{}',
  reply text NOT NULL,
  is_fallback boolean NOT NULL DEFAULT false,
  is_active boolean NOT NULL DEFAULT true,
  sort_order integer NOT NULL DEFAULT 0,
  created_at timestamptz NOT NULL DEFAULT now(),
  updated_at timestamptz NOT NULL DEFAULT now()
);

ALTER TABLE public.support_bot_replies ENABLE ROW LEVEL SECURITY;

CREATE POLICY "Public can view active bot replies"
  ON public.support_bot_replies FOR SELECT
  TO anon, authenticated
  USING (is_active = true);

CREATE POLICY "Admins manage bot replies"
  ON public.support_bot_replies FOR ALL
  TO authenticated
  USING (has_role(auth.uid(), 'admin'::app_role))
  WITH CHECK (has_role(auth.uid(), 'admin'::app_role));

CREATE TRIGGER trg_support_bot_replies_updated
  BEFORE UPDATE ON public.support_bot_replies
  FOR EACH ROW EXECUTE FUNCTION public.set_updated_at();

INSERT INTO public.support_bot_replies (keywords, reply, is_fallback, sort_order) VALUES
  (ARRAY['hi','hello','hey','hola','salam','assalam'], 'Hi! 👋 Quick question so I can route you faster — is this about deposits/withdrawals, your AI bot, a mining/staking plan, or your account login?', false, 10),
  (ARRAY['deposit','withdraw','payout','payment','transfer'], 'Got it 👍 For deposits/withdrawals: please share your transaction hash (TXID) and the wallet/network used. Deposits credit after network confirmations (BTC ~3, ETH/BNB ~12). Withdrawals are processed within 24h after KYC review. An agent will jump in shortly to verify your case.', false, 20),
  (ARRAY['bot','ai','trading','signal','strategy'], 'Thanks! Our AI trading bot runs 24/7 with risk-controlled positions. If it looks paused, it''s usually because the market filter detected high volatility and paused entries — this is normal. Please share your account email or plan name so an agent can pull your bot logs.', false, 30),
  (ARRAY['mining','stake','staking','plan','package','roi','earn','reward'], 'Sure — mining & staking plans pay daily into your wallet balance and unlock on maturity. You can view active plans in Dashboard → Plans. Tell me which plan you''re asking about (name or amount) and an agent will confirm your exact schedule.', false, 40),
  (ARRAY['human','agent','advisor','person','representative','real'], 'Connecting you with a human advisor now 🧑‍💼 — usual response time is a few minutes. While you wait, please share the topic in 1-2 sentences so the agent can help faster.', false, 50),
  (ARRAY['kyc','verify','verification','passport','document'], 'For KYC: upload a government ID + selfie under Settings → Verification. Approvals usually take under 1 hour during business time. An agent will confirm your status here.', false, 60),
  (ARRAY['password','login','reset','2fa','otp','sign in','signin','access'], 'For login/2FA issues: try Forgot Password, and make sure your device time is correct for OTP codes. If still locked out, share your account email and an agent will assist.', false, 70),
  (ARRAY['referr','affiliate','commission','invite'], 'Affiliate rewards pay instantly when your referral funds a plan. Your referral link is on the Affiliate page. An agent can audit any missing commissions for you.', false, 80),
  (ARRAY[]::text[], 'Thanks for the details ✍️ — I''ve logged this and a human agent is being notified now. They''ll reply right in this chat within a few minutes.', true, 1000);

-- offers catalog
CREATE TABLE public.offers (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  slug text NOT NULL UNIQUE,
  title text NOT NULL,
  description text NOT NULL,
  badge text,
  cta_label text NOT NULL DEFAULT 'Claim',
  type text NOT NULL CHECK (type IN ('welcome_boost','vip_lock','double_rewards','referral_bonus')),
  effect jsonb NOT NULL DEFAULT '{}'::jsonb,
  duration_days integer,
  min_amount numeric,
  starts_at timestamptz,
  ends_at timestamptz,
  is_active boolean NOT NULL DEFAULT true,
  sort_order integer NOT NULL DEFAULT 0,
  created_at timestamptz NOT NULL DEFAULT now(),
  updated_at timestamptz NOT NULL DEFAULT now()
);
ALTER TABLE public.offers ENABLE ROW LEVEL SECURITY;
CREATE POLICY "Public can view active offers" ON public.offers FOR SELECT TO anon, authenticated USING (is_active = true);
CREATE POLICY "Admins manage offers" ON public.offers FOR ALL TO authenticated USING (has_role(auth.uid(),'admin')) WITH CHECK (has_role(auth.uid(),'admin'));
CREATE TRIGGER trg_offers_updated_at BEFORE UPDATE ON public.offers FOR EACH ROW EXECUTE FUNCTION public.set_updated_at();

-- user offers
CREATE TABLE public.user_offers (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id uuid NOT NULL,
  offer_slug text NOT NULL REFERENCES public.offers(slug) ON DELETE CASCADE,
  status text NOT NULL DEFAULT 'active' CHECK (status IN ('active','expired','used','pending_approval')),
  claimed_at timestamptz NOT NULL DEFAULT now(),
  expires_at timestamptz,
  applied_to_investment_id uuid,
  payload jsonb NOT NULL DEFAULT '{}'::jsonb,
  created_at timestamptz NOT NULL DEFAULT now(),
  updated_at timestamptz NOT NULL DEFAULT now(),
  UNIQUE (user_id, offer_slug)
);
ALTER TABLE public.user_offers ENABLE ROW LEVEL SECURITY;
CREATE POLICY "Users view own offers" ON public.user_offers FOR SELECT TO authenticated USING (auth.uid() = user_id);
CREATE POLICY "Admins manage user offers" ON public.user_offers FOR ALL TO authenticated USING (has_role(auth.uid(),'admin')) WITH CHECK (has_role(auth.uid(),'admin'));
CREATE TRIGGER trg_user_offers_updated_at BEFORE UPDATE ON public.user_offers FOR EACH ROW EXECUTE FUNCTION public.set_updated_at();
CREATE INDEX idx_user_offers_user ON public.user_offers(user_id);

-- referral bonuses
CREATE TABLE public.referral_bonuses (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  referrer_id uuid NOT NULL,
  referred_user_id uuid,
  referred_handle text,
  trigger_investment_id uuid,
  amount numeric NOT NULL DEFAULT 25,
  currency text NOT NULL DEFAULT 'USDT',
  status text NOT NULL DEFAULT 'pending' CHECK (status IN ('pending','approved','rejected','paid')),
  admin_notes text,
  approved_by uuid,
  approved_at timestamptz,
  paid_at timestamptz,
  transaction_id uuid,
  created_at timestamptz NOT NULL DEFAULT now(),
  updated_at timestamptz NOT NULL DEFAULT now()
);
ALTER TABLE public.referral_bonuses ENABLE ROW LEVEL SECURITY;
CREATE POLICY "Users view own referral bonuses" ON public.referral_bonuses FOR SELECT TO authenticated USING (auth.uid() = referrer_id);
CREATE POLICY "Admins manage referral bonuses" ON public.referral_bonuses FOR ALL TO authenticated USING (has_role(auth.uid(),'admin')) WITH CHECK (has_role(auth.uid(),'admin'));
CREATE TRIGGER trg_referral_bonuses_updated_at BEFORE UPDATE ON public.referral_bonuses FOR EACH ROW EXECUTE FUNCTION public.set_updated_at();
CREATE INDEX idx_referral_bonuses_referrer ON public.referral_bonuses(referrer_id);

-- create pending referral bonus when a referred user activates a $500+ investment for the first time
CREATE OR REPLACE FUNCTION public.handle_referral_bonus_on_investment()
RETURNS trigger LANGUAGE plpgsql SECURITY DEFINER SET search_path = public AS $$
DECLARE
  _ref record;
  _prior int;
BEGIN
  IF NEW.status = 'active' AND (OLD.status IS DISTINCT FROM 'active') AND NEW.amount >= 500 THEN
    SELECT referrer_id INTO _ref FROM public.referrals WHERE referred_user_id = NEW.user_id LIMIT 1;
    IF _ref.referrer_id IS NOT NULL THEN
      SELECT count(*) INTO _prior FROM public.investments
        WHERE user_id = NEW.user_id AND status = 'active' AND id <> NEW.id;
      IF _prior = 0 AND NOT EXISTS (
        SELECT 1 FROM public.referral_bonuses WHERE referrer_id = _ref.referrer_id AND referred_user_id = NEW.user_id
      ) THEN
        INSERT INTO public.referral_bonuses(referrer_id, referred_user_id, trigger_investment_id, amount, status)
        VALUES (_ref.referrer_id, NEW.user_id, NEW.id, 25, 'pending');
      END IF;
    END IF;
  END IF;
  RETURN NEW;
END $$;
CREATE TRIGGER trg_investments_referral_bonus
  AFTER UPDATE ON public.investments
  FOR EACH ROW EXECUTE FUNCTION public.handle_referral_bonus_on_investment();

-- credit wallet on referral bonus approval
CREATE OR REPLACE FUNCTION public.handle_referral_bonus_approval()
RETURNS trigger LANGUAGE plpgsql SECURITY DEFINER SET search_path = public AS $$
DECLARE _txn_id uuid;
BEGIN
  IF NEW.status = 'approved' AND (OLD.status IS DISTINCT FROM 'approved') THEN
    INSERT INTO public.wallet_transactions(user_id, kind, status, amount, currency, method, reference_id, notes)
    VALUES (NEW.referrer_id, 'bonus', 'completed', NEW.amount, NEW.currency, 'referral_bonus', NEW.id, COALESCE(NEW.admin_notes, '$25 referral bonus approved'))
    RETURNING id INTO _txn_id;

    UPDATE public.customers SET balance = balance + NEW.amount WHERE user_id = NEW.referrer_id;

    NEW.transaction_id := _txn_id;
    NEW.paid_at := now();
    NEW.status := 'paid';
  END IF;
  RETURN NEW;
END $$;
CREATE TRIGGER trg_referral_bonus_approval
  BEFORE UPDATE ON public.referral_bonuses
  FOR EACH ROW EXECUTE FUNCTION public.handle_referral_bonus_approval();

-- seed offers
INSERT INTO public.offers (slug, title, description, badge, cta_label, type, effect, duration_days, min_amount, sort_order) VALUES
  ('welcome-boost', '+3% Welcome APY Boost', 'First-time stakers get an extra 3% APY for the first 30 days on any plan. Auto-applied at first stake.', 'New investor', 'Claim boost', 'welcome_boost', '{"extra_apy_pct":3}'::jsonb, 30, NULL, 1),
  ('vip-lock', 'Lock $5,000+ → 42% APY', 'Premium tier upgrade with priority withdrawals, dedicated manager and free monthly compounding.', 'VIP · 12 month', 'Go VIP', 'vip_lock', '{"apy_pct":42,"duration_days":365}'::jsonb, 365, 5000, 2),
  ('double-rewards', 'Double Daily Rewards', 'Stake any USDT plan this week and receive 2× daily payouts for the first 14 days. Stackable with welcome boost.', 'Limited · 7 days', 'Activate offer', 'double_rewards', '{"multiplier":2}'::jsonb, 14, NULL, 3),
  ('referral-bonus', '$25 Bonus per Friend', 'Get $25 USDT credited when a referred friend stakes $500+. Unlimited referrals.', 'Refer & earn', 'Get my link', 'referral_bonus', '{"amount":25,"min_stake":500}'::jsonb, NULL, NULL, 4);
ALTER TABLE public.site_settings
  ADD COLUMN IF NOT EXISTS deposit_binance_pay_enabled boolean NOT NULL DEFAULT true,
  ADD COLUMN IF NOT EXISTS deposit_trc20_enabled boolean NOT NULL DEFAULT false,
  ADD COLUMN IF NOT EXISTS deposit_bep20_enabled boolean NOT NULL DEFAULT false,
  ADD COLUMN IF NOT EXISTS deposit_erc20_enabled boolean NOT NULL DEFAULT false,
  ADD COLUMN IF NOT EXISTS deposit_onchain_wallet_enabled boolean NOT NULL DEFAULT false,
  ADD COLUMN IF NOT EXISTS withdraw_binance_uid_enabled boolean NOT NULL DEFAULT true,
  ADD COLUMN IF NOT EXISTS withdraw_wallet_address_enabled boolean NOT NULL DEFAULT false;

UPDATE public.site_settings
   SET deposit_binance_pay_enabled = true,
       deposit_trc20_enabled = false,
       deposit_bep20_enabled = false,
       deposit_erc20_enabled = false,
       deposit_onchain_wallet_enabled = false,
       withdraw_binance_uid_enabled = true,
       withdraw_wallet_address_enabled = false
 WHERE id = 1;
