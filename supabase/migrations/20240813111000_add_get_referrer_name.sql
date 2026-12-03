CREATE OR REPLACE FUNCTION get_referrer_name_by_short_id(_short_id TEXT)
RETURNS TEXT
LANGUAGE plpgsql
SECURITY DEFINER
AS $$
DECLARE
  _full_name TEXT;
BEGIN
  IF _short_id IS NULL OR _short_id = '' THEN
    RETURN NULL;
  END IF;

  SELECT full_name INTO _full_name
  FROM customers
  WHERE user_id::TEXT LIKE _short_id || '%'
  LIMIT 1;

  RETURN _full_name;
END;
$$;
