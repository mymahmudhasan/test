-- Migration: refund_investment_principal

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

  ELSIF NEW.status = 'completed' AND (OLD.status IS DISTINCT FROM 'completed') THEN
    INSERT INTO public.wallet_transactions(user_id, kind, status, amount, currency, method, reference_id, notes)
    VALUES (NEW.user_id, 'refund', 'completed', NEW.amount, NEW.currency, 'system', NEW.id, NEW.plan_name || ' completed (principal returned)')
    RETURNING id INTO _txn_id;

    UPDATE public.customers SET balance = balance + NEW.amount WHERE user_id = NEW.user_id;
  END IF;
  RETURN NEW;
END; $$;
