-- Re-write the referral bonus logic to properly insert into the referrals table
-- and grant the $10 flat bonus.

CREATE OR REPLACE FUNCTION public.handle_referral_bonus_on_investment()
RETURNS trigger LANGUAGE plpgsql SECURITY DEFINER SET search_path = public AS $$
DECLARE
  _ref_code text;
  _referrer_user_id uuid;
  _prior int;
  _referrer_handle text;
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
        -- Find the referrer based on the first 6 chars of their user_id
        SELECT user_id, full_name INTO _referrer_user_id, _referrer_handle FROM public.customers 
          WHERE replace(user_id::text, '-', '') LIKE (_ref_code || '%') LIMIT 1;
          
        IF _referrer_user_id IS NOT NULL AND _referrer_user_id <> NEW.user_id THEN
          -- 1. Insert into referrals table so the dashboard starts counting
          IF NOT EXISTS (
            SELECT 1 FROM public.referrals WHERE referrer_id = _referrer_user_id AND referred_user_id = NEW.user_id AND service = NEW.service::text
          ) THEN
            INSERT INTO public.referrals (referrer_id, referred_user_id, service, level, status)
            VALUES (_referrer_user_id, NEW.user_id, NEW.service::text, 1, 'active');
          END IF;
          
          -- 2. Insert into referral_bonuses ($10 flat bonus for the admin to pay out)
          IF NOT EXISTS (
            SELECT 1 FROM public.referral_bonuses WHERE referrer_id = _referrer_user_id AND referred_user_id = NEW.user_id
          ) THEN
            INSERT INTO public.referral_bonuses(referrer_id, referred_user_id, trigger_investment_id, amount, status)
            VALUES (_referrer_user_id, NEW.user_id, NEW.id, 10, 'pending');
          END IF;
        END IF;
      END IF;
    END IF;
  END IF;
  RETURN NEW;
END $$;
